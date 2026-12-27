import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ActivityEvent,
  AppTab,
  GrammarSection,
  QuizResult,
  UserProfile,
  VocabDeck,
  VocabItem,
} from './types';
import {
  auth,
  firebaseEnabled,
  googleProvider,
  testConnection,
} from './lib/firebase';
import {
  clearLocalWorkspace,
  createDefaultProfile,
  deleteDeckCloud,
  deleteVocabItemCloud,
  loadCloudWorkspace,
  loadLocalWorkspace,
  saveActivityCloud,
  saveLocalWorkspace,
  saveQuizResultCloud,
  syncDeckToCloud,
  syncGrammarBatchToCloud,
  syncProfileToCloud,
  syncVocabBatchToCloud,
  updateVocabItemCloud,
} from './lib/storage';
import {
  computeUpdatedStreak,
  computeUserStats,
  getDateKey,
} from './lib/gamification';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { ExcelImportModal } from './components/ExcelImportModal';
import { AuthModal } from './components/AuthModal';
import { DashboardView } from './views/DashboardView';
import { VocabularyView } from './views/VocabularyView';
import { PracticeView } from './views/PracticeView';
import { QuizView } from './views/QuizView';
import { GrammarView } from './views/GrammarView';
import { AiTutorView } from './views/AiTutorView';
import { AchievementsView } from './views/AchievementsView';
import { ProfileView } from './views/ProfileView';

function MainApp() {
  const initialLocal = useMemo(() => loadLocalWorkspace(), []);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [decks, setDecks] = useState<VocabDeck[]>(initialLocal.decks);
  const [vocab, setVocab] = useState<VocabItem[]>(initialLocal.vocab);
  const [grammar, setGrammar] = useState<GrammarSection[]>(initialLocal.grammar);
  const [quizzes, setQuizzes] = useState<QuizResult[]>(initialLocal.quizzes);
  const [activities, setActivities] = useState<ActivityEvent[]>(initialLocal.activities);
  const [awardedKeys, setAwardedKeys] = useState<string[]>(initialLocal.awardedKeys);

  // Modals & UI feedback
  const [importOpen, setImportOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'success' | 'error' } | null>(null);

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const hydratedUidRef = useRef<string | null>(null);
  const awardedKeysRef = useRef<Set<string>>(new Set(initialLocal.awardedKeys));

  useEffect(() => {
    awardedKeysRef.current = new Set(awardedKeys);
  }, [awardedKeys]);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.theme]);

  // Persist to LocalStorage whenever workspace changes
  useEffect(() => {
    saveLocalWorkspace({
      profile,
      decks,
      vocab,
      grammar,
      quizzes,
      activities,
      awardedKeys,
    });
  }, [profile, decks, vocab, grammar, quizzes, activities, awardedKeys]);

  // Firebase connection test + auth listener
  useEffect(() => {
    if (!firebaseEnabled || !auth) return;
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && hydratedUidRef.current !== nextUser.uid) {
        hydratedUidRef.current = nextUser.uid;
        setSyncing(true);
        try {
          const cloud = await loadCloudWorkspace(nextUser.uid);
          if (cloud) {
            if (cloud.profile) setProfile(cloud.profile);
            if (cloud.decks && cloud.decks.length > 0) setDecks(cloud.decks);
            if (cloud.vocab && cloud.vocab.length > 0) setVocab(cloud.vocab);
            if (cloud.grammar && cloud.grammar.length > 0) setGrammar(cloud.grammar);
            if (cloud.quizzes && cloud.quizzes.length > 0) setQuizzes(cloud.quizzes);
            if (cloud.activities && cloud.activities.length > 0) setActivities(cloud.activities);
            if (cloud.awardedKeys && cloud.awardedKeys.length > 0) setAwardedKeys(cloud.awardedKeys);
            showToast('Đã đồng bộ dữ liệu từ Firebase Cloud.', 'success');
          } else {
            // Seed current local profile into cloud on first login
            const mergedProfile: UserProfile = {
              ...profile,
              displayName:
                profile.displayName === 'Học viên tiếng Nhật' && nextUser.displayName
                  ? nextUser.displayName
                  : profile.displayName,
            };
            setProfile(mergedProfile);
            await syncProfileToCloud(nextUser.uid, mergedProfile);
          }
        } catch (err) {
          console.error('Cloud hydration error:', err);
          showToast('Chưa thể đồng bộ đám mây; đang dùng dữ liệu cục bộ.', 'error');
        } finally {
          setSyncing(false);
        }
      } else if (!nextUser) {
        hydratedUidRef.current = null;
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(
    () => computeUserStats(profile, vocab, grammar, quizzes, activities),
    [profile, vocab, grammar, quizzes, activities]
  );

  // Idempotent XP award helper — guarantees no duplicate XP and no nested setState calls
  const awardXp = useCallback(
    (
      type: ActivityEvent['type'],
      title: string,
      xpAmount: number,
      dedupeKey: string
    ) => {
      if (awardedKeysRef.current.has(dedupeKey)) {
        return;
      }
      awardedKeysRef.current.add(dedupeKey);

      const todayKey = getDateKey();
      const safeXp = Math.max(0, Math.floor(xpAmount));
      const act: ActivityEvent = {
        id: dedupeKey,
        dedupeKey,
        type,
        title,
        xpEarned: safeXp,
        dateKey: todayKey,
        createdAt: Date.now(),
      };

      const streak = computeUpdatedStreak(profile, todayKey);
      const nextProf: UserProfile = {
        ...profile,
        xp: profile.xp + safeXp,
        streakDays: streak.streakDays,
        longestStreak: streak.longestStreak,
        lastStudyDate: streak.lastStudyDate,
        updatedAt: Date.now(),
      };

      setAwardedKeys((prevKeys) => [...prevKeys.slice(-499), dedupeKey]);
      setActivities((prevActs) => [act, ...prevActs.slice(0, 199)]);
      setProfile((prevProf) => {
        const s = computeUpdatedStreak(prevProf, todayKey);
        return {
          ...prevProf,
          xp: prevProf.xp + safeXp,
          streakDays: s.streakDays,
          longestStreak: s.longestStreak,
          lastStudyDate: s.lastStudyDate,
          updatedAt: Date.now(),
        };
      });

      if (user) {
        void saveActivityCloud(user.uid, act).catch((e) => console.error(e));
        void syncProfileToCloud(user.uid, nextProf).catch((e) => console.error(e));
      }
    },
    [profile, user]
  );

  const handleToggleTheme = () => {
    const next: UserProfile = {
      ...profile,
      theme: profile.theme === 'dark' ? 'light' : 'dark',
      updatedAt: Date.now(),
    };
    setProfile(next);
    if (user) void syncProfileToCloud(user.uid, next).catch((e) => console.error(e));
  };

  const handleUpdateProfile = (partial: Partial<UserProfile>) => {
    const next: UserProfile = { ...profile, ...partial, updatedAt: Date.now() };
    setProfile(next);
    if (user) void syncProfileToCloud(user.uid, next).catch((e) => console.error(e));
  };

  const handleSignIn = async () => {
    if (!auth) return;
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập không thành công.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setAuthOpen(false);
      showToast('Đã đăng xuất. Dữ liệu vẫn lưu cục bộ.', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleExcelImport = async (payload: {
    deck: VocabDeck;
    isExistingDeck: boolean;
    vocabItems: VocabItem[];
    grammarSections: GrammarSection[];
  }) => {
    const { deck, isExistingDeck, vocabItems, grammarSections } = payload;

    setDecks((prev) =>
      isExistingDeck
        ? prev.map((d) => (d.id === deck.id ? deck : d))
        : [deck, ...prev]
    );
    if (vocabItems.length > 0) {
      setVocab((prev) => [...prev, ...vocabItems]);
    }
    if (grammarSections.length > 0) {
      setGrammar((prev) => [...prev, ...grammarSections]);
    }

    awardXp(
      'import',
      `Nhập file: ${deck.sourceFileName || deck.title}`,
      25,
      `import_${deck.id}_${vocabItems.length}_${grammarSections.length}`
    );

    if (user) {
      setSyncing(true);
      try {
        await syncDeckToCloud(user.uid, deck);
        if (vocabItems.length > 0) await syncVocabBatchToCloud(user.uid, vocabItems);
        if (grammarSections.length > 0) await syncGrammarBatchToCloud(user.uid, grammarSections);
      } catch (err) {
        console.error(err);
        showToast('Đã lưu cục bộ, nhưng lỗi khi đồng bộ đám mây.', 'error');
      } finally {
        setSyncing(false);
      }
    }

    showToast(
      `Đã nhập ${vocabItems.length} từ vựng và ${grammarSections.length} mục ngữ pháp!`,
      'success'
    );
    if (vocabItems.length > 0) setActiveTab('vocabulary');
    else if (grammarSections.length > 0) setActiveTab('grammar');
  };

  const handleToggleMastered = (id: string) => {
    const item = vocab.find((v) => v.id === id);
    if (!item) return;
    const nextMastered = !item.isMastered;
    const now = Date.now();
    const updated: VocabItem = {
      ...item,
      isMastered: nextMastered,
      lastReviewedAt: now,
      reviewCount: item.reviewCount + 1,
      updatedAt: now,
    };
    setVocab((prev) => prev.map((v) => (v.id === id ? updated : v)));
    if (nextMastered) {
      awardXp(
        'vocab_master',
        `Thuộc từ: ${item.kanji || item.hiragana || item.meaning}`,
        10,
        `master_${item.id}`
      );
    }
    if (user) void updateVocabItemCloud(user.uid, updated).catch((e) => console.error(e));
  };

  const handleToggleFavorite = (id: string) => {
    const item = vocab.find((v) => v.id === id);
    if (!item) return;
    const updated: VocabItem = {
      ...item,
      isFavorite: !item.isFavorite,
      updatedAt: Date.now(),
    };
    setVocab((prev) => prev.map((v) => (v.id === id ? updated : v)));
    if (user) void updateVocabItemCloud(user.uid, updated).catch((e) => console.error(e));
  };

  const handleMarkReviewed = (id: string) => {
    const todayKey = getDateKey();
    const item = vocab.find((v) => v.id === id);
    if (!item) return;
    awardXp(
      'vocab_review',
      `Ôn từ: ${item.kanji || item.hiragana || item.meaning}`,
      2,
      `rev_${id}_${todayKey}`
    );
  };

  const handleAddOrEditVocab = async (input: Partial<VocabItem> & { deckId: string }) => {
    const now = Date.now();
    if (input.id) {
      const existingItem = vocab.find((v) => v.id === input.id);
      if (!existingItem) return;
      const updatedItem: VocabItem = {
        ...existingItem,
        kanji: input.kanji ?? existingItem.kanji,
        hiragana: input.hiragana ?? existingItem.hiragana,
        romaji: input.romaji ?? existingItem.romaji,
        meaning: input.meaning ?? existingItem.meaning,
        note: input.note ?? existingItem.note,
        category: input.category ?? existingItem.category,
        updatedAt: now,
      };
      setVocab((prev) => prev.map((item) => (item.id === input.id ? updatedItem : item)));
      if (user) {
        await updateVocabItemCloud(user.uid, updatedItem).catch((e) => console.error(e));
      }
      showToast('Đã cập nhật từ vựng.', 'success');
      return;
    }

    let deckId = input.deckId;
    if (!decks.some((d) => d.id === deckId)) {
      const newDeck: VocabDeck = {
        id: deckId || `deck_${now.toString(36)}`,
        title: 'Từ vựng tự thêm',
        description: 'Bộ từ vựng tạo thủ công',
        sourceFileName: 'Thủ công',
        vocabCount: 1,
        grammarCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      deckId = newDeck.id;
      setDecks((prev) => [newDeck, ...prev]);
      if (user) void syncDeckToCloud(user.uid, newDeck).catch((e) => console.error(e));
    } else {
      setDecks((prev) =>
        prev.map((d) =>
          d.id === deckId ? { ...d, vocabCount: d.vocabCount + 1, updatedAt: now } : d
        )
      );
    }

    const newItem: VocabItem = {
      id: `v_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      deckId,
      kanji: (input.kanji ?? '').trim(),
      hiragana: (input.hiragana ?? '').trim(),
      romaji: (input.romaji ?? '').trim(),
      meaning: (input.meaning ?? '').trim(),
      note: (input.note ?? '').trim(),
      category: (input.category ?? '').trim() || 'Chung',
      rawIndex: vocab.length + 1,
      isMastered: false,
      isFavorite: false,
      reviewCount: 0,
      correctCount: 0,
      wrongCount: 0,
      lastReviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    setVocab((prev) => [...prev, newItem]);
    if (user) void syncVocabBatchToCloud(user.uid, [newItem]).catch((e) => console.error(e));
    showToast('Đã thêm từ vựng mới.', 'success');
  };

  const handleDeleteVocab = async (id: string) => {
    const target = vocab.find((v) => v.id === id);
    if (!target) return;
    setVocab((prev) => prev.filter((v) => v.id !== id));
    setDecks((prev) =>
      prev.map((d) =>
        d.id === target.deckId
          ? { ...d, vocabCount: Math.max(0, d.vocabCount - 1), updatedAt: Date.now() }
          : d
      )
    );
    if (user) void deleteVocabItemCloud(user.uid, id).catch((e) => console.error(e));
    showToast('Đã xóa từ vựng.', 'info');
  };

  const handleRecordPracticeAnswer = (
    vocabId: string,
    correct: boolean,
    modeLabel: string,
    sessionId: string,
    qIndex: number
  ) => {
    const target = vocab.find((v) => v.id === vocabId);
    if (target) {
      const now = Date.now();
      const updated: VocabItem = {
        ...target,
        reviewCount: target.reviewCount + 1,
        correctCount: target.correctCount + (correct ? 1 : 0),
        wrongCount: target.wrongCount + (correct ? 0 : 1),
        lastReviewedAt: now,
        updatedAt: now,
      };
      setVocab((prev) => prev.map((v) => (v.id === vocabId ? updated : v)));
      if (user) void updateVocabItemCloud(user.uid, updated).catch((e) => console.error(e));
    }
    if (correct) {
      awardXp('practice', `Luyện ${modeLabel}`, 5, `prac_${sessionId}_${qIndex}_${vocabId}`);
    }
  };

  const handleSaveQuizResult = async (result: QuizResult) => {
    setQuizzes((prev) => [result, ...prev]);
    const xpReward = Math.max(10, Math.round(result.score * 0.5));
    awardXp('quiz', `${result.title} (${result.score}/100)`, xpReward, `quiz_${result.id}`);
    if (user) {
      await saveQuizResultCloud(user.uid, result).catch((e) => console.error(e));
    }
  };

  const handleDeleteDeck = async (deckId: string) => {
    const vIds = vocab.filter((v) => v.deckId === deckId).map((v) => v.id);
    const gIds = grammar.filter((g) => g.deckId === deckId).map((g) => g.id);
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
    setVocab((prev) => prev.filter((v) => v.deckId !== deckId));
    setGrammar((prev) => prev.filter((g) => g.deckId !== deckId));
    if (user) {
      await deleteDeckCloud(user.uid, deckId, vIds, gIds).catch((e) => console.error(e));
    }
    showToast('Đã xóa bộ dữ liệu.', 'info');
  };

  const handleExportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ profile, decks, vocab, grammar, quizzes, activities }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nihongo_master_backup_${getDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetLocal = () => {
    clearLocalWorkspace();
    awardedKeysRef.current.clear();
    setProfile(createDefaultProfile());
    setDecks([]);
    setVocab([]);
    setGrammar([]);
    setQuizzes([]);
    setActivities([]);
    setAwardedKeys([]);
    showToast('Đã đặt lại dữ liệu cục bộ.', 'info');
  };

  return (
    <LayoutShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      profile={profile}
      stats={stats}
      theme={profile.theme}
      onToggleTheme={handleToggleTheme}
      onOpenImport={() => setImportOpen(true)}
      onOpenAuth={() => setAuthOpen(true)}
      user={user}
      syncing={syncing}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          profile={profile}
          stats={stats}
          decks={decks}
          quizzes={quizzes}
          activities={activities}
          onNavigate={setActiveTab}
          onOpenImport={() => setImportOpen(true)}
        />
      )}

      {activeTab === 'vocabulary' && (
        <VocabularyView
          decks={decks}
          vocab={vocab}
          onOpenImport={() => setImportOpen(true)}
          onToggleMastered={handleToggleMastered}
          onToggleFavorite={handleToggleFavorite}
          onMarkReviewed={handleMarkReviewed}
          onAddOrEditVocab={handleAddOrEditVocab}
          onDeleteVocab={handleDeleteVocab}
        />
      )}

      {activeTab === 'practice' && (
        <PracticeView
          vocab={vocab}
          onOpenImport={() => setImportOpen(true)}
          onRecordPracticeAnswer={handleRecordPracticeAnswer}
        />
      )}

      {activeTab === 'quiz' && (
        <QuizView
          decks={decks}
          vocab={vocab}
          quizzes={quizzes}
          onOpenImport={() => setImportOpen(true)}
          onSaveQuizResult={handleSaveQuizResult}
        />
      )}

      {activeTab === 'grammar' && (
        <GrammarView
          grammar={grammar}
          onOpenImport={() => setImportOpen(true)}
          onAwardGrammarXp={(dedupeKey, title, xp) => awardXp('practice', title, xp, dedupeKey)}
        />
      )}

      {activeTab === 'tutor' && <AiTutorView vocab={vocab} grammar={grammar} />}

      {activeTab === 'achievements' && (
        <AchievementsView profile={profile} stats={stats} quizzes={quizzes} />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          profile={profile}
          stats={stats}
          decks={decks}
          user={user}
          onUpdateProfile={handleUpdateProfile}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenImport={() => setImportOpen(true)}
          onDeleteDeck={handleDeleteDeck}
          onExportBackup={handleExportBackup}
          onResetLocal={handleResetLocal}
        />
      )}

      <ExcelImportModal
        open={importOpen}
        existingDecks={decks}
        onClose={() => setImportOpen(false)}
        onImport={handleExcelImport}
      />

      <AuthModal
        open={authOpen}
        user={user}
        firebaseEnabled={firebaseEnabled}
        loading={authLoading}
        error={authError}
        onClose={() => setAuthOpen(false)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium border transition-all ${
            toast.tone === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : toast.tone === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-700 dark:border-slate-200'
          }`}
        >
          {toast.text}
        </div>
      )}
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
