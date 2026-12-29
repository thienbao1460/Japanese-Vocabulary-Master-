export type AppTab =
  | 'dashboard'
  | 'vocabulary'
  | 'practice'
  | 'quiz'
  | 'grammar'
  | 'tutor'
  | 'achievements'
  | 'profile';

export type PracticeMode =
  | 'jp-to-vi'
  | 'vi-to-kanji'
  | 'hiragana'
  | 'romaji'
  | 'listening'
  | 'fill-blank'
  | 'matching'
  | 'scramble';

export type DifficultyLevel = 'basic' | 'intermediate' | 'advanced';

export interface VocabDeck {
  id: string;
  title: string;
  description: string;
  sourceFileName: string;
  vocabCount: number;
  grammarCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface VocabItem {
  id: string;
  deckId: string;
  kanji: string;
  hiragana: string;
  romaji: string;
  meaning: string;
  note: string;
  category: string;
  rawIndex: number;
  isMastered: boolean;
  isFavorite: boolean;
  reviewCount: number;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface VocabProgress {
  vocabId: string;
  isMastered: boolean;
  isFavorite: boolean;
  reviewCount: number;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt: number | null;
  updatedAt: number;
}

export interface GrammarSection {
  id: string;
  deckId: string;
  sheetName: string;
  title: string;
  category: string;
  headers: string[];
  rows: string[][];
  notes: string[];
  rawIndex: number;
  createdAt: number;
}

export interface QuizWrongItem {
  vocabId: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  mode: string;
}

export interface QuizResult {
  id: string;
  deckId: string;
  title: string;
  difficulty: DifficultyLevel;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  score: number;
  durationSeconds: number;
  timeLimitMinutes: number;
  wrongItems: QuizWrongItem[];
  createdAt: number;
}

export interface ActivityEvent {
  id: string;
  dedupeKey: string;
  type: 'vocab_master' | 'vocab_review' | 'practice' | 'quiz' | 'import' | 'daily_goal';
  title: string;
  xpEarned: number;
  dateKey: string;
  createdAt: number;
}

export interface UserProfile {
  displayName: string;
  avatarUrl: string;
  xp: number;
  streakDays: number;
  longestStreak: number;
  lastStudyDate: string | null;
  dailyWordGoal: number;
  dailyXpGoal: number;
  theme: 'light' | 'dark';
  updatedAt: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  category: 'vocab' | 'quiz' | 'streak' | 'xp' | 'grammar';
  iconName: 'book' | 'target' | 'flame' | 'trophy' | 'star' | 'zap' | 'award' | 'layers';
  isUnlocked: (stats: UserComputedStats) => boolean;
  progress: (stats: UserComputedStats) => { current: number; target: number };
}

export interface UserComputedStats {
  totalVocab: number;
  masteredCount: number;
  unmasteredCount: number;
  favoriteCount: number;
  grammarSectionCount: number;
  totalQuizzes: number;
  highestScore: number;
  averageScore: number;
  completionRate: number;
  xp: number;
  level: number;
  levelXpCurrent: number;
  levelXpNext: number;
  streakDays: number;
  longestStreak: number;
  todayWordsStudied: number;
  todayXpEarned: number;
  todayPracticeCount: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  error?: boolean;
}

export interface ParsedExcelSheet {
  name: string;
  rawRows: string[][];
  detectedType: 'vocab' | 'grammar' | 'unknown';
  headerRowIndex: number;
  headers: string[];
  suggestedMapping: {
    kanji: number;
    hiragana: number;
    romaji: number;
    meaning: number;
    note: number;
    category: number;
  };
}
