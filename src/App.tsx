import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { usePermissions } from './hooks/usePermissions';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import TaskBoard from './pages/TaskBoard';
import AdminPanel from './pages/AdminPanel';
import AuditLogs from './pages/AuditLogs';
import Reports from './pages/Reports';
import Login from './pages/Login';
import UserProfile from './components/UserProfile';
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  Settings,
  History,
  BarChart3,
  LogOut,
  Menu,
  X,
  User as UserIcon,
} from 'lucide-react';

type Page = 'dashboard' | 'documents' | 'taskboard' | 'admin' | 'audit' | 'reports';

function MainApp() {
  const { user, logout } = useAuth();
  const { isAdmin } = usePermissions();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  if (!user) {
    return <Login />;
  }

  const navigation = [
    { id: 'dashboard', name: 'داشبورد', icon: LayoutDashboard, show: true },
    { id: 'documents', name: 'مدیریت اسناد', icon: FileText, show: true },
    { id: 'taskboard', name: 'کارتابل', icon: CheckSquare, show: true },
    { id: 'reports', name: 'گزارشات', icon: BarChart3, show: true },
    { id: 'audit', name: 'تاریخچه فعالیت', icon: History, show: true },
    { id: 'admin', name: 'پنل مدیریت', icon: Settings, show: isAdmin },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'documents':
        return <Documents />;
      case 'taskboard':
        return <TaskBoard />;
      case 'admin':
        return <AdminPanel />;
      case 'audit':
        return <AuditLogs />;
      case 'reports':
        return <Reports />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      <aside
        className={`${
          sidebarOpen ? 'w-72' : 'w-20'
        } bg-white border-l border-slate-200 transition-all duration-300 flex flex-col`}
      >
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-slate-800">سیستم DMS</h1>
                  <p className="text-xs text-slate-500">مدیریت اسناد</p>
                </div>
              </div>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navigation.filter(item => item.show).map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id as Page)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span className="font-medium">{item.name}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className={`${sidebarOpen ? 'mb-4' : 'mb-2'}`}>
            {sidebarOpen && (
              <button
                onClick={() => setShowProfile(true)}
                className="w-full bg-slate-50 hover:bg-slate-100 rounded-xl p-3 transition-colors text-right"
              >
                <p className="text-sm font-semibold text-slate-800">{user.full_name}</p>
                <p className="text-xs text-slate-500 mt-1">{user.email}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`px-2 py-1 text-xs rounded-md ${
                      user.role === 'admin'
                        ? 'bg-red-100 text-red-700'
                        : user.role === 'manager'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {user.role === 'admin' ? 'ادمین' : user.role === 'manager' ? 'مدیر' : 'کاربر'}
                  </span>
                  <span className="px-2 py-1 text-xs bg-slate-100 text-slate-700 rounded-md">
                    {user.department}
                  </span>
                </div>
              </button>
            )}
            {!sidebarOpen && (
              <button
                onClick={() => setShowProfile(true)}
                className="w-full p-3 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <UserIcon className="w-5 h-5 mx-auto" />
              </button>
            )}
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium">خروج</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {renderPage()}
        </div>
      </main>

      {showProfile && <UserProfile onClose={() => setShowProfile(false)} />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
