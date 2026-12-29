import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  Cloud,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  PenLine,
  RefreshCw,
  ShieldCheck,
  Sun,
  UserCircle,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { AppTab, UserComputedStats, UserProfile } from '../types';
import { DEFAULT_AVATAR_URL } from '../lib/storage';

interface LayoutShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  profile: UserProfile;
  stats: UserComputedStats;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenImport: () => void;
  onOpenAuth: () => void;
  onRefreshPublic: () => void;
  isAdmin: boolean;
  user: User | null;
  syncing: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  jpLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Tổng quan', jpLabel: 'ホーム', icon: LayoutDashboard },
  { id: 'vocabulary', label: 'Học từ vựng', jpLabel: '単語', icon: BookOpen },
  { id: 'practice', label: 'Luyện tập', jpLabel: '練習', icon: PenLine },
  { id: 'quiz', label: 'Kiểm tra', jpLabel: 'テスト', icon: GraduationCap },
  { id: 'grammar', label: 'Ngữ pháp', jpLabel: '文法', icon: Library },
  { id: 'tutor', label: 'AI Tutor', jpLabel: '先生AI', icon: Bot },
  { id: 'achievements', label: 'Thành tích', jpLabel: '達成', icon: Award },
  { id: 'profile', label: 'Cá nhân', jpLabel: 'プロフィール', icon: UserCircle },
];

export function LayoutShell({
  activeTab,
  onSelectTab,
  profile,
  stats,
  theme,
  onToggleTheme,
  onOpenImport,
  onOpenAuth,
  onRefreshPublic,
  isAdmin,
  user,
  syncing,
  children,
}: LayoutShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleNav = (id: AppTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-sky-400 text-white flex items-center justify-center font-jp font-bold text-lg shadow-sm shrink-0">
            日
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 leading-tight truncate">
              Nihongo Master
            </div>
            <div className="font-jp text-[11px] text-violet-600 dark:text-violet-300 leading-tight mt-0.5">
              日本語学習
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Đóng menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto" aria-label="Điều hướng chính">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-violet-50 dark:hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-200'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              <span
                className={`font-jp text-[11px] shrink-0 ${
                  active ? 'text-violet-100' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {item.jpLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Level progress footer */}
      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="p-3 rounded-xl bg-violet-50/80 dark:bg-violet-500/10">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-violet-900 dark:text-violet-200 tabular-nums">
              Cấp độ {stats.level}
            </span>
            <span className="font-mono-num text-violet-700 dark:text-violet-300">
              {stats.xp} XP
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-violet-200/70 dark:bg-violet-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400 transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((stats.levelXpCurrent / Math.max(1, stats.levelXpNext)) * 100))}%`,
              }}
            />
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1.5 tabular-nums">
            Chuỗi học: {stats.streakDays} ngày
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAuth}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-left cursor-pointer"
        >
          <img
            src={user?.photoURL || profile.avatarUrl || DEFAULT_AVATAR_URL}
            alt={profile.displayName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {user?.displayName || profile.displayName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
              {isAdmin && <ShieldCheck className="w-3 h-3 text-violet-500 shrink-0" />}
              <span className="truncate">
                {syncing
                  ? 'Đang đồng bộ...'
                  : isAdmin
                  ? 'Quản trị viên (Admin)'
                  : user
                  ? 'Học viên · Chỉ xem'
                  : 'Khách · Chỉ xem'}
              </span>
            </div>
          </div>
          <Cloud className="w-4 h-4 text-sky-500 shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen app-bg-mesh text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200/80 dark:border-slate-800 glass-surface sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-white dark:bg-[#171A26] border-r border-slate-200 dark:border-slate-800 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200/70 dark:border-slate-800 glass-surface flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2">
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                {currentNav.label}
              </h1>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 hidden sm:inline">
                /
              </span>
              <span className="font-jp text-xs text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                {currentNav.jpLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onRefreshPublic}
              disabled={syncing}
              title="Tải dữ liệu Excel mới nhất từ Admin"
              aria-label="Làm mới dữ liệu"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Làm mới</span>
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Nhập Excel</span>
              </button>
            ) : !user ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
