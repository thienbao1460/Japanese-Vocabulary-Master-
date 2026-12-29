import { Cloud, Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { ADMIN_EMAIL } from '../lib/firebase';

interface AuthModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  firebaseEnabled: boolean;
  loading: boolean;
  error: string;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function AuthModal({
  open,
  user,
  isAdmin,
  firebaseEnabled,
  loading,
  error,
  onClose,
  onSignIn,
  onSignOut,
}: AuthModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A26] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                THCS Bình Thắng · Đồng bộ Online
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đăng nhập tài khoản học viên để lưu tiến độ học tập
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Người dùng'}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-bold flex items-center justify-center">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.displayName || 'Học viên Google'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user.email}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {isAdmin
                  ? 'Bạn đang đăng nhập với quyền Quản trị viên (Admin) trường THCS Bình Thắng. Bạn có toàn quyền tải lên, chỉnh sửa và xóa các file Excel chia sẻ công khai.'
                  : 'Bạn đang ở chế độ Học viên trường THCS Bình Thắng. Bạn xem và học toàn bộ bộ từ Excel của Admin, còn tiến độ học cá nhân được đồng bộ riêng cho tài khoản của bạn.'}
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-sm font-semibold cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                Học sinh trường <strong>THCS Bình Thắng</strong> có thể xem và học miễn phí toàn bộ bài học, từ vựng và ngữ pháp do quản trị viên đăng tải.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đăng nhập Google để đồng bộ tiến độ cá nhân (từ đã thuộc, yêu thích, điểm kiểm tra, chuỗi ngày học). Chỉ tài khoản quản trị (<span className="font-mono-num">{ADMIN_EMAIL}</span>) mới có quyền chỉnh sửa dữ liệu Excel.
              </p>
            </div>
            {!firebaseEnabled && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300">
                Firebase chưa được cấu hình. Ứng dụng đang hoạt động ổn định với LocalStorage.
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Xem với tư cách khách
              </button>
              <button
                type="button"
                disabled={!firebaseEnabled || loading}
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Đăng nhập Google
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
