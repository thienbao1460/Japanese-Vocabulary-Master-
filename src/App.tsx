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
  VocabProgress,
} from './types';
import {
  ADMIN_EMAIL,
  auth,
  firebaseEnabled,
  googleProvider,
  isAdminUser,
  testConnection,
} from './lib/firebase';
import {
  clearPersonalLocalData,
  createDefaultProfile,
  deletePublicDeckCloud,
  deletePublicVocabCloud,
  loadLegacyPrivateCatalog,
  loadLocalWorkspace,
  loadPublicCatalog,
  loadUserCloudData,
  mergeVocabWithProgress,
  PublicCatalog,
  publishDeckToPublic,
  publishGrammarBatchToPublic,
  publishLegacyCatalogToPublic,
  publishVocabBatchToPublic,
  saveActivityCloud,
  saveLocalWorkspace,
  saveQuizResultCloud,
  saveUserProgressCloud,
  syncProfileToCloud,
  updatePublicVocabCloud,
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
  const [rawVocab, setRawVocab] = useState<VocabItem[]>(initialLocal.vocab);
  const [grammar, setGrammar] = useState<GrammarSection[]>(initialLocal.grammar);
  const [progressMap, setProgressMap] = useState<Record<string, VocabProgress>>(
    initialLocal.progressMap
  );
  const [quizzes, setQuizzes] = useState<QuizResult[]>(initialLocal.quizzes);
  const [activities, setActivities] = useState<ActivityEvent[]>(initialLocal.activities);
  const [awardedKeys, setAwardedKeys] = useState<string[]>(initialLocal.awardedKeys);

  // Admin legacy migration state
  const [legacyCatalog, setLegacyCatalog] = useState<PublicCatalog | null>(null);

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

  const isAdmin = useMemo(() => isAdminUser(user), [user]);

  // Combine shared public vocabulary with personal progress map
  const vocab = useMemo(
    () => mergeVocabWithProgress(rawVocab, progressMap),
    [rawVocab, progressMap]
  );

  useEffect(() => {
    awardedKeysRef.current = new Set(awardedKeys);
  }, [awardedKeys]);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3400);
  }, []);

  // Load shared public Excel catalog (works for BOTH signed-in users & guests)
  const refreshPublicCatalog = useCallback(
    async (silent = false) => {
      if (!firebaseEnabled) return;
      setSyncing(true);
      try {
        const catalog = await loadPublicCatalog();
        setDecks(catalog.decks);
        setRawVocab(catalog.vocab);
        setGrammar(catalog.grammar);
        if (!silent) {
          showToast(
            catalog.decks.length > 0
              ? `Đã tải ${catalog.decks.length} bộ từ (${catalog.vocab.length} từ vựng) từ máy chủ.`
              : 'Quản trị viên chưa đăng tải bộ Excel công khai nào.',
            'info'
          );
        }
      } catch (err) {
        console.error('Public catalog load error:', err);
        if (!silent) {
          showToast('Chưa thể tải dữ liệu trực tuyến; đang dùng bản lưu cục bộ.', 'error');
        }
      } finally {
        setSyncing(false);
      }
    },
    [showToast]
  );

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
      progressMap,
      quizzes,
      activities,
      awardedKeys,
    });
  }, [profile, decks, vocab, grammar, progressMap, quizzes, activities, awardedKeys]);

  // Fetch public catalog immediately on app mount (no login required)
  useEffect(() => {
    if (!firebaseEnabled) return;
    void testConnection();
    void refreshPublicCatalog(true);
  }, [refreshPublicCatalog]);

  // Firebase Auth listener for personal progress sync + admin privileges
  useEffect(() => {
    if (!firebaseEnabled || !auth) return;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && hydratedUidRef.current !== nextUser.uid) {
        hydratedUidRef.current = nextUser.uid;
        setSyncing(true);
        try {
          const [cloudUser, publicCatalog] = await Promise.all([
            loadUserCloudData(nextUser.uid),
            loadPublicCatalog(),
          ]);

          setDecks(publicCatalog.decks);
          setRawVocab(publicCatalog.vocab);
          setGrammar(publicCatalog.grammar);

          if (cloudUser) {
            if (cloudUser.profile) setProfile(cloudUser.profile);
            if (Object.keys(cloudUser.progressMap).length > 0) {
              setProgressMap((prev) => ({ ...prev, ...cloudUser.progressMap }));
            }
            if (cloudUser.quizzes.length > 0) setQuizzes(cloudUser.quizzes);
            if (cloudUser.activities.length > 0) setActivities(cloudUser.activities);
            if (cloudUser.awardedKeys.length > 0) setAwardedKeys(cloudUser.awardedKeys);
          } else {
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

          // If signed-in user is verified admin, check for old private decks to migrate
          if (isAdminUser(nextUser)) {
            const legacy = await loadLegacyPrivateCatalog(nextUser.uid);
            const publicIds = new Set(publicCatalog.decks.map((d) => d.id));
            const unmigratedDecks = legacy.decks.filter((d) => !publicIds.has(d.id));
            if (unmigratedDecks.length > 0) {
              const keepIds = new Set(unmigratedDecks.map((d) => d.id));
              setLegacyCatalog({
                decks: unmigratedDecks,
                vocab: legacy.vocab.filter((v) => keepIds.has(v.deckId)),
                grammar: legacy.grammar.filter((g) => keepIds.has(g.deckId)),
              });
            } else {
              setLegacyCatalog(null);
            }
            showToast('Đăng nhập thành công với quyền Quản trị viên (Admin).', 'success');
          } else {
            setLegacyCatalog(null);
            showToast('Đã đồng bộ tiến độ học cá nhân.', 'success');
          }
        } catch (err) {
          console.error('Cloud hydration error:', err);
          showToast('Chưa thể đồng bộ đám mây; đang dùng dữ liệu cục bộ.', 'error');
        } finally {
          setSyncing(false);
        }
      } else if (!nextUser) {
        hydratedUidRef.current = null;
        setLegacyCatalog(null);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(
    () => computeUserStats(profile, vocab, grammar, quizzes, activities),
    [profile, vocab, grammar, quizzes, activities]
  );

  // Idempotent XP award helper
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

  const requireAdmin = useCallback((): boolean => {
    if (!isAdmin || !user) {
      showToast(`Chỉ tài khoản Quản trị viên (${ADMIN_EMAIL}) mới có quyền chỉnh sửa file Excel.`, 'error');
      return false;
    }
    return true;
  }, [isAdmin, user, showToast]);

  const handleOpenImport = () => {
    if (!requireAdmin()) {
      setAuthOpen(true);
      return;
    }
    setImportOpen(true);
  };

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
      showToast('Đã đăng xuất. Bạn vẫn có thể xem các bộ từ công khai.', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleMigrateLegacy = async () => {
    if (!requireAdmin() || !user || !legacyCatalog || legacyCatalog.decks.length === 0) return;
    setSyncing(true);
    try {
      await publishLegacyCatalogToPublic(user.uid, legacyCatalog);
      await refreshPublicCatalog(true);
      setLegacyCatalog(null);
      showToast(`Đã đăng công khai ${legacyCatalog.decks.length} bộ Excel cũ cho mọi người!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Không thể đăng bộ cũ lên công khai. Vui lòng thử lại.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  // Admin-only: Import Excel directly into public online catalog
  const handleExcelImport = async (payload: {
    deck: VocabDeck;
    isExistingDeck: boolean;
    vocabItems: VocabItem[];
    grammarSections: GrammarSection[];
  }) => {
    if (!requireAdmin() || !user) return;
    const { deck, isExistingDeck, vocabItems, grammarSections } = payload;

    setSyncing(true);
    try {
      await publishDeckToPublic(user.uid, deck);
      if (vocabItems.length > 0) await publishVocabBatchToPublic(user.uid, vocabItems);
      if (grammarSections.length > 0) await publishGrammarBatchToPublic(user.uid, grammarSections);

      setDecks((prev) =>
        isExistingDeck ? prev.map((d) => (d.id === deck.id ? deck : d)) : [deck, ...prev]
      );
      if (vocabItems.length > 0) {
        setRawVocab((prev) => [...prev, ...vocabItems]);
      }
      if (grammarSections.length > 0) {
        setGrammar((prev) => [...prev, ...grammarSections]);
      }

      awardXp(
        'import',
        `Đăng file Excel: ${deck.sourceFileName || deck.title}`,
        25,
        `import_${deck.id}_${vocabItems.length}_${grammarSections.length}`
      );

      showToast(
        `Đã đăng công khai ${vocabItems.length} từ vựng và ${grammarSections.length} mục ngữ pháp!`,
        'success'
      );
      if (vocabItems.length > 0) setActiveTab('vocabulary');
      else if (grammarSections.length > 0) setActiveTab('grammar');
    } catch (err) {
      console.error(err);
      showToast('Lỗi khi xuất bản file Excel lên máy chủ. Vui lòng kiểm tra quyền Admin.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  // Personal progress updater (available to ALL learners & admin)
  const updateProgressForVocab = (
    vocabId: string,
    updater: (prev: VocabProgress) => VocabProgress
  ) => {
    const now = Date.now();
    const existingProg: VocabProgress = progressMap[vocabId] ?? {
      vocabId,
      isMastered: false,
      isFavorite: false,
      reviewCount: 0,
      correctCount: 0,
      wrongCount: 0,
      lastReviewedAt: null,
      updatedAt: now,
    };
    const nextProg = updater(existingProg);
    setProgressMap((prev) => ({ ...prev, [vocabId]: nextProg }));
    if (user) {
      void saveUserProgressCloud(user.uid, nextProg).catch((e) => console.error(e));
    }
  };

  const handleToggleMastered = (id: string) => {
    const item = vocab.find((v) => v.id === id);
    if (!item) return;
    const nextMastered = !item.isMastered;
    const now = Date.now();
    updateProgressForVocab(id, (prev) => ({
      ...prev,
      isMastered: nextMastered,
      reviewCount: prev.reviewCount + 1,
      lastReviewedAt: now,
      updatedAt: now,
    }));
    if (nextMastered) {
      awardXp(
        'vocab_master',
        `Thuộc từ: ${item.kanji || item.hiragana || item.meaning}`,
        10,
        `master_${item.id}`
      );
    }
  };

  const handleToggleFavorite = (id: string) => {
    const item = vocab.find((v) => v.id === id);
    if (!item) return;
    const now = Date.now();
    updateProgressForVocab(id, (prev) => ({
      ...prev,
      isFavorite: !prev.isFavorite,
      updatedAt: now,
    }));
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

  // Admin-only: Add or Edit shared vocabulary
  const handleAddOrEditVocab = async (input: Partial<VocabItem> & { deckId: string }) => {
    if (!requireAdmin() || !user) return;
    const now = Date.now();
    if (input.id) {
      const existingItem = rawVocab.find((v) => v.id === input.id);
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
      try {
        await updatePublicVocabCloud(updatedItem);
        setRawVocab((prev) => prev.map((item) => (item.id === input.id ? updatedItem : item)));
        showToast('Đã cập nhật từ vựng công khai.', 'success');
      } catch (e) {
        console.error(e);
        showToast('Lỗi khi cập nhật từ vựng.', 'error');
      }
      return;
    }

    let deckId = input.deckId;
    let targetDeck = decks.find((d) => d.id === deckId);
    const isNewDeck = !targetDeck;
    if (!targetDeck) {
      targetDeck = {
        id: deckId || `deck_${now.toString(36)}`,
        title: 'Từ vựng tự thêm',
        description: 'Bộ từ vựng do Admin tạo',
        sourceFileName: 'Thủ công',
        vocabCount: 1,
        grammarCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      deckId = targetDeck.id;
    } else {
      targetDeck = {
        ...targetDeck,
        vocabCount: targetDeck.vocabCount + 1,
        updatedAt: now,
      };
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
      rawIndex: rawVocab.length + 1,
      isMastered: false,
      isFavorite: false,
      reviewCount: 0,
      correctCount: 0,
      wrongCount: 0,
      lastReviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await publishDeckToPublic(user.uid, targetDeck);
      await publishVocabBatchToPublic(user.uid, [newItem]);
      setDecks((prev) =>
        isNewDeck ? [targetDeck!, ...prev] : prev.map((d) => (d.id === deckId ? targetDeck! : d))
      );
      setRawVocab((prev) => [...prev, newItem]);
      showToast('Đã thêm từ vựng mới lên hệ thống công khai.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Lỗi khi thêm từ vựng.', 'error');
    }
  };

  // Admin-only: Delete shared vocabulary
  const handleDeleteVocab = async (id: string) => {
    if (!requireAdmin()) return;
    const target = rawVocab.find((v) => v.id === id);
    if (!target) return;
    try {
      await deletePublicVocabCloud(id);
      setRawVocab((prev) => prev.filter((v) => v.id !== id));
      const nextDeck = decks.find((d) => d.id === target.deckId);
      if (nextDeck && user) {
        const updatedDeck: VocabDeck = {
          ...nextDeck,
          vocabCount: Math.max(0, nextDeck.vocabCount - 1),
          updatedAt: Date.now(),
        };
        setDecks((prev) => prev.map((d) => (d.id === updatedDeck.id ? updatedDeck : d)));
        void publishDeckToPublic(user.uid, updatedDeck).catch((e) => console.error(e));
      }
      showToast('Đã xóa từ vựng khỏi hệ thống công khai.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Lỗi khi xóa từ vựng.', 'error');
    }
  };

  const handleRecordPracticeAnswer = (
    vocabId: string,
    correct: boolean,
    modeLabel: string,
    sessionId: string,
    qIndex: number
  ) => {
    const now = Date.now();
    updateProgressForVocab(vocabId, (prev) => ({
      ...prev,
      reviewCount: prev.reviewCount + 1,
      correctCount: prev.correctCount + (correct ? 1 : 0),
      wrongCount: prev.wrongCount + (correct ? 0 : 1),
      lastReviewedAt: now,
      updatedAt: now,
    }));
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

  // Admin-only: Delete shared deck
  const handleDeleteDeck = async (deckId: string) => {
    if (!requireAdmin()) return;
    const vIds = rawVocab.filter((v) => v.deckId === deckId).map((v) => v.id);
    const gIds = grammar.filter((g) => g.deckId === deckId).map((g) => g.id);
    try {
      await deletePublicDeckCloud(deckId, vIds, gIds);
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      setRawVocab((prev) => prev.filter((v) => v.deckId !== deckId));
      setGrammar((prev) => prev.filter((g) => g.deckId !== deckId));
      showToast('Đã xóa bộ dữ liệu công khai.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Lỗi khi xóa bộ dữ liệu.', 'error');
    }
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
    clearPersonalLocalData();
    awardedKeysRef.current.clear();
    setProfile(createDefaultProfile());
    setProgressMap({});
    setQuizzes([]);
    setActivities([]);
    setAwardedKeys([]);
    showToast('Đã đặt lại tiến độ học cá nhân trên trình duyệt này.', 'info');
  };

  const legacyPrivateCount = legacyCatalog?.decks.length ?? 0;

  return (
    <LayoutShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      profile={profile}
      stats={stats}
      theme={profile.theme}
      onToggleTheme={handleToggleTheme}
      onOpenImport={handleOpenImport}
      onOpenAuth={() => setAuthOpen(true)}
      onRefreshPublic={() => void refreshPublicCatalog(false)}
      isAdmin={isAdmin}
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
          isAdmin={isAdmin}
          legacyPrivateCount={legacyPrivateCount}
          onMigrateLegacy={() => void handleMigrateLegacy()}
          onRefreshPublic={() => void refreshPublicCatalog(false)}
          onNavigate={setActiveTab}
          onOpenImport={handleOpenImport}
        />
      )}

      {activeTab === 'vocabulary' && (
        <VocabularyView
          decks={decks}
          vocab={vocab}
          isAdmin={isAdmin}
          onRefreshPublic={() => void refreshPublicCatalog(false)}
          onOpenImport={handleOpenImport}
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
          isAdmin={isAdmin}
          onRefreshPublic={() => void refreshPublicCatalog(false)}
          onOpenImport={handleOpenImport}
          onRecordPracticeAnswer={handleRecordPracticeAnswer}
        />
      )}

      {activeTab === 'quiz' && (
        <QuizView
          decks={decks}
          vocab={vocab}
          quizzes={quizzes}
          isAdmin={isAdmin}
          onRefreshPublic={() => void refreshPublicCatalog(false)}
          onOpenImport={handleOpenImport}
          onSaveQuizResult={handleSaveQuizResult}
        />
      )}

      {activeTab === 'grammar' && (
        <GrammarView
          grammar={grammar}
          isAdmin={isAdmin}
          onRefreshPublic={() => void refreshPublicCatalog(false)}
          onOpenImport={handleOpenImport}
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
          isAdmin={isAdmin}
          legacyPrivateCount={legacyPrivateCount}
          onMigrateLegacy={() => void handleMigrateLegacy()}
          onUpdateProfile={handleUpdateProfile}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenImport={handleOpenImport}
          onDeleteDeck={handleDeleteDeck}
          onExportBackup={handleExportBackup}
          onResetLocal={handleResetLocal}
        />
      )}

      {isAdmin && (
        <ExcelImportModal
          open={importOpen}
          existingDecks={decks}
          onClose={() => setImportOpen(false)}
          onImport={handleExcelImport}
        />
      )}

      <AuthModal
        open={authOpen}
        user={user}
        isAdmin={isAdmin}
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
