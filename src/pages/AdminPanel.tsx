import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { DocumentGroup, Workflow, WorkflowStep, Permission, User } from '../types';
import {
  FolderTree,
  GitBranch,
  Shield,
  Users,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
} from 'lucide-react';

type Tab = 'groups' | 'workflows' | 'permissions' | 'users';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<Tab>('groups');
  const [groups, setGroups] = useState<DocumentGroup[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    parent_id: null as string | null,
    level: 1 as 1 | 2,
    numbering_template: 'DOC-{YEAR}-{SEQ}',
    workflow_id: null as string | null,
  });

  const [workflowForm, setWorkflowForm] = useState({
    id: '',
    name: '',
    description: '',
    is_active: true,
  });

  const [workflowStepsForm, setWorkflowStepsForm] = useState<Array<{
    step_order: number;
    step_name: string;
    assigned_to: string;
    required: boolean;
  }>>([]);

  const [permissionForm, setPermissionForm] = useState({
    user_id: '',
    group_id: '',
    can_view: true,
    can_create: false,
    can_edit: false,
    can_delete: false,
    can_approve: false,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [groupsData, workflowsData, permsData, usersData] = await Promise.all([
        api.documentGroups.getAll(),
        api.workflows.getAll(),
        api.permissions.getAll(),
        api.users.getAll(),
      ]);
      setGroups(groupsData);
      setWorkflows(workflowsData);
      setPermissions(permsData);
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWorkflowSteps = async (workflowId: string) => {
    try {
      const steps = await api.workflowSteps.getByWorkflowId(workflowId);
      setWorkflowSteps(steps);
    } catch (error) {
      console.error('Error loading workflow steps:', error);
    }
  };

  const handleSaveGroup = async () => {
    try {
      await api.documentGroups.create({
        ...groupForm,
        created_by: 'user-1',
      });
      setShowGroupModal(false);
      loadData();
      resetGroupForm();
    } catch (error) {
      console.error('Error saving group:', error);
    }
  };

  const handleDeleteGroup = async (id: string) => {
    if (confirm('آیا مطمئن هستید؟ تمامی زیرگروه‌ها و اسناد این گروه نیز حذف خواهند شد.')) {
      try {
        await api.documentGroups.delete(id);
        loadData();
      } catch (error) {
        console.error('Error deleting group:', error);
      }
    }
  };

  const handleSaveWorkflow = async () => {
    try {
      const workflow = await api.workflows.create({
        name: workflowForm.name,
        description: workflowForm.description,
        is_active: workflowForm.is_active,
        created_by: 'user-1',
      });

      for (const step of workflowStepsForm) {
        await api.workflowSteps.create({
          workflow_id: workflow.id,
          ...step,
        });
      }

      setShowWorkflowModal(false);
      loadData();
      resetWorkflowForm();
    } catch (error) {
      console.error('Error saving workflow:', error);
    }
  };

  const handleDeleteWorkflow = async (id: string) => {
    if (confirm('آیا مطمئن هستید که می‌خواهید این فرآیند را حذف کنید؟')) {
      try {
        await api.workflows.delete(id);
        loadData();
      } catch (error) {
        console.error('Error deleting workflow:', error);
      }
    }
  };

  const handleSavePermission = async () => {
    try {
      await api.permissions.create({
        ...permissionForm,
        created_by: 'user-1',
      });
      setShowPermissionModal(false);
      loadData();
      resetPermissionForm();
    } catch (error) {
      console.error('Error saving permission:', error);
    }
  };

  const handleDeletePermission = async (id: string) => {
    if (confirm('آیا مطمئن هستید که می‌خواهید این دسترسی را حذف کنید؟')) {
      try {
        await api.permissions.delete(id);
        loadData();
      } catch (error) {
        console.error('Error deleting permission:', error);
      }
    }
  };

  const resetGroupForm = () => {
    setGroupForm({
      name: '',
      description: '',
      parent_id: null,
      level: 1,
      numbering_template: 'DOC-{YEAR}-{SEQ}',
      workflow_id: null,
    });
  };

  const resetWorkflowForm = () => {
    setWorkflowForm({
      id: '',
      name: '',
      description: '',
      is_active: true,
    });
    setWorkflowStepsForm([]);
  };

  const resetPermissionForm = () => {
    setPermissionForm({
      user_id: '',
      group_id: '',
      can_view: true,
      can_create: false,
      can_edit: false,
      can_delete: false,
      can_approve: false,
    });
  };

  const addWorkflowStep = () => {
    setWorkflowStepsForm([
      ...workflowStepsForm,
      {
        step_order: workflowStepsForm.length + 1,
        step_name: '',
        assigned_to: '',
        required: true,
      },
    ]);
  };

  const updateWorkflowStep = (index: number, field: string, value: any) => {
    const updated = [...workflowStepsForm];
    updated[index] = { ...updated[index], [field]: value };
    setWorkflowStepsForm(updated);
  };

  const removeWorkflowStep = (index: number) => {
    setWorkflowStepsForm(workflowStepsForm.filter((_, i) => i !== index));
  };

  const getUserName = (userId: string) => {
    return users.find(u => u.id === userId)?.full_name || 'نامشخص';
  };

  const getGroupName = (groupId: string) => {
    return groups.find(g => g.id === groupId)?.name || 'نامشخص';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const tabs = [
    { id: 'groups', name: 'گروه‌های اسناد', icon: FolderTree },
    { id: 'workflows', name: 'فرآیندها', icon: GitBranch },
    { id: 'permissions', name: 'دسترسی‌ها', icon: Shield },
    { id: 'users', name: 'کاربران', icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">پنل مدیریت</h1>
        <p className="text-slate-600 mt-2">تنظیمات و پیکربندی سیستم</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="border-b border-slate-200">
          <div className="flex">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as Tab)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? 'text-blue-600 border-blue-600'
                      : 'text-slate-600 border-transparent hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'groups' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">گروه‌های اسناد</h2>
                <button
                  onClick={() => setShowGroupModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>گروه جدید</span>
                </button>
              </div>

              <div className="space-y-2">
                {groups.filter(g => g.level === 1).map((group) => {
                  const subGroups = groups.filter(g => g.parent_id === group.id);
                  return (
                    <div key={group.id} className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="flex items-center justify-between p-4 bg-slate-50">
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-800">{group.name}</h3>
                          <p className="text-sm text-slate-600 mt-1">{group.description}</p>
                          <p className="text-xs text-slate-500 mt-2 font-mono">الگو: {group.numbering_template}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleDeleteGroup(group.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {subGroups.length > 0 && (
                        <div className="p-4 space-y-2">
                          {subGroups.map((sub) => (
                            <div key={sub.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-100">
                              <div>
                                <h4 className="font-medium text-slate-800">{sub.name}</h4>
                                <p className="text-xs text-slate-500 mt-1">{sub.description}</p>
                              </div>
                              <button
                                onClick={() => handleDeleteGroup(sub.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'workflows' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">فرآیندهای تایید</h2>
                <button
                  onClick={() => setShowWorkflowModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>فرآیند جدید</span>
                </button>
              </div>

              <div className="space-y-3">
                {workflows.map((workflow) => (
                  <div key={workflow.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-bold text-slate-800">{workflow.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{workflow.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => loadWorkflowSteps(workflow.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="مشاهده مراحل"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteWorkflow(workflow.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {workflowSteps.filter(ws => ws.workflow_id === workflow.id).length > 0 && (
                      <div className="space-y-2 mt-3 pt-3 border-t border-slate-200">
                        {workflowSteps.filter(ws => ws.workflow_id === workflow.id).map((step) => (
                          <div key={step.id} className="flex items-center gap-3 text-sm">
                            <span className="flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full font-medium">
                              {step.step_order}
                            </span>
                            <span className="text-slate-800">{step.step_name}</span>
                            <span className="text-slate-500">—</span>
                            <span className="text-slate-600">{getUserName(step.assigned_to)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'permissions' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">دسترسی‌های کاربران</h2>
                <button
                  onClick={() => setShowPermissionModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>دسترسی جدید</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">کاربر</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">گروه</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">مشاهده</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">ایجاد</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">ویرایش</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">حذف</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">تایید</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissions.map((perm) => (
                      <tr key={perm.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 text-sm text-slate-800">{getUserName(perm.user_id)}</td>
                        <td className="py-3 px-4 text-sm text-slate-800">{getGroupName(perm.group_id)}</td>
                        <td className="py-3 px-4 text-center">
                          {perm.can_view && <span className="text-green-600">✓</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {perm.can_create && <span className="text-green-600">✓</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {perm.can_edit && <span className="text-green-600">✓</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {perm.can_delete && <span className="text-green-600">✓</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {perm.can_approve && <span className="text-green-600">✓</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleDeletePermission(perm.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-800">کاربران سیستم</h2>
              <div className="grid gap-4">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                    <div>
                      <h3 className="font-bold text-slate-800">{user.full_name}</h3>
                      <p className="text-sm text-slate-600 mt-1">{user.email}</p>
                      <div className="flex gap-2 mt-2">
                        <span className={`px-2 py-1 text-xs rounded-md ${
                          user.role === 'admin' ? 'bg-red-100 text-red-700' :
                          user.role === 'manager' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {user.role === 'admin' ? 'ادمین' : user.role === 'manager' ? 'مدیر' : 'کاربر'}
                        </span>
                        <span className="px-2 py-1 text-xs bg-slate-100 text-slate-700 rounded-md">
                          {user.department}
                        </span>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-lg text-sm ${
                      user.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {user.is_active ? 'فعال' : 'غیرفعال'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {showGroupModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">گروه جدید</h2>
              <button onClick={() => setShowGroupModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">نام گروه</label>
                <input
                  type="text"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">توضیحات</label>
                <textarea
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">سطح</label>
                <select
                  value={groupForm.level}
                  onChange={(e) => setGroupForm({ ...groupForm, level: Number(e.target.value) as 1 | 2 })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={1}>سطح 1</option>
                  <option value={2}>سطح 2</option>
                </select>
              </div>
              {groupForm.level === 2 && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">گروه والد</label>
                  <select
                    value={groupForm.parent_id || ''}
                    onChange={(e) => setGroupForm({ ...groupForm, parent_id: e.target.value || null })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">انتخاب کنید</option>
                    {groups.filter(g => g.level === 1).map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">الگوی شماره‌گذاری</label>
                <input
                  type="text"
                  value={groupForm.numbering_template}
                  onChange={(e) => setGroupForm({ ...groupForm, numbering_template: e.target.value })}
                  placeholder="DOC-{YEAR}-{SEQ}"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">فرآیند</label>
                <select
                  value={groupForm.workflow_id || ''}
                  onChange={(e) => setGroupForm({ ...groupForm, workflow_id: e.target.value || null })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">بدون فرآیند</option>
                  {workflows.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowGroupModal(false)}
                  className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSaveGroup}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showWorkflowModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">فرآیند جدید</h2>
              <button onClick={() => setShowWorkflowModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">نام فرآیند</label>
                <input
                  type="text"
                  value={workflowForm.name}
                  onChange={(e) => setWorkflowForm({ ...workflowForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">توضیحات</label>
                <textarea
                  value={workflowForm.description}
                  onChange={(e) => setWorkflowForm({ ...workflowForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-slate-700">مراحل فرآیند</label>
                  <button
                    onClick={addWorkflowStep}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    + افزودن مرحله
                  </button>
                </div>
                <div className="space-y-3">
                  {workflowStepsForm.map((step, index) => (
                    <div key={index} className="flex gap-2 p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-lg font-bold flex-shrink-0">
                        {step.step_order}
                      </div>
                      <input
                        type="text"
                        placeholder="نام مرحله"
                        value={step.step_name}
                        onChange={(e) => updateWorkflowStep(index, 'step_name', e.target.value)}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <select
                        value={step.assigned_to}
                        onChange={(e) => updateWorkflowStep(index, 'assigned_to', e.target.value)}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">انتخاب مسئول</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>{u.full_name}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeWorkflowStep(index)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowWorkflowModal(false)}
                  className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSaveWorkflow}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPermissionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">دسترسی جدید</h2>
              <button onClick={() => setShowPermissionModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">کاربر</label>
                <select
                  value={permissionForm.user_id}
                  onChange={(e) => setPermissionForm({ ...permissionForm, user_id: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">انتخاب کنید</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.full_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">گروه</label>
                <select
                  value={permissionForm.group_id}
                  onChange={(e) => setPermissionForm({ ...permissionForm, group_id: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">انتخاب کنید</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={permissionForm.can_view}
                    onChange={(e) => setPermissionForm({ ...permissionForm, can_view: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <span className="text-slate-800 font-medium">مشاهده</span>
                </label>
                <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={permissionForm.can_create}
                    onChange={(e) => setPermissionForm({ ...permissionForm, can_create: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <span className="text-slate-800 font-medium">ایجاد</span>
                </label>
                <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={permissionForm.can_edit}
                    onChange={(e) => setPermissionForm({ ...permissionForm, can_edit: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <span className="text-slate-800 font-medium">ویرایش</span>
                </label>
                <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={permissionForm.can_delete}
                    onChange={(e) => setPermissionForm({ ...permissionForm, can_delete: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <span className="text-slate-800 font-medium">حذف</span>
                </label>
                <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={permissionForm.can_approve}
                    onChange={(e) => setPermissionForm({ ...permissionForm, can_approve: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <span className="text-slate-800 font-medium">تایید</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowPermissionModal(false)}
                  className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSavePermission}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
