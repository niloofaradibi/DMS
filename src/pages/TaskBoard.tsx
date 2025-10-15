import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import type { Document, DocumentWorkflowHistory, WorkflowStep, Workflow } from '../types';
import {
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  MessageSquare,
  Eye,
  X,
} from 'lucide-react';

export default function TaskBoard() {
  const { user } = useAuth();
  const [pendingDocuments, setPendingDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [workflowHistory, setWorkflowHistory] = useState<DocumentWorkflowHistory[]>([]);
  const [currentStep, setCurrentStep] = useState<WorkflowStep | null>(null);
  const [comments, setComments] = useState('');

  useEffect(() => {
    if (user) {
      loadPendingDocuments();
    }
  }, [user]);

  const loadPendingDocuments = async () => {
    if (!user) return;
    try {
      const docs = await api.documents.getPendingForUser(user.id);
      setPendingDocuments(docs);
    } catch (error) {
      console.error('Error loading pending documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDocumentModal = async (doc: Document) => {
    try {
      setSelectedDocument(doc);
      const history = await api.documentWorkflowHistory.getByDocumentId(doc.id);
      setWorkflowHistory(history);

      const group = await api.documentGroups.getById(doc.group_id);
      if (group?.workflow_id) {
        const steps = await api.workflowSteps.getByWorkflowId(group.workflow_id);
        const nextStep = steps.find(s => s.step_order === doc.current_workflow_step + 1);
        setCurrentStep(nextStep || null);
      }

      setComments('');
      setShowModal(true);
    } catch (error) {
      console.error('Error loading document details:', error);
    }
  };

  const handleApprove = async () => {
    if (!selectedDocument || !currentStep) return;

    try {
      await api.documents.updateStatus(
        selectedDocument.id,
        'approved',
        currentStep.id,
        comments
      );
      setShowModal(false);
      loadPendingDocuments();
    } catch (error) {
      console.error('Error approving document:', error);
    }
  };

  const handleReject = async () => {
    if (!selectedDocument || !currentStep) return;

    try {
      await api.documents.updateStatus(
        selectedDocument.id,
        'rejected',
        currentStep.id,
        comments
      );
      setShowModal(false);
      loadPendingDocuments();
    } catch (error) {
      console.error('Error rejecting document:', error);
    }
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
        <h1 className="text-3xl font-bold text-slate-800">کارتابل</h1>
        <p className="text-slate-600 mt-2">اسناد در انتظار بررسی شما</p>
      </div>

      <div className="grid gap-4">
        {pendingDocuments.map((doc) => (
          <div
            key={doc.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-amber-100 rounded-lg">
                    <Clock className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{doc.title}</h3>
                    <p className="text-sm text-slate-500 font-mono">{doc.document_number}</p>
                  </div>
                </div>
                <p className="text-slate-600 mt-2">{doc.description}</p>
                <div className="flex items-center gap-4 mt-4 text-sm text-slate-500">
                  <span>تاریخ ایجاد: {new Date(doc.created_at).toLocaleDateString('fa-IR')}</span>
                  <span>•</span>
                  <span>فایل: {doc.file_name}</span>
                </div>
              </div>
              <button
                onClick={() => openDocumentModal(doc)}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>بررسی</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {pendingDocuments.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-2xl mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">همه کارها انجام شد!</h3>
          <p className="text-slate-600">هیچ سند در انتظار بررسی وجود ندارد</p>
        </div>
      )}

      {showModal && selectedDocument && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">بررسی سند</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-slate-50 rounded-xl p-4">
                <h3 className="text-lg font-bold text-slate-800 mb-3">{selectedDocument.title}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">شماره سند:</span>
                    <span className="text-slate-800 font-mono">{selectedDocument.document_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">تاریخ ایجاد:</span>
                    <span className="text-slate-800">{new Date(selectedDocument.created_at).toLocaleDateString('fa-IR')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">فایل:</span>
                    <span className="text-slate-800">{selectedDocument.file_name}</span>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-sm text-slate-600 mb-1">توضیحات:</p>
                  <p className="text-slate-800">{selectedDocument.description}</p>
                </div>
              </div>

              {workflowHistory.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-slate-800 mb-3">تاریخچه بررسی</h4>
                  <div className="space-y-3">
                    {workflowHistory.map((history) => (
                      <div key={history.id} className="flex gap-3 p-4 bg-slate-50 rounded-lg">
                        <div className={`p-2 rounded-lg flex-shrink-0 ${
                          history.status === 'approved' ? 'bg-green-100' :
                          history.status === 'rejected' ? 'bg-red-100' :
                          'bg-amber-100'
                        }`}>
                          {history.status === 'approved' ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : history.status === 'rejected' ? (
                            <XCircle className="w-5 h-5 text-red-600" />
                          ) : (
                            <Clock className="w-5 h-5 text-amber-600" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-slate-800">
                              {history.status === 'approved' ? 'تایید شد' :
                               history.status === 'rejected' ? 'رد شد' : 'در انتظار'}
                            </span>
                            {history.reviewed_at && (
                              <span className="text-xs text-slate-500">
                                {new Date(history.reviewed_at).toLocaleDateString('fa-IR')}
                              </span>
                            )}
                          </div>
                          {history.comments && (
                            <p className="text-sm text-slate-600 mt-2">{history.comments}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">نظر شما</label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={4}
                  placeholder="نظر خود را در مورد این سند بنویسید..."
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleApprove}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors"
                >
                  <CheckCircle className="w-5 h-5" />
                  <span>تایید</span>
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
                >
                  <XCircle className="w-5 h-5" />
                  <span>رد</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
