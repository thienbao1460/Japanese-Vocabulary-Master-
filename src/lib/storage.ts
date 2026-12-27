import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query as fsQuery,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ActivityEvent,
  GrammarSection,
  QuizResult,
  UserProfile,
  VocabDeck,
  VocabItem,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import defaultAvatarImg from '../assets/images/avatar_learner_default_1798347885436.jpg';

const STORAGE_KEYS = {
  profile: 'jvm_profile_v1',
  decks: 'jvm_decks_v1',
  vocab: 'jvm_vocab_v1',
  grammar: 'jvm_grammar_v1',
  quizzes: 'jvm_quizzes_v1',
  activities: 'jvm_activities_v1',
  awardedKeys: 'jvm_awarded_keys_v1',
};

export const DEFAULT_AVATAR_URL = defaultAvatarImg;

function normalizeAvatarUrl(url: unknown): string {
  if (!url || typeof url !== 'string') return DEFAULT_AVATAR_URL;
  if (url.includes('/src/assets/images/avatar_learner_default_')) return DEFAULT_AVATAR_URL;
  return url;
}

export function createDefaultProfile(): UserProfile {
  return {
    displayName: 'Học viên tiếng Nhật',
    avatarUrl: DEFAULT_AVATAR_URL,
    xp: 0,
    streakDays: 0,
    longestStreak: 0,
    lastStudyDate: null,
    dailyWordGoal: 15,
    dailyXpGoal: 100,
    theme: 'light',
    updatedAt: Date.now(),
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('LocalStorage write warning:', err);
  }
}

export interface PersistedWorkspace {
  profile: UserProfile;
  decks: VocabDeck[];
  vocab: VocabItem[];
  grammar: GrammarSection[];
  quizzes: QuizResult[];
  activities: ActivityEvent[];
  awardedKeys: string[];
}

export function loadLocalWorkspace(): PersistedWorkspace {
  const savedProfile = readJson<Partial<UserProfile>>(STORAGE_KEYS.profile, {});
  const mergedProfile = { ...createDefaultProfile(), ...savedProfile };
  mergedProfile.avatarUrl = normalizeAvatarUrl(mergedProfile.avatarUrl);
  return {
    profile: mergedProfile,
    decks: readJson<VocabDeck[]>(STORAGE_KEYS.decks, []),
    vocab: readJson<VocabItem[]>(STORAGE_KEYS.vocab, []),
    grammar: readJson<GrammarSection[]>(STORAGE_KEYS.grammar, []),
    quizzes: readJson<QuizResult[]>(STORAGE_KEYS.quizzes, []),
    activities: readJson<ActivityEvent[]>(STORAGE_KEYS.activities, []),
    awardedKeys: readJson<string[]>(STORAGE_KEYS.awardedKeys, []),
  };
}

export function saveLocalWorkspace(data: PersistedWorkspace): void {
  writeJson(STORAGE_KEYS.profile, data.profile);
  writeJson(STORAGE_KEYS.decks, data.decks);
  writeJson(STORAGE_KEYS.vocab, data.vocab);
  writeJson(STORAGE_KEYS.grammar, data.grammar);
  writeJson(STORAGE_KEYS.quizzes, data.quizzes.slice(0, 100));
  writeJson(STORAGE_KEYS.activities, data.activities.slice(0, 200));
  writeJson(STORAGE_KEYS.awardedKeys, data.awardedKeys.slice(-500));
}

export function clearLocalWorkspace(): void {
  Object.values(STORAGE_KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

function safeId(input: string, fallbackPrefix: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return cleaned || `${fallbackPrefix}_${Date.now().toString(36)}`;
}

function truncate(val: string | null | undefined, max: number): string {
  if (!val) return '';
  return String(val).slice(0, max);
}

// =========================================================================
// Firestore Sync Functions (strictly aligned with firebase-blueprint.json)
// =========================================================================

export async function loadCloudWorkspace(uid: string): Promise<Partial<PersistedWorkspace> | null> {
  if (!db || !uid) return null;
  let currentPath = `users/${uid}`;
  let currentOp: OperationType = OperationType.GET;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));

    currentOp = OperationType.LIST;
    currentPath = `users/${uid}/decks`;
    const decksSnap = await getDocs(ownerQuery(collection(db, 'users', uid, 'decks'), uid, 50));

    currentPath = `users/${uid}/vocab`;
    const vocabSnap = await getDocs(ownerQuery(collection(db, 'users', uid, 'vocab'), uid, 2000));

    currentPath = `users/${uid}/grammar`;
    const grammarSnap = await getDocs(ownerQuery(collection(db, 'users', uid, 'grammar'), uid, 200));

    currentPath = `users/${uid}/quizzes`;
    const quizzesSnap = await getDocs(ownerQuery(collection(db, 'users', uid, 'quizzes'), uid, 100));

    currentPath = `users/${uid}/activity`;
    const activitiesSnap = await getDocs(ownerQuery(collection(db, 'users', uid, 'activity'), uid, 200));

    if (
      !profileSnap.exists() &&
      decksSnap.empty &&
      vocabSnap.empty &&
      grammarSnap.empty &&
      quizzesSnap.empty &&
      activitiesSnap.empty
    ) {
      return null;
    }

    const pData = profileSnap.exists() ? profileSnap.data() : null;
    const profile: UserProfile | undefined = pData
      ? {
          displayName: String(pData.displayName ?? 'Học viên tiếng Nhật'),
          avatarUrl: normalizeAvatarUrl(pData.avatarUrl),
          xp: Number(pData.xp ?? 0),
          streakDays: Number(pData.streakDays ?? 0),
          longestStreak: Number(pData.longestStreak ?? 0),
          lastStudyDate: pData.lastStudyDate ? String(pData.lastStudyDate) : null,
          dailyWordGoal: Number(pData.dailyWordGoal ?? 15),
          dailyXpGoal: Number(pData.dailyXpGoal ?? 100),
          theme: pData.theme === 'dark' ? 'dark' : 'light',
          updatedAt: toMillis(pData.updatedAt),
        }
      : undefined;

    const decks: VocabDeck[] = decksSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        title: String(x.title ?? ''),
        description: String(x.description ?? ''),
        sourceFileName: String(x.sourceFileName ?? ''),
        vocabCount: Number(x.vocabCount ?? 0),
        grammarCount: Number(x.grammarCount ?? 0),
        createdAt: toMillis(x.createdAt),
        updatedAt: toMillis(x.updatedAt),
      };
    });

    const vocab: VocabItem[] = vocabSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          deckId: String(x.deckId ?? ''),
          kanji: String(x.kanji ?? ''),
          hiragana: String(x.hiragana ?? ''),
          romaji: String(x.romaji ?? ''),
          meaning: String(x.meaning ?? ''),
          note: String(x.note ?? ''),
          category: String(x.category ?? ''),
          rawIndex: Number(x.rawIndex ?? 0),
          isMastered: Boolean(x.isMastered),
          isFavorite: Boolean(x.isFavorite),
          reviewCount: Number(x.reviewCount ?? 0),
          correctCount: Number(x.correctCount ?? 0),
          wrongCount: Number(x.wrongCount ?? 0),
          lastReviewedAt: x.lastReviewedAt ? toMillis(x.lastReviewedAt) : null,
          createdAt: toMillis(x.createdAt),
          updatedAt: toMillis(x.updatedAt),
        };
      })
      .sort((a, b) => a.rawIndex - b.rawIndex || a.createdAt - b.createdAt);

    const grammar: GrammarSection[] = grammarSnap.docs
      .map((d) => {
        const x = d.data();
        const rowsRaw = Array.isArray(x.rowsSerialized)
          ? (x.rowsSerialized as Array<Record<string, unknown>>)
          : [];
        const rows = rowsRaw.map((rowObj) => {
          const cells = Array.isArray(rowObj?.cells) ? rowObj.cells : [];
          return cells.map((c) => String(c ?? ''));
        });
        return {
          id: d.id,
          deckId: String(x.deckId ?? ''),
          sheetName: String(x.sheetName ?? ''),
          title: String(x.title ?? ''),
          category: String(x.category ?? 'Ngữ pháp'),
          headers: Array.isArray(x.headers) ? x.headers.map(String) : [],
          rows,
          notes: Array.isArray(x.notes) ? x.notes.map(String) : [],
          rawIndex: Number(x.rawIndex ?? 0),
          createdAt: toMillis(x.createdAt),
        };
      })
      .sort((a, b) => a.rawIndex - b.rawIndex);

    const quizzes: QuizResult[] = quizzesSnap.docs
      .map((d) => {
        const x = d.data();
        const wrongRaw = Array.isArray(x.wrongItems) ? x.wrongItems : [];
        return {
          id: d.id,
          deckId: String(x.deckId ?? ''),
          title: String(x.title ?? ''),
          difficulty: (x.difficulty as QuizResult['difficulty']) ?? 'basic',
          totalQuestions: Number(x.totalQuestions ?? 0),
          correctCount: Number(x.correctCount ?? 0),
          wrongCount: Number(x.wrongCount ?? 0),
          score: Number(x.score ?? 0),
          durationSeconds: Number(x.durationSeconds ?? 0),
          timeLimitMinutes: Number(x.timeLimitMinutes ?? 0),
          wrongItems: wrongRaw.map((w: Record<string, unknown>) => ({
            vocabId: String(w.vocabId ?? ''),
            question: String(w.question ?? ''),
            userAnswer: String(w.userAnswer ?? ''),
            correctAnswer: String(w.correctAnswer ?? ''),
            explanation: String(w.explanation ?? ''),
            mode: String(w.mode ?? ''),
          })),
          createdAt: toMillis(x.createdAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    const activities: ActivityEvent[] = activitiesSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          dedupeKey: String(x.dedupeKey ?? d.id),
          type: (x.type as ActivityEvent['type']) ?? 'vocab_review',
          title: String(x.title ?? ''),
          xpEarned: Number(x.xpEarned ?? 0),
          dateKey: String(x.dateKey ?? ''),
          createdAt: toMillis(x.createdAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    const awardedKeys = activities.map((a) => a.dedupeKey);

    return {
      profile,
      decks,
      vocab,
      grammar,
      quizzes,
      activities,
      awardedKeys,
    };
  } catch (error) {
    handleFirestoreError(error, currentOp, currentPath);
  }
}

function ownerQuery(colRef: ReturnType<typeof collection>, uid: string, maxDocs: number) {
  return fsQuery(colRef, where('ownerId', '==', uid), limit(maxDocs));
}

function toMillis(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function syncProfileToCloud(uid: string, profile: UserProfile): Promise<void> {
  if (!db || !uid) return;
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  try {
    const existing = await getDoc(docRef);
    const payload = {
      ownerId: uid,
      displayName: truncate(profile.displayName, 80) || 'Học viên',
      avatarUrl: profile.avatarUrl.startsWith('data:') ? '' : truncate(profile.avatarUrl, 300),
      xp: Math.max(0, Math.floor(profile.xp)),
      streakDays: Math.max(0, Math.floor(profile.streakDays)),
      longestStreak: Math.max(0, Math.floor(profile.longestStreak)),
      lastStudyDate: profile.lastStudyDate ? truncate(profile.lastStudyDate, 12) : '',
      dailyWordGoal: Math.max(1, Math.min(200, Math.floor(profile.dailyWordGoal))),
      dailyXpGoal: Math.max(10, Math.min(2000, Math.floor(profile.dailyXpGoal))),
      theme: profile.theme === 'dark' ? 'dark' : 'light',
      updatedAt: serverTimestamp(),
    };
    if (!existing.exists()) {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDeckToCloud(uid: string, deck: VocabDeck): Promise<void> {
  if (!db || !uid) return;
  const deckId = safeId(deck.id, 'deck');
  const path = `users/${uid}/decks/${deckId}`;
  try {
    const ref = doc(db, 'users', uid, 'decks', deckId);
    const existing = await getDoc(ref);
    const payload = {
      ownerId: uid,
      title: truncate(deck.title, 120) || 'Bộ từ vựng',
      description: truncate(deck.description, 300),
      sourceFileName: truncate(deck.sourceFileName, 160),
      vocabCount: Math.max(0, Math.floor(deck.vocabCount)),
      grammarCount: Math.max(0, Math.floor(deck.grammarCount)),
      updatedAt: serverTimestamp(),
    };
    if (!existing.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncVocabBatchToCloud(uid: string, items: VocabItem[]): Promise<void> {
  if (!db || !uid || items.length === 0) return;
  const path = `users/${uid}/vocab`;
  try {
    const CHUNK = 350;
    for (let i = 0; i < items.length; i += CHUNK) {
      const slice = items.slice(i, i + CHUNK);
      const batch = writeBatch(db);
      for (const item of slice) {
        const id = safeId(item.id, 'v');
        batch.set(doc(db, 'users', uid, 'vocab', id), {
          ownerId: uid,
          deckId: safeId(item.deckId, 'deck'),
          kanji: truncate(item.kanji, 120),
          hiragana: truncate(item.hiragana, 160),
          romaji: truncate(item.romaji, 160),
          meaning: truncate(item.meaning, 400),
          note: truncate(item.note, 400),
          category: truncate(item.category, 100),
          rawIndex: Math.max(0, Math.floor(item.rawIndex)),
          isMastered: Boolean(item.isMastered),
          isFavorite: Boolean(item.isFavorite),
          reviewCount: Math.max(0, Math.floor(item.reviewCount)),
          correctCount: Math.max(0, Math.floor(item.correctCount)),
          wrongCount: Math.max(0, Math.floor(item.wrongCount)),
          lastReviewedAt: item.lastReviewedAt ? serverTimestamp() : null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateVocabItemCloud(uid: string, item: VocabItem): Promise<void> {
  if (!db || !uid) return;
  const id = safeId(item.id, 'v');
  const path = `users/${uid}/vocab/${id}`;
  try {
    const ref = doc(db, 'users', uid, 'vocab', id);
    await updateDoc(ref, {
      kanji: truncate(item.kanji, 120),
      hiragana: truncate(item.hiragana, 160),
      romaji: truncate(item.romaji, 160),
      meaning: truncate(item.meaning, 400),
      note: truncate(item.note, 400),
      category: truncate(item.category, 100),
      isMastered: Boolean(item.isMastered),
      isFavorite: Boolean(item.isFavorite),
      reviewCount: Math.max(0, Math.floor(item.reviewCount)),
      correctCount: Math.max(0, Math.floor(item.correctCount)),
      wrongCount: Math.max(0, Math.floor(item.wrongCount)),
      lastReviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVocabItemCloud(uid: string, vocabId: string): Promise<void> {
  if (!db || !uid) return;
  const id = safeId(vocabId, 'v');
  const path = `users/${uid}/vocab/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vocab', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncGrammarBatchToCloud(uid: string, sections: GrammarSection[]): Promise<void> {
  if (!db || !uid || sections.length === 0) return;
  const path = `users/${uid}/grammar`;
  try {
    const CHUNK = 100;
    for (let i = 0; i < sections.length; i += CHUNK) {
      const slice = sections.slice(i, i + CHUNK);
      const batch = writeBatch(db);
      for (const sec of slice) {
        const id = safeId(sec.id, 'g');
        const safeHeaders = sec.headers.slice(0, 20).map((h) => truncate(h, 120));
        const safeRows = sec.rows.slice(0, 120).map((r) => ({
          cells: r.slice(0, 20).map((c) => truncate(c, 220)),
        }));
        const safeNotes = sec.notes.slice(0, 30).map((n) => truncate(n, 400));
        batch.set(doc(db, 'users', uid, 'grammar', id), {
          ownerId: uid,
          deckId: safeId(sec.deckId, 'deck'),
          sheetName: truncate(sec.sheetName, 80),
          title: truncate(sec.title, 160),
          category: truncate(sec.category, 80),
          headers: safeHeaders,
          rowsSerialized: safeRows,
          notes: safeNotes,
          rawIndex: Math.max(0, Math.floor(sec.rawIndex)),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveQuizResultCloud(uid: string, quiz: QuizResult): Promise<void> {
  if (!db || !uid) return;
  const id = safeId(quiz.id, 'q');
  const path = `users/${uid}/quizzes/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'quizzes', id), {
      ownerId: uid,
      deckId: safeId(quiz.deckId || 'all', 'deck'),
      title: truncate(quiz.title, 160),
      difficulty: quiz.difficulty,
      totalQuestions: Math.max(1, Math.floor(quiz.totalQuestions)),
      correctCount: Math.max(0, Math.floor(quiz.correctCount)),
      wrongCount: Math.max(0, Math.floor(quiz.wrongCount)),
      score: Math.max(0, Math.min(100, Math.floor(quiz.score))),
      durationSeconds: Math.max(0, Math.floor(quiz.durationSeconds)),
      timeLimitMinutes: Math.max(0, Math.floor(quiz.timeLimitMinutes)),
      wrongItems: quiz.wrongItems.slice(0, 40).map((w) => ({
        vocabId: truncate(w.vocabId, 100),
        question: truncate(w.question, 200),
        userAnswer: truncate(w.userAnswer, 200),
        correctAnswer: truncate(w.correctAnswer, 200),
        explanation: truncate(w.explanation, 300),
        mode: truncate(w.mode, 40),
      })),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveActivityCloud(uid: string, activity: ActivityEvent): Promise<void> {
  if (!db || !uid) return;
  const docId = safeId(activity.dedupeKey || activity.id, 'act');
  const path = `users/${uid}/activity/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activity', docId), {
      ownerId: uid,
      dedupeKey: docId,
      type: activity.type,
      title: truncate(activity.title, 160),
      xpEarned: Math.max(0, Math.min(500, Math.floor(activity.xpEarned))),
      dateKey: truncate(activity.dateKey, 12),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDeckCloud(
  uid: string,
  deckId: string,
  vocabIds: string[],
  grammarIds: string[]
): Promise<void> {
  const firestore = db;
  if (!firestore || !uid) return;
  const safeDeckId = safeId(deckId, 'deck');
  const path = `users/${uid}/decks/${safeDeckId}`;
  try {
    await deleteDoc(doc(firestore, 'users', uid, 'decks', safeDeckId));
    const refs = [
      ...vocabIds.map((id) => doc(firestore, 'users', uid, 'vocab', safeId(id, 'v'))),
      ...grammarIds.map((id) => doc(firestore, 'users', uid, 'grammar', safeId(id, 'g'))),
    ];
    for (let i = 0; i < refs.length; i += 350) {
      const batch = writeBatch(firestore);
      refs.slice(i, i + 350).forEach((r) => batch.delete(r));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
