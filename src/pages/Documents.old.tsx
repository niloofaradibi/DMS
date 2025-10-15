import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { usePermissions } from '../hooks/usePermissions';
import type { Document, DocumentGroup, DocumentMetadata } from '../types';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Download,
  Edit,
  Trash2,
  Eye,
  X,
  Upload,
  Save,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export default function Documents() {
  const { canCreate, canEdit, canDelete, canView, isAdmin } = usePermissions();
  const [groups, setGroups] = useState<DocumentGroup[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [documentMetadata, setDocumentMetadata] = useState<DocumentMetadata[]>([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    file_name: '',
    group_id: '',
    status: 'draft' as const,
  });

  const [metadataFields, setMetadataFields] = useState<Array<{ key: string; value: string; data_type: 'text' | 'number' | 'date' | 'boolean' }>>([]);

  useEffect(() => {
    loadGroups();
  }, []);

  useEffect(() => {
    if (selectedGroup || searchQuery || statusFilter !== 'all') {
      loadDocuments();
    }
  }, [selectedGroup, searchQuery, statusFilter, currentPage]);

  const loadGroups = async () => {
    try {
      const allGroups = await api.documentGroups.getAll();
      const accessible = isAdmin ? allGroups : allGroups.filter(g => canView(g.id));
      setGroups(accessible);
      if (accessible.length > 0 && !selectedGroup) {
        setSelectedGroup(accessible[0].id);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDocuments = async () => {
    try {
      const filters: any = {
        page: currentPage,
        limit: 10,
      };

      if (selectedGroup) filters.groupId = selectedGroup;
      if (searchQuery) filters.search = searchQuery;
      if (statusFilter !== 'all') filters.status = statusFilter;

      const { documents: docs, total } = await api.documents.getAll(filters);
      setDocuments(docs);
      setTotalPages(Math.ceil(total / 10));
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const loadDocumentMetadata = async (documentId: string) => {
    try {
      const metadata = await api.documentMetadata.getByDocumentId(documentId);
      setDocumentMetadata(metadata);
      setMetadataFields(metadata.map(m => ({ key: m.key, value: m.value, data_type: m.data_type })));
    } catch (error) {
      console.error('Error loading metadata:', error);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setFormData({
      title: '',
      description: '',
      file_name: '',
      group_id: selectedGroup || '',
      status: 'draft',
    });
    setMetadataFields([]);
    setShowModal(true);
  };

  const openEditModal = async (doc: Document) => {
    setModalMode('edit');
    setSelectedDocument(doc);
    setFormData({
      title: doc.title,
      description: doc.description,
      file_name: doc.file_name || '',
      group_id: doc.group_id,
      status: doc.status,
    });
    await loadDocumentMetadata(doc.id);
    setShowModal(true);
  };

  const openViewModal = async (doc: Document) => {
    setModalMode('view');
    setSelectedDocument(doc);
    await loadDocumentMetadata(doc.id);
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (modalMode === 'create') {
        const newDoc = await api.documents.create({
          ...formData,
          file_url: `/files/${formData.file_name}`,
          file_size: 0,
          file_type: 'application/pdf',
          current_workflow_step: 0,
          created_by: 'user-1',
          updated_by: 'user-1',
        });

        if (metadataFields.length > 0) {
          await api.documentMetadata.bulkUpsert(newDoc.id, metadataFields);
        }
      } else if (modalMode === 'edit' && selectedDocument) {
        await api.documents.update(selectedDocument.id, {
          title: formData.title,
          description: formData.description,
          file_name: formData.file_name,
        });

        if (metadataFields.length > 0) {
          await api.documentMetadata.bulkUpsert(selectedDocument.id, metadataFields);
        }
      }

      setShowModal(false);
      loadDocuments();
    } catch (error) {
      console.error('Error saving document:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('آیا مطمئن هستید که می‌خواهید این سند را حذف کنید؟')) {
      try {
        await api.documents.delete(id);
        loadDocuments();
      } catch (error) {
        console.error('Error deleting document:', error);
      }
    }
  };

  const addMetadataField = () => {
    setMetadataFields([...metadataFields, { key: '', value: '', data_type: 'text' }]);
  };

  const updateMetadataField = (index: number, field: string, value: any) => {
    const updated = [...metadataFields];
    updated[index] = { ...updated[index], [field]: value };
    setMetadataFields(updated);
  };

  const removeMetadataField = (index: number) => {
    setMetadataFields(metadataFields.filter((_, i) => i !== index));
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; text: string; label: string }> = {
      draft: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'پیش‌نویس' },
      pending_review: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'در انتظار بررسی' },
      approved: { bg: 'bg-green-100', text: 'text-green-700', label: 'تایید شده' },
      rejected: { bg: 'bg-red-100', text: 'text-red-700', label: 'رد شده' },
      archived: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'بایگانی' },
    };
    const badge = badges[status] || badges.draft;
    return (
      <span className={`px-2 py-1 rounded-md text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  const level1Groups = groups.filter(g => g.level === 1);
  const getSubGroups = (parentId: string) => groups.filter(g => g.parent_id === parentId);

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
          <h1 className="text-3xl font-bold text-slate-800">مدیریت اسناد</h1>
          <p className="text-slate-600 mt-2">مشاهده و مدیریت تمامی اسناد سازمان</p>
        </div>
        {selectedGroup && (isAdmin || canCreate(selectedGroup)) && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/30"
          >
            <Plus className="w-5 h-5" />
            <span>سند جدید</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="border-b border-slate-200">
          <div className="flex overflow-x-auto">
            {level1Groups.map((group) => {
              const subGroups = getSubGroups(group.id);
              return (
                <div key={group.id} className="relative group">
                  <button
                    onClick={() => setSelectedGroup(group.id)}
                    className={`px-6 py-4 font-medium transition-colors border-b-2 whitespace-nowrap ${
                      selectedGroup === group.id
                        ? 'text-blue-600 border-blue-600'
                        : 'text-slate-600 border-transparent hover:text-slate-800'
                    }`}
                  >
                    {group.name}
                  </button>
                  {subGroups.length > 0 && (
                    <div className="hidden group-hover:block absolute top-full right-0 bg-white border border-slate-200 rounded-lg shadow-xl mt-1 z-10 min-w-48">
                      {subGroups.map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => setSelectedGroup(sub.id)}
                          className={`block w-full text-right px-4 py-3 hover:bg-slate-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                            selectedGroup === sub.id ? 'bg-blue-50 text-blue-600' : 'text-slate-700'
                          }`}
                        >
                          {sub.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در اسناد..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="draft">پیش‌نویس</option>
              <option value="pending_review">در انتظار بررسی</option>
              <option value="approved">تایید شده</option>
              <option value="rejected">رد شده</option>
              <option value="archived">بایگانی</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">شماره سند</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">عنوان</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">وضعیت</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">تاریخ ایجاد</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 text-sm font-mono text-slate-600">{doc.document_number}</td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{doc.title}</p>
                        <p className="text-xs text-slate-500 mt-1">{doc.description}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(doc.status)}</td>
                    <td className="py-3 px-4 text-sm text-slate-600">
                      {new Date(doc.created_at).toLocaleDateString('fa-IR')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openViewModal(doc)}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="مشاهده"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(isAdmin || canEdit(doc.group_id)) && (
                          <button
                            onClick={() => openEditModal(doc)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="ویرایش"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {(isAdmin || canDelete(doc.group_id)) && (
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {documents.length === 0 && (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">هیچ سندی یافت نشد</p>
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

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">
                {modalMode === 'create' ? 'سند جدید' : modalMode === 'edit' ? 'ویرایش سند' : 'مشاهده سند'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {modalMode === 'view' && selectedDocument ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">شماره سند</label>
                    <p className="text-slate-800 font-mono">{selectedDocument.document_number}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">عنوان</label>
                    <p className="text-slate-800">{selectedDocument.title}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">توضیحات</label>
                    <p className="text-slate-600">{selectedDocument.description}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">وضعیت</label>
                    {getStatusBadge(selectedDocument.status)}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">فایل</label>
                    <p className="text-slate-600">{selectedDocument.file_name}</p>
                  </div>
                  {documentMetadata.length > 0 && (
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">اطلاعات اضافی</label>
                      <div className="space-y-2">
                        {documentMetadata.map((meta) => (
                          <div key={meta.id} className="flex justify-between p-3 bg-slate-50 rounded-lg">
                            <span className="text-slate-700 font-medium">{meta.key}</span>
                            <span className="text-slate-600">{meta.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">عنوان</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">توضیحات</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">گروه</label>
                    <select
                      value={formData.group_id}
                      onChange={(e) => setFormData({ ...formData, group_id: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">نام فایل</label>
                    <input
                      type="text"
                      value={formData.file_name}
                      onChange={(e) => setFormData({ ...formData, file_name: e.target.value })}
                      placeholder="example.pdf"
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-semibold text-slate-700">اطلاعات اضافی (متادیتا)</label>
                      <button
                        onClick={addMetadataField}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                      >
                        + افزودن فیلد
                      </button>
                    </div>
                    <div className="space-y-2">
                      {metadataFields.map((field, index) => (
                        <div key={index} className="flex gap-2">
                          <input
                            type="text"
                            placeholder="نام فیلد"
                            value={field.key}
                            onChange={(e) => updateMetadataField(index, 'key', e.target.value)}
                            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            placeholder="مقدار"
                            value={field.value}
                            onChange={(e) => updateMetadataField(index, 'value', e.target.value)}
                            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <select
                            value={field.data_type}
                            onChange={(e) => updateMetadataField(index, 'data_type', e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="text">متن</option>
                            <option value="number">عدد</option>
                            <option value="date">تاریخ</option>
                            <option value="boolean">بولین</option>
                          </select>
                          <button
                            onClick={() => removeMetadataField(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      onClick={() => setShowModal(false)}
                      className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      انصراف
                    </button>
                    <button
                      onClick={handleSave}
                      className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      <span>ذخیره</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
