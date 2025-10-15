import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { usePermissions } from '../hooks/usePermissions';
import type { Document, DocumentGroup, DocumentMetadata, DocumentVersion } from '../types';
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
  Clock,
  User,
  Calendar,
  Tag,
  FolderTree,
  FileUp,
  History,
  CheckCircle,
  XCircle,
  AlertCircle,
  File,
  Image as ImageIcon,
  FileCode,
} from 'lucide-react';

const tagColors = [
  { id: 'blue', name: 'آبی', bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
  { id: 'green', name: 'سبز', bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' },
  { id: 'red', name: 'قرمز', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' },
  { id: 'amber', name: 'نارنجی', bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
  { id: 'purple', name: 'بنفش', bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  { id: 'pink', name: 'صورتی', bg: 'bg-pink-100', text: 'text-pink-700', border: 'border-pink-200' },
];

export default function Documents() {
  const { canCreate, canEdit, canDelete, canView, isAdmin } = usePermissions();
  const [groups, setGroups] = useState<DocumentGroup[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedLevel1Group, setSelectedLevel1Group] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [documentMetadata, setDocumentMetadata] = useState<DocumentMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    file: null as File | null,
    level1_group_id: '',
    level2_group_id: '',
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

      const level1 = accessible.filter(g => g.level === 1);
      if (level1.length > 0 && !selectedLevel1Group) {
        setSelectedLevel1Group(level1[0].id);
        const level2 = accessible.filter(g => g.parent_id === level1[0].id);
        if (level2.length > 0) {
          setSelectedGroup(level2[0].id);
        }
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] });
      simulateUpload();
    }
  };

  const simulateUpload = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 100);
  };

  const openCreateModal = () => {
    setModalMode('create');
    setFormData({
      title: '',
      description: '',
      file: null,
      level1_group_id: selectedLevel1Group || '',
      level2_group_id: selectedGroup || '',
      status: 'draft',
    });
    setMetadataFields([]);
    setSelectedTags([]);
    setUploadProgress(0);
    setShowModal(true);
  };

  const openEditModal = async (doc: Document) => {
    setModalMode('edit');
    setSelectedDocument(doc);
    const group = groups.find(g => g.id === doc.group_id);
    setFormData({
      title: doc.title,
      description: doc.description,
      file: null,
      level1_group_id: group?.parent_id || group?.id || '',
      level2_group_id: doc.group_id,
      status: doc.status,
    });
    await loadDocumentMetadata(doc.id);
    setUploadProgress(0);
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
          title: formData.title,
          description: formData.description,
          file_url: formData.file ? `/files/${formData.file.name}` : null,
          file_name: formData.file?.name || null,
          file_size: formData.file?.size || 0,
          file_type: formData.file?.type || null,
          group_id: formData.level2_group_id,
          status: formData.status,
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
          status: formData.status,
        });

        if (metadataFields.length > 0) {
          await api.documentMetadata.bulkUpsert(selectedDocument.id, metadataFields);
        }

        if (formData.file) {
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

  const handleStatusChange = async (documentId: string, newStatus: string) => {
    try {
      await api.documents.update(documentId, { status: newStatus as any });
      loadDocuments();
    } catch (error) {
      console.error('Error updating status:', error);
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

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]
    );
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; text: string; label: string; icon: any }> = {
      draft: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'پیش‌نویس', icon: Edit },
      pending_review: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'در انتظار بررسی', icon: Clock },
      approved: { bg: 'bg-green-100', text: 'text-green-700', label: 'تایید شده', icon: CheckCircle },
      rejected: { bg: 'bg-red-100', text: 'text-red-700', label: 'رد شده', icon: XCircle },
      archived: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'بایگانی', icon: FileText },
    };
    const badge = badges[status] || badges.draft;
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${badge.bg} ${badge.text}`}>
        <Icon className="w-3.5 h-3.5" />
        {badge.label}
      </span>
    );
  };

  const getFileIcon = (fileType: string | null) => {
    if (!fileType) return File;
    if (fileType.startsWith('image/')) return ImageIcon;
    if (fileType.includes('pdf')) return FileText;
    if (fileType.includes('code') || fileType.includes('text')) return FileCode;
    return File;
  };

  const level1Groups = groups.filter(g => g.level === 1);
  const getSubGroups = (parentId: string) => groups.filter(g => g.parent_id === parentId);
  const level2Groups = selectedLevel1Group ? getSubGroups(selectedLevel1Group) : [];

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
          <p className="text-slate-600 mt-2">مشاهده و مدیریت حرفه‌ای اسناد سازمان</p>
        </div>
        {selectedGroup && (isAdmin || canCreate(selectedGroup)) && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg shadow-blue-600/30"
          >
            <Plus className="w-5 h-5" />
            <span className="font-semibold">سند جدید</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {level1Groups.length > 0 && (
          <div className="border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2 p-4">
              <FolderTree className="w-5 h-5 text-slate-600" />
              <span className="text-sm font-semibold text-slate-700">گروه اصلی:</span>
              <div className="flex gap-2 flex-wrap">
                {level1Groups.map((group) => (
                  <button
                    key={group.id}
                    onClick={() => {
                      setSelectedLevel1Group(group.id);
                      const subs = getSubGroups(group.id);
                      if (subs.length > 0) {
                        setSelectedGroup(subs[0].id);
                      }
                    }}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      selectedLevel1Group === group.id
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {group.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {level2Groups.length > 0 && (
          <div className="border-b border-slate-200">
            <div className="flex overflow-x-auto scrollbar-hide">
              {level2Groups.map((group) => (
                <button
                  key={group.id}
                  onClick={() => setSelectedGroup(group.id)}
                  className={`px-6 py-4 font-medium transition-all border-b-2 whitespace-nowrap ${
                    selectedGroup === group.id
                      ? 'text-blue-600 border-blue-600 bg-blue-50/50'
                      : 'text-slate-600 border-transparent hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {group.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-6 space-y-4">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[300px] relative">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در عنوان، توضیحات و شماره سند..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-12 pl-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="draft">پیش‌نویس</option>
              <option value="pending_review">در انتظار بررسی</option>
              <option value="approved">تایید شده</option>
              <option value="rejected">رد شده</option>
              <option value="archived">بایگانی</option>
            </select>
          </div>

          <div className="space-y-3">
            {documents.map((doc) => {
              const FileIcon = getFileIcon(doc.file_type);
              return (
                <div
                  key={doc.id}
                  className="group p-5 bg-gradient-to-br from-slate-50 to-white border-2 border-slate-200 rounded-2xl hover:border-blue-300 hover:shadow-lg transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-14 h-14 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center border border-blue-200">
                      <FileIcon className="w-7 h-7 text-blue-600" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-slate-800 mb-1 group-hover:text-blue-600 transition-colors">
                            {doc.title}
                          </h3>
                          <p className="text-sm text-slate-600 line-clamp-2">{doc.description}</p>
                        </div>
                        {getStatusBadge(doc.status)}
                      </div>

                      <div className="flex items-center gap-4 text-sm text-slate-500 mt-3">
                        <span className="inline-flex items-center gap-1.5 font-mono font-medium">
                          <FileText className="w-4 h-4" />
                          {doc.document_number}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" />
                          {new Date(doc.created_at).toLocaleDateString('fa-IR')}
                        </span>
                        {doc.file_name && (
                          <span className="inline-flex items-center gap-1.5">
                            <FileUp className="w-4 h-4" />
                            {doc.file_name}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-200">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openViewModal(doc)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors font-medium"
                          >
                            <Eye className="w-4 h-4" />
                            <span>مشاهده</span>
                          </button>
                          {(isAdmin || canEdit(doc.group_id)) && (
                            <button
                              onClick={() => openEditModal(doc)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors font-medium"
                            >
                              <Edit className="w-4 h-4" />
                              <span>ویرایش</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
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
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {documents.length === 0 && (
            <div className="text-center py-16">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-100 rounded-2xl mb-4">
                <FileText className="w-10 h-10 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-800 mb-2">هیچ سندی یافت نشد</h3>
              <p className="text-slate-600">برای ایجاد سند جدید از دکمه بالا استفاده کنید</p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6 pt-6 border-t border-slate-200">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-10 h-10 rounded-lg font-medium transition-all ${
                        currentPage === page
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[95vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex items-center justify-between rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">
                    {modalMode === 'create' ? 'ایجاد سند جدید' : modalMode === 'edit' ? 'ویرایش سند' : 'جزئیات سند'}
                  </h2>
                  <p className="text-blue-100 text-sm">
                    {modalMode === 'create' ? 'اطلاعات سند را وارد کنید' : modalMode === 'edit' ? 'ویرایش اطلاعات سند' : 'مشاهده کامل اطلاعات'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-white/20 rounded-xl transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              {modalMode === 'view' && selectedDocument ? (
                <div className="space-y-6">
                  <div className="p-6 bg-gradient-to-br from-blue-50 to-slate-50 rounded-2xl border border-blue-100">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl flex items-center justify-center text-white shadow-lg">
                        <FileText className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold text-slate-800 mb-2">{selectedDocument.title}</h3>
                        <p className="text-slate-600 mb-3">{selectedDocument.description}</p>
                        {getStatusBadge(selectedDocument.status)}
                      </div>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <p className="text-sm text-slate-600 mb-1">شماره سند</p>
                        <p className="text-lg font-bold font-mono text-slate-800">{selectedDocument.document_number}</p>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <p className="text-sm text-slate-600 mb-1">تاریخ ایجاد</p>
                        <p className="text-lg font-semibold text-slate-800">
                          {new Date(selectedDocument.created_at).toLocaleDateString('fa-IR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {selectedDocument.file_name && (
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                          <p className="text-sm text-slate-600 mb-2">فایل پیوست</p>
                          <div className="flex items-center gap-3">
                            {React.createElement(getFileIcon(selectedDocument.file_type), { className: "w-8 h-8 text-blue-600" })}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-slate-800 truncate">{selectedDocument.file_name}</p>
                              <p className="text-sm text-slate-500">
                                {(selectedDocument.file_size / 1024).toFixed(2)} KB
                              </p>
                            </div>
                            <button className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {documentMetadata.length > 0 && (
                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                      <h4 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Tag className="w-5 h-5" />
                        اطلاعات اضافی (متادیتا)
                      </h4>
                      <div className="grid md:grid-cols-2 gap-4">
                        {documentMetadata.map((meta) => (
                          <div key={meta.id} className="p-4 bg-white rounded-xl border border-slate-200">
                            <p className="text-sm text-slate-600 mb-1">{meta.key}</p>
                            <p className="text-lg font-semibold text-slate-800">{meta.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {modalMode === 'create' && (
                    <div className="p-6 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h3 className="font-bold text-amber-900 mb-1">انتخاب دقیق گروه</h3>
                          <p className="text-sm text-amber-700">
                            ابتدا گروه اصلی (سطح 1) و سپس زیرگروه (سطح 2) را انتخاب کنید. این انتخاب تعیین‌کننده دسته‌بندی سند شماست.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-3">گروه اصلی (سطح 1) *</label>
                      <select
                        value={formData.level1_group_id}
                        onChange={(e) => {
                          setFormData({ ...formData, level1_group_id: e.target.value, level2_group_id: '' });
                        }}
                        className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium"
                        required
                      >
                        <option value="">انتخاب کنید</option>
                        {level1Groups.map((group) => (
                          <option key={group.id} value={group.id}>
                            {group.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-3">زیرگروه (سطح 2) *</label>
                      <select
                        value={formData.level2_group_id}
                        onChange={(e) => setFormData({ ...formData, level2_group_id: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium"
                        disabled={!formData.level1_group_id}
                        required
                      >
                        <option value="">انتخاب کنید</option>
                        {formData.level1_group_id && getSubGroups(formData.level1_group_id).map((group) => (
                          <option key={group.id} value={group.id}>
                            {group.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3">عنوان سند *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="عنوان واضح و مختصر برای سند"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3">توضیحات</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      placeholder="توضیحات کامل درباره سند..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      آپلود فایل {modalMode === 'edit' && '(نسخه جدید)'}
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        onChange={handleFileChange}
                        className="hidden"
                        id="file-upload"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                      />
                      <label
                        htmlFor="file-upload"
                        className="flex flex-col items-center justify-center w-full p-8 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <FileUp className="w-12 h-12 text-slate-400 mb-3" />
                        <p className="text-sm font-semibold text-slate-700 mb-1">
                          {formData.file ? formData.file.name : 'فایل خود را انتخاب کنید'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formData.file
                            ? `${(formData.file.size / 1024).toFixed(2)} KB`
                            : 'PDF, Word, Excel, تصاویر - حداکثر 10MB'
                          }
                        </p>
                      </label>
                      {uploadProgress > 0 && uploadProgress < 100 && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-slate-600">در حال آپلود...</span>
                            <span className="text-blue-600 font-semibold">{uploadProgress}%</span>
                          </div>
                          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-600 to-blue-700 transition-all duration-300"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      برچسب‌ها
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {tagColors.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(tag.id)}
                          className={`px-4 py-2 rounded-lg font-medium transition-all border-2 ${
                            selectedTags.includes(tag.id)
                              ? `${tag.bg} ${tag.text} ${tag.border}`
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {tag.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3">وضعیت سند</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    >
                      <option value="draft">پیش‌نویس</option>
                      <option value="pending_review">ارسال برای بررسی</option>
                      <option value="approved">تایید شده</option>
                      <option value="rejected">رد شده</option>
                      <option value="archived">بایگانی</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-bold text-slate-700">متادیتای سفارشی</label>
                      <button
                        type="button"
                        onClick={addMetadataField}
                        className="text-sm text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        افزودن فیلد
                      </button>
                    </div>
                    <div className="space-y-3">
                      {metadataFields.map((field, index) => (
                        <div key={index} className="flex gap-2 p-4 bg-slate-50 rounded-xl border border-slate-200">
                          <input
                            type="text"
                            placeholder="نام فیلد"
                            value={field.key}
                            onChange={(e) => updateMetadataField(index, 'key', e.target.value)}
                            className="flex-1 px-3 py-2 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            placeholder="مقدار"
                            value={field.value}
                            onChange={(e) => updateMetadataField(index, 'value', e.target.value)}
                            className="flex-1 px-3 py-2 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <select
                            value={field.data_type}
                            onChange={(e) => updateMetadataField(index, 'data_type', e.target.value)}
                            className="px-3 py-2 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="text">متن</option>
                            <option value="number">عدد</option>
                            <option value="date">تاریخ</option>
                            <option value="boolean">بولین</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeMetadataField(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                      {metadataFields.length === 0 && (
                        <p className="text-center text-sm text-slate-500 py-4">
                          هنوز فیلد اضافی اضافه نکرده‌اید
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-6 border-t-2 border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-8 py-3 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-semibold"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg shadow-blue-600/30 font-semibold"
                    >
                      <Save className="w-5 h-5" />
                      <span>ذخیره سند</span>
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
