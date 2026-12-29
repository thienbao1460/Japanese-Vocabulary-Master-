import { useState } from 'react';
import {
  Cloud,
  Download,
  FileSpreadsheet,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ACHIEVEMENTS, getLevelTitle } from '../lib/gamification';
import { DEFAULT_AVATAR_URL } from '../lib/storage';
import { UserComputedStats, UserProfile, VocabDeck } from '../types';

interface ProfileViewProps {
  profile: UserProfile;
  stats: UserComputedStats;
  decks: VocabDeck[];
  user: User | null;
  isAdmin: boolean;
  legacyPrivateCount: number;
  onMigrateLegacy: () => void;
  onUpdateProfile: (partial: Partial<UserProfile>) => void;
  onOpenAuth: () => void;
  onOpenImport: () => void;
  onDeleteDeck: (deckId: string) => Promise<void>;
  onExportBackup: () => void;
  onResetLocal: () => void;
}

export function ProfileView({
  profile,
  stats,
  decks,
  user,
  isAdmin,
  legacyPrivateCount,
  onMigrateLegacy,
  onUpdateProfile,
  onOpenAuth,
  onOpenImport,
  onDeleteDeck,
  onExportBackup,
  onResetLocal,
}: ProfileViewProps) {
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [wordGoalDraft, setWordGoalDraft] = useState(profile.dailyWordGoal);
  const [xpGoalDraft, setXpGoalDraft] = useState(profile.dailyXpGoal);
  const [savedNotice, setSavedNotice] = useState(false);

  const unlockedBadges = ACHIEVEMENTS.filter((a) => a.isUnlocked(stats)).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      displayName: nameDraft.trim() || 'Học viên tiếng Nhật',
      dailyWordGoal: Math.max(1, Math.min(200, Number(wordGoalDraft) || 15)),
      dailyXpGoal: Math.max(10, Math.min(2000, Number(xpGoalDraft) || 100)),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Card */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={user?.photoURL || profile.avatarUrl || DEFAULT_AVATAR_URL}
            alt={profile.displayName}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
          />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              {profile.displayName}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Cấp độ {stats.level} · {getLevelTitle(stats.level)}
            </p>
            {user?.email && (
              <p className="text-xs text-sky-600 dark:text-sky-400 mt-0.5">{user.email}</p>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
              {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />}
              <span>
                {isAdmin
                  ? 'Quản trị viên · Toàn quyền chỉnh sửa file Excel online'
                  : 'Học viên · Chỉ xem file Excel, lưu tiến độ cá nhân'}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAuth}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
        >
          <Cloud className="w-4 h-4 text-sky-500" />
          {user ? 'Quản lý đồng bộ Firebase' : 'Kết nối Google / Firebase'}
        </button>
      </section>

      {/* Stats Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tổng XP</div>
          <div className="font-display text-2xl font-bold text-violet-600 dark:text-violet-300 mt-1">
            {stats.xp}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Từ đã thuộc</div>
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            {stats.masteredCount}/{stats.totalVocab}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Thành tích</div>
          <div className="font-display text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
            {unlockedBadges}/{ACHIEVEMENTS.length}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Chuỗi kỷ lục</div>
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            {stats.longestStreak} ngày
          </div>
        </div>
      </section>

      {/* Edit Goals Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
            Cài đặt hồ sơ & Mục tiêu học tập hằng ngày
          </h3>
          {savedNotice && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Đã lưu thay đổi
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Tên người học
            </span>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Mục tiêu từ/ngày
            </span>
            <input
              type="number"
              min={1}
              max={200}
              value={wordGoalDraft}
              onChange={(e) => setWordGoalDraft(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-sm font-mono-num text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Mục tiêu XP/ngày
            </span>
            <input
              type="number"
              min={10}
              max={2000}
              step={10}
              value={xpGoalDraft}
              onChange={(e) => setXpGoalDraft(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-sm font-mono-num text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Lưu cài đặt
          </button>
        </div>
      </form>

      {/* Deck Manager & Data Backup */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              {isAdmin ? `Quản lý bộ từ vựng công khai (${decks.length})` : `Bộ từ vựng của quản trị viên (${decks.length})`}
            </h3>
            {!isAdmin && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chế độ chỉ đọc — chỉ quản trị viên mới có thể thêm, sửa hoặc xóa file Excel.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && legacyPrivateCount > 0 && (
              <button
                type="button"
                onClick={onMigrateLegacy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Đăng {legacyPrivateCount} bộ cũ lên công khai
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Nhập thêm Excel
              </button>
            )}
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Sao lưu JSON
            </button>
          </div>
        </div>

        {decks.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            {isAdmin
              ? 'Chưa có bộ từ vựng công khai nào. Hãy nhấn "Nhập thêm Excel" để xuất bản cho mọi người.'
              : 'Quản trị viên chưa đăng tải bộ từ vựng nào lên hệ thống.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {decks.map((d) => (
              <li key={d.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {d.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {d.vocabCount} từ vựng · {d.grammarCount} mục ngữ pháp · {d.sourceFileName || 'Tự tạo'}
                  </div>
                </div>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => void onDeleteDeck(d.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                    aria-label={`Xóa bộ ${d.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : (
                  <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                    Chỉ xem
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Đặt lại tiến độ học cá nhân đang lưu trên trình duyệt này (không ảnh hưởng dữ liệu Excel của Admin).
          </span>
          <button
            type="button"
            onClick={onResetLocal}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            Đặt lại tiến độ cục bộ
          </button>
        </div>
      </section>
    </div>
  );
}
