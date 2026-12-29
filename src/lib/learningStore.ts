import { PlatformLocalState } from '../types';

const PLATFORM_KEY = 'jvm_platform_state_v1';

export const DEFAULT_APPEARANCE = {
  customBgColor: null,
  wallpaperPreset: null,
  hasCustomWallpaper: false,
  wallpaperOpacity: 0.24,
  wallpaperBlur: 0,
};

export function createDefaultPlatformState(): PlatformLocalState {
  return {
    themePreset: 'sakura',
    targetJlpt: 'N5',
    customAvatarUrl: null,
    appearance: { ...DEFAULT_APPEARANCE },
    musicVolume: 0.45,
    musicLoop: true,
    memberGrade: null,
    completedThcsLessons: [],
    srsMap: {},
    kanjiMastered: [],
    kanjiBookmarks: [],
    grammarBookmarks: [],
    mistakes: [],
    jlptHistory: [],
    studyMinutesByDate: {},
    dailyRewardDate: null,
    schedule: [
      { id: 'sch_mon', day: 'Thứ 2', timeSlot: '19:30', focus: 'Từ vựng SRS & Flashcard', minutes: 20, completed: false },
      { id: 'sch_wed', day: 'Thứ 4', timeSlot: '19:30', focus: 'Kanji & Luyện viết', minutes: 25, completed: false },
      { id: 'sch_fri', day: 'Thứ 6', timeSlot: '19:30', focus: 'Ngữ pháp & Nghe Shadowing', minutes: 25, completed: false },
      { id: 'sch_sun', day: 'Chủ nhật', timeSlot: '09:00', focus: 'Đề luyện tập JLPT tổng hợp', minutes: 35, completed: false },
    ],
    collections: [],
    completedMissionsByDate: {},
    customKanji: [],
    customJlptQuestions: [],
  };
}

export function loadPlatformState(): PlatformLocalState {
  try {
    const raw = localStorage.getItem(PLATFORM_KEY);
    if (!raw) return createDefaultPlatformState();
    const parsed = JSON.parse(raw) as Partial<PlatformLocalState>;
    const defaults = createDefaultPlatformState();
    return {
      ...defaults,
      ...parsed,
      customAvatarUrl: typeof parsed.customAvatarUrl === 'string' ? parsed.customAvatarUrl : null,
      appearance: {
        ...DEFAULT_APPEARANCE,
        ...(parsed.appearance && typeof parsed.appearance === 'object' ? parsed.appearance : {}),
      },
      musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : 0.45,
      musicLoop: typeof parsed.musicLoop === 'boolean' ? parsed.musicLoop : true,
      memberGrade:
        parsed.memberGrade === 6 ||
        parsed.memberGrade === 7 ||
        parsed.memberGrade === 8 ||
        parsed.memberGrade === 9
          ? parsed.memberGrade
          : null,
      completedThcsLessons: Array.isArray(parsed.completedThcsLessons) ? parsed.completedThcsLessons : [],
      srsMap: parsed.srsMap ?? {},
      kanjiMastered: Array.isArray(parsed.kanjiMastered) ? parsed.kanjiMastered : [],
      kanjiBookmarks: Array.isArray(parsed.kanjiBookmarks) ? parsed.kanjiBookmarks : [],
      grammarBookmarks: Array.isArray(parsed.grammarBookmarks) ? parsed.grammarBookmarks : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      jlptHistory: Array.isArray(parsed.jlptHistory) ? parsed.jlptHistory : [],
      studyMinutesByDate: parsed.studyMinutesByDate ?? {},
      schedule: Array.isArray(parsed.schedule) && parsed.schedule.length > 0 ? parsed.schedule : defaults.schedule,
      collections: Array.isArray(parsed.collections) ? parsed.collections : [],
      completedMissionsByDate: parsed.completedMissionsByDate ?? {},
      customKanji: Array.isArray(parsed.customKanji) ? parsed.customKanji : [],
      customJlptQuestions: Array.isArray(parsed.customJlptQuestions) ? parsed.customJlptQuestions : [],
    };
  } catch {
    return createDefaultPlatformState();
  }
}

export function savePlatformState(state: PlatformLocalState): void {
  try {
    localStorage.setItem(PLATFORM_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Platform state save warning:', err);
  }
}
