import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Document, DocumentGroup, User } from '../types';
import {
  BarChart3,
  FileText,
  TrendingUp,
  Calendar,
  Users,
  Download,
} from 'lucide-react';

export default function Reports() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [groups, setGroups] = useState<DocumentGroup[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [docsData, groupsData, usersData] = await Promise.all([
        api.documents.getAll({ limit: 1000 }),
        api.documentGroups.getAll(),
        api.users.getAll(),
      ]);
      setDocuments(docsData.documents);
      setGroups(groupsData);
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDocuments = documents.filter(doc => {
    const docDate = new Date(doc.created_at);
    const from = new Date(dateRange.from);
    const to = new Date(dateRange.to);
    return docDate >= from && docDate <= to;
  });

  const stats = {
    total: filteredDocuments.length,
    draft: filteredDocuments.filter(d => d.status === 'draft').length,
    pending: filteredDocuments.filter(d => d.status === 'pending_review').length,
    approved: filteredDocuments.filter(d => d.status === 'approved').length,
    rejected: filteredDocuments.filter(d => d.status === 'rejected').length,
    archived: filteredDocuments.filter(d => d.status === 'archived').length,
  };

  const documentsByGroup = groups.map(group => ({
    groupName: group.name,
    count: filteredDocuments.filter(d => d.group_id === group.id).length,
  })).filter(g => g.count > 0).sort((a, b) => b.count - a.count);

  const documentsByUser = users.map(user => ({
    userName: user.full_name,
    count: filteredDocuments.filter(d => d.created_by === user.id).length,
  })).filter(u => u.count > 0).sort((a, b) => b.count - a.count);

  const documentsByMonth = Array.from({ length: 12 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (11 - i));
    const month = date.getMonth();
    const year = date.getFullYear();
    const count = documents.filter(d => {
      const docDate = new Date(d.created_at);
      return docDate.getMonth() === month && docDate.getFullYear() === year;
    }).length;
    return {
      month: date.toLocaleDateString('fa-IR', { month: 'short', year: 'numeric' }),
      count,
    };
  });

  const maxMonthCount = Math.max(...documentsByMonth.map(m => m.count), 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">گزارشات</h1>
          <p className="text-slate-600 mt-2">تحلیل و آمار اسناد</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/30">
          <Download className="w-5 h-5" />
          <span>دانلود گزارش</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Calendar className="w-5 h-5 text-slate-600" />
          <h2 className="text-lg font-bold text-slate-800">بازه زمانی</h2>
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-2">از تاریخ</label>
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-2">تا تاریخ</label>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">کل اسناد</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">پیش‌نویس</span>
            <FileText className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{stats.draft}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">در انتظار</span>
            <FileText className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">تایید شده</span>
            <FileText className="w-4 h-4 text-green-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{stats.approved}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">رد شده</span>
            <FileText className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{stats.rejected}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">بایگانی</span>
            <FileText className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{stats.archived}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg">
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">روند ایجاد اسناد (12 ماه اخیر)</h2>
        </div>
        <div className="flex items-end gap-2 h-64">
          {documentsByMonth.map((item, index) => (
            <div key={index} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex items-end justify-center h-48">
                <div
                  className="w-full bg-blue-600 rounded-t-lg hover:bg-blue-700 transition-all cursor-pointer relative group"
                  style={{
                    height: `${(item.count / maxMonthCount) * 100}%`,
                    minHeight: item.count > 0 ? '4px' : '0',
                  }}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {item.count} سند
                  </div>
                </div>
              </div>
              <span className="text-xs text-slate-600 text-center">{item.month}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">اسناد بر اساس گروه</h2>
          </div>
          <div className="space-y-3">
            {documentsByGroup.slice(0, 10).map((item, index) => (
              <div key={index} className="flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-lg font-bold text-sm flex-shrink-0">
                  {index + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-800">{item.groupName}</span>
                    <span className="text-sm font-bold text-slate-600">{item.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${(item.count / Math.max(...documentsByGroup.map(g => g.count))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Users className="w-5 h-5 text-slate-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">اسناد بر اساس کاربر</h2>
          </div>
          <div className="space-y-3">
            {documentsByUser.slice(0, 10).map((item, index) => (
              <div key={index} className="flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 bg-slate-100 text-slate-600 rounded-lg font-bold text-sm flex-shrink-0">
                  {index + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-800">{item.userName}</span>
                    <span className="text-sm font-bold text-slate-600">{item.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-600 rounded-full"
                      style={{
                        width: `${(item.count / Math.max(...documentsByUser.map(u => u.count))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
