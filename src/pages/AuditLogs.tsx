import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { AuditLog, User } from '../types';
import { History, Filter, ChevronLeft, ChevronRight, Activity } from 'lucide-react';

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [userFilter, setUserFilter] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    loadLogs();
  }, [currentPage, userFilter, entityTypeFilter]);

  const loadUsers = async () => {
    try {
      const usersData = await api.users.getAll();
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadLogs = async () => {
    try {
      const filters: any = {
        page: currentPage,
        limit: 20,
      };
      if (userFilter) filters.userId = userFilter;
      if (entityTypeFilter) filters.entityType = entityTypeFilter;

      const { logs: logsData, total } = await api.auditLogs.getAll(filters);
      setLogs(logsData);
      setTotalPages(Math.ceil(total / 20));
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getUserName = (userId: string) => {
    return users.find(u => u.id === userId)?.full_name || 'نامشخص';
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

  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      create: 'bg-blue-100 text-blue-700',
      update: 'bg-amber-100 text-amber-700',
      delete: 'bg-red-100 text-red-700',
      view: 'bg-slate-100 text-slate-700',
      download: 'bg-slate-100 text-slate-700',
      approve: 'bg-green-100 text-green-700',
      reject: 'bg-red-100 text-red-700',
    };
    return colors[action] || 'bg-slate-100 text-slate-700';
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
        <h1 className="text-3xl font-bold text-slate-800">تاریخچه فعالیت</h1>
        <p className="text-slate-600 mt-2">مشاهده تمامی فعالیت‌های انجام شده در سیستم</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <div className="flex gap-4">
            <select
              value={userFilter}
              onChange={(e) => {
                setUserFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">همه کاربران</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.full_name}</option>
              ))}
            </select>

            <select
              value={entityTypeFilter}
              onChange={(e) => {
                setEntityTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">همه موارد</option>
              <option value="document">سند</option>
              <option value="group">گروه</option>
              <option value="user">کاربر</option>
              <option value="permission">دسترسی</option>
              <option value="workflow">فرآیند</option>
            </select>
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-3">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                <div className="p-3 bg-white rounded-lg border border-slate-200 flex-shrink-0">
                  <Activity className="w-5 h-5 text-slate-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-semibold text-slate-800">{getUserName(log.user_id)}</span>
                    <span className={`px-2 py-1 rounded-md text-xs font-medium ${getActionColor(log.action)}`}>
                      {getActionLabel(log.action)}
                    </span>
                    <span className="text-slate-600">{getEntityLabel(log.entity_type)}</span>
                  </div>
                  {Object.keys(log.details).length > 0 && (
                    <div className="text-sm text-slate-600 mt-2">
                      {Object.entries(log.details).map(([key, value]) => (
                        <span key={key} className="mr-4">
                          <span className="font-medium">{key}:</span> {String(value)}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                    <span>{new Date(log.created_at).toLocaleDateString('fa-IR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}</span>
                    <span>•</span>
                    <span>IP: {log.ip_address}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {logs.length === 0 && (
            <div className="text-center py-12">
              <History className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">هیچ فعالیتی ثبت نشده است</p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <span className="text-sm text-slate-600">
                صفحه {currentPage} از {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
