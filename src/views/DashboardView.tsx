import { useMemo } from 'react';
import heroStudyBanner from '../assets/images/hero_study_banner_1798347886465.jpg';
import {
  ArrowRight,
  BookOpen,
  FileSpreadsheet,
  Flame,
  GraduationCap,
  PenLine,
  Target,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ActivityEvent,
  AppTab,
  QuizResult,
  UserComputedStats,
  UserProfile,
  VocabDeck,
} from '../types';
import { getDateKey, getLevelTitle } from '../lib/gamification';

interface DashboardViewProps {
  profile: UserProfile;
  stats: UserComputedStats;
  decks: VocabDeck[];
  quizzes: QuizResult[];
  activities: ActivityEvent[];
  isAdmin: boolean;
  legacyPrivateCount: number;
  onMigrateLegacy: () => void;
  onRefreshPublic: () => void;
  onNavigate: (tab: AppTab) => void;
  onOpenImport: () => void;
}

const HERO_IMAGE = heroStudyBanner;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function DashboardView({
  profile,
  stats,
  decks,
  quizzes,
  activities,
  isAdmin,
  legacyPrivateCount,
  onMigrateLegacy,
  onRefreshPublic,
  onNavigate,
  onOpenImport,
}: DashboardViewProps) {
  const dailyWordPct = Math.min(
    100,
    Math.round((stats.todayWordsStudied / Math.max(1, profile.dailyWordGoal)) * 100)
  );
  const dailyXpPct = Math.min(
    100,
    Math.round((stats.todayXpEarned / Math.max(1, profile.dailyXpGoal)) * 100)
  );

  // Build real 7-day activity chart from saved activities
  const chartData = useMemo(() => {
    const days: Array<{ dateKey: string; label: string; xp: number; words: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getDateKey(d.getTime());
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      const dayActs = activities.filter((a) => a.dateKey === key);
      days.push({
        dateKey: key,
        label,
        xp: dayActs.reduce((sum, a) => sum + a.xpEarned, 0),
        words: dayActs.filter((a) => a.type === 'vocab_master' || a.type === 'vocab_review').length,
      });
    }
    return days;
  }, [activities]);

  const recentActivities = useMemo(() => activities.slice(0, 6), [activities]);

  const kpiCards = [
    { label: 'Tổng từ vựng', value: stats.totalVocab, sub: `${decks.length} bộ dữ liệu` },
    { label: 'Từ đã thuộc', value: stats.masteredCount, sub: `${stats.completionRate}% hoàn thành` },
    { label: 'Từ chưa thuộc', value: stats.unmasteredCount, sub: `${stats.favoriteCount} từ yêu thích` },
    { label: 'Bài kiểm tra', value: stats.totalQuizzes, sub: stats.totalQuizzes > 0 ? `TB ${stats.averageScore} điểm` : 'Chưa có bài làm' },
    { label: 'Điểm cao nhất', value: stats.totalQuizzes > 0 ? `${stats.highestScore}` : '—', sub: 'Thang điểm 100' },
    { label: 'Chuỗi học tập', value: `${stats.streakDays} ngày`, sub: `Kỷ lục ${stats.longestStreak} ngày` },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner Split */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-violet-600 dark:text-violet-300 mb-2">
              {getGreeting()}, {profile.displayName} · Cấp độ {stats.level} ({getLevelTitle(stats.level)})
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance] mb-3">
              {stats.totalVocab > 0
                ? 'Hôm nay bạn muốn chinh phục những từ tiếng Nhật nào?'
                : isAdmin
                ? 'Sẵn sàng đăng tải bộ từ vựng Excel lên web'
                : 'Đang chờ quản trị viên cập nhật bộ từ vựng'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              {stats.totalVocab > 0
                ? `Bạn đã ghi nhớ ${stats.masteredCount}/${stats.totalVocab} từ (${stats.completionRate}%). Mục tiêu hôm nay: học ${profile.dailyWordGoal} từ và đạt ${profile.dailyXpGoal} XP.`
                : isAdmin
                ? 'Tải lên file Excel để chia sẻ công khai toàn bộ sheet Từ vựng và Ngữ pháp cho mọi người học trực tuyến.'
                : 'Toàn bộ bộ từ vựng và ngữ pháp do quản trị viên đăng tải sẽ hiển thị ở đây ở chế độ chỉ đọc để bạn tự do luyện tập.'}
            </p>
            {isAdmin && legacyPrivateCount > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
                <span>
                  Phát hiện <strong>{legacyPrivateCount} bộ Excel cũ</strong> đang ở chế độ riêng tư. Xuất bản để mọi người đều xem được?
                </span>
                <button
                  type="button"
                  onClick={onMigrateLegacy}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  Đăng công khai ngay
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* Daily Goals */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-violet-500" />
                    Từ vựng hôm nay
                  </span>
                  <span className="font-mono-num text-slate-600 dark:text-slate-400">
                    {stats.todayWordsStudied}/{profile.dailyWordGoal}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-500 transition-all duration-300"
                    style={{ width: `${dailyWordPct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-sky-500" />
                    XP hôm nay
                  </span>
                  <span className="font-mono-num text-slate-600 dark:text-slate-400">
                    {stats.todayXpEarned}/{profile.dailyXpGoal} XP
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${dailyXpPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {stats.totalVocab > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('vocabulary')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    Học Flashcard ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('practice')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PenLine className="w-4 h-4" />
                    Luyện tập nhanh
                  </button>
                </>
              ) : (
                <>
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={onOpenImport}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      Nhập file Excel ngay
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onRefreshPublic}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Tải lại dữ liệu mới nhất
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('tutor')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Hỏi AI Tutor
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-gradient-to-br from-violet-100 via-sky-50 to-white dark:from-violet-950/50 dark:via-sky-950/30 dark:to-[#171A26]">
          <img
            src={HERO_IMAGE}
            alt="Góc học tiếng Nhật gọn gàng với sổ tay và tách trà"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* 6 KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-4 flex flex-col justify-between gap-2"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </div>
            <div className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {item.value}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {item.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Progress Chart + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                Tiến độ XP 7 ngày gần nhất
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng tích lũy: {stats.xp} XP · Hoàn thành bộ từ: {stats.completionRate}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              Xem thành tích →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C5CFC" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#7C5CFC" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.25)',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [`${value} XP`, 'Điểm kinh nghiệm']}
                />
                <Area
                  type="monotone"
                  dataKey="xp"
                  stroke="#7C5CFC"
                  strokeWidth={2.5}
                  fill="url(#xpGradient)"
                  activeDot={{ r: 5, fill: '#7C5CFC' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Hoạt động gần đây
            </h3>
            <Trophy className="w-4 h-4 text-violet-500 shrink-0" />
          </div>

          {recentActivities.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                {isAdmin
                  ? 'Chưa có hoạt động học tập nào. Hãy nhập file Excel và bắt đầu bài học đầu tiên!'
                  : 'Chưa có hoạt động học tập nào. Chọn một bộ từ vựng để bắt đầu ghi nhớ!'}
              </p>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
                >
                  Nhập bộ từ vựng
                </button>
              ) : stats.totalVocab > 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('vocabulary')}
                  className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
                >
                  Bắt đầu học từ vựng
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentActivities.map((act) => (
                <li key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {act.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {new Date(act.createdAt).toLocaleDateString('vi-VN')} ·{' '}
                      {new Date(act.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  {act.xpEarned > 0 && (
                    <span className="font-mono-num text-xs font-semibold text-violet-600 dark:text-violet-300 shrink-0">
                      +{act.xpEarned} XP
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {quizzes.length > 0 && (
            <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Bài kiểm tra gần nhất
              </span>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="font-mono-num font-semibold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                {quizzes[0].score}/100
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
