import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import type { AuditLog } from '../types';
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Activity,
} from 'lucide-react';

interface DashboardStats {
  totalDocuments: number;
  pendingDocuments: number;
  approvedDocuments: number;
  rejectedDocuments: number;
  documentsByGroup: { groupId: string; groupName: string; count: number }[];
  recentActivity: AuditLog[];
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await api.statistics.getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      create: 'ایجاد',
      update: 'ویرایش',
      delete: 'حذف',
      view: 'مشاهده',
      download: 'دانلود',
      approve: 'تایید',
      reject: 'رد',
    };
    return labels[action] || action;
  };

  const getEntityLabel = (type: string) => {
    const labels: Record<string, string> = {
      document: 'سند',
      group: 'گروه',
      user: 'کاربر',
      permission: 'دسترسی',
      workflow: 'فرآیند',
    };
    return labels[type] || type;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">داشبورد</h1>
        <p className="text-slate-600 mt-2">خوش آمدید {user?.full_name}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-xl">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">کل اسناد</h3>
          <p className="text-3xl font-bold text-slate-800">{stats?.totalDocuments || 0}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-amber-100 rounded-xl">
              <Clock className="w-6 h-6 text-amber-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">در انتظار بررسی</h3>
          <p className="text-3xl font-bold text-slate-800">{stats?.pendingDocuments || 0}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-xl">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">تایید شده</h3>
          <p className="text-3xl font-bold text-slate-800">{stats?.approvedDocuments || 0}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-red-100 rounded-xl">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">رد شده</h3>
          <p className="text-3xl font-bold text-slate-800">{stats?.rejectedDocuments || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">توزیع اسناد بر اساس گروه</h2>
          </div>
          <div className="space-y-4">
            {stats?.documentsByGroup.map((group) => (
              <div key={group.groupId} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-700 font-medium">{group.groupName}</span>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-32 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${Math.min((group.count / (stats.totalDocuments || 1)) * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-slate-800 font-bold w-8 text-left">{group.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Activity className="w-5 h-5 text-slate-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">آخرین فعالیت‌ها</h2>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {stats?.recentActivity.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                <div className={`p-2 rounded-lg flex-shrink-0 ${
                  log.action === 'approve' ? 'bg-green-100' :
                  log.action === 'reject' ? 'bg-red-100' :
                  log.action === 'create' ? 'bg-blue-100' :
                  log.action === 'update' ? 'bg-amber-100' :
                  'bg-slate-100'
                }`}>
                  <Activity className={`w-4 h-4 ${
                    log.action === 'approve' ? 'text-green-600' :
                    log.action === 'reject' ? 'text-red-600' :
                    log.action === 'create' ? 'text-blue-600' :
                    log.action === 'update' ? 'text-amber-600' :
                    'text-slate-600'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800">
                    <span className="font-medium">{getActionLabel(log.action)}</span>
                    {' '}
                    <span className="text-slate-600">{getEntityLabel(log.entity_type)}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(log.created_at).toLocaleDateString('fa-IR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
