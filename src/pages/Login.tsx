import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { FileText, Mail, Lock, AlertCircle } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'خطا در ورود به سیستم');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (userEmail: string) => {
    setEmail(userEmail);
    setPassword('password');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl flex gap-8">
        <div className="flex-1 bg-white rounded-3xl shadow-2xl p-12">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl mb-6 shadow-lg shadow-blue-600/30">
                <FileText className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-4xl font-bold text-slate-800 mb-3">سیستم مدیریت اسناد</h1>
              <p className="text-slate-600 text-lg">ورود به پنل کاربری</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">ایمیل</label>
                <div className="relative">
                  <Mail className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pr-12 pl-4 py-4 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="example@company.com"
                    required
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">رمز عبور</label>
                <div className="relative">
                  <Lock className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pr-12 pl-4 py-4 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold text-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'در حال ورود...' : 'ورود به سیستم'}
              </button>
            </form>

            {/* <div className="mt-10" v-if="false">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-slate-500">ورود سریع برای تست</span>
                </div>
              </div>

              <div className="mt-6 grid gap-3">
                <button
                  type="button"
                  onClick={() => quickLogin('ali.ahmadi@company.com')}
                  className="p-4 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 text-right"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">علی احمدی</p>
                      <p className="text-sm text-slate-600">ادمین - دسترسی کامل</p>
                    </div>
                    <span className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium">Admin</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => quickLogin('sara.mohammadi@company.com')}
                  className="p-4 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 text-right"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">سارا محمدی</p>
                      <p className="text-sm text-slate-600">مدیر - مدیریت تیم</p>
                    </div>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs font-medium">Manager</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => quickLogin('mohammad.rezaei@company.com')}
                  className="p-4 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 text-right"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">محمد رضایی</p>
                      <p className="text-sm text-slate-600">کاربر - دسترسی محدود</p>
                    </div>
                    <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">User</span>
                  </div>
                </button>
              </div>
            </div> */}
          </div>
        </div>

        <div className="hidden lg:flex flex-1 flex-col justify-center">
          <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-12 text-white shadow-2xl">
            <h2 className="text-3xl font-bold mb-6">سیستم مدیریت اسناد حرفه‌ای</h2>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">مدیریت کامل اسناد</h3>
                  <p className="text-blue-100">ایجاد، ویرایش، آپلود و مدیریت اسناد با امکانات پیشرفته</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">ورژن‌بندی خودکار</h3>
                  <p className="text-blue-100">تاریخچه کامل تغییرات و نسخه‌های مختلف اسناد</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">کنترل دسترسی پیشرفته</h3>
                  <p className="text-blue-100">مدیریت سطوح دسترسی و فرآیندهای تایید</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">گزارش‌گیری جامع</h3>
                  <p className="text-blue-100">تحلیل و آمار دقیق از عملکرد و فعالیت‌ها</p>
                </div>
              </div>
            </div>

            {/* <div className="mt-12 pt-8 border-t border-white/20">
              <p className="text-blue-100 text-sm">
                مناسب برای سازمان‌های بزرگ با تعداد کاربر بالا
              </p>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
}
