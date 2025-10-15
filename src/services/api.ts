import type {
  User,
  DocumentGroup,
  Document,
  DocumentMetadata,
  Workflow,
  WorkflowStep,
  DocumentWorkflowHistory,
  Permission,
  AuditLog,
  DocumentStatus,
  WorkflowStepStatus,
} from '../types';
import {
  users as mockUsers,
  documentGroups as mockDocumentGroups,
  documents as mockDocuments,
  documentMetadata as mockDocumentMetadata,
  workflows as mockWorkflows,
  workflowSteps as mockWorkflowSteps,
  documentWorkflowHistory as mockDocumentWorkflowHistory,
  permissions as mockPermissions,
  auditLogs as mockAuditLogs,
  CURRENT_USER_ID,
} from '../data/mockData';

let users = [...mockUsers];
let documentGroups = [...mockDocumentGroups];
let documents = [...mockDocuments];
let documentMetadata = [...mockDocumentMetadata];
let workflows = [...mockWorkflows];
let workflowSteps = [...mockWorkflowSteps];
let documentWorkflowHistory = [...mockDocumentWorkflowHistory];
let permissions = [...mockPermissions];
let auditLogs = [...mockAuditLogs];

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function logAudit(action: string, entityType: string, entityId: string, details: any = {}) {
  const log: AuditLog = {
    id: `audit-${Date.now()}`,
    user_id: CURRENT_USER_ID,
    action: action as any,
    entity_type: entityType as any,
    entity_id: entityId,
    details,
    ip_address: '192.168.1.100',
    created_at: new Date().toISOString(),
  };
  auditLogs.unshift(log);
}

export const api = {
  users: {
    getAll: async (): Promise<User[]> => {
      await delay(200);
      return users;
    },
    getById: async (id: string): Promise<User | undefined> => {
      await delay(100);
      return users.find(u => u.id === id);
    },
    create: async (data: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User> => {
      await delay(300);
      const user: User = {
        ...data,
        id: `user-${Date.now()}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      users.push(user);
      logAudit('create', 'user', user.id, { email: user.email });
      return user;
    },
    update: async (id: string, data: Partial<User>): Promise<User> => {
      await delay(300);
      const index = users.findIndex(u => u.id === id);
      if (index === -1) throw new Error('User not found');
      users[index] = { ...users[index], ...data, updated_at: new Date().toISOString() };
      logAudit('update', 'user', id, data);
      return users[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(200);
      users = users.filter(u => u.id !== id);
      logAudit('delete', 'user', id);
    },
  },

  documentGroups: {
    getAll: async (): Promise<DocumentGroup[]> => {
      await delay(200);
      return documentGroups;
    },
    getById: async (id: string): Promise<DocumentGroup | undefined> => {
      await delay(100);
      return documentGroups.find(g => g.id === id);
    },
    getByParentId: async (parentId: string | null): Promise<DocumentGroup[]> => {
      await delay(150);
      return documentGroups.filter(g => g.parent_id === parentId);
    },
    create: async (data: Omit<DocumentGroup, 'id' | 'created_at' | 'updated_at'>): Promise<DocumentGroup> => {
      await delay(300);
      const group: DocumentGroup = {
        ...data,
        id: `group-${Date.now()}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      documentGroups.push(group);
      logAudit('create', 'group', group.id, { name: group.name });
      return group;
    },
    update: async (id: string, data: Partial<DocumentGroup>): Promise<DocumentGroup> => {
      await delay(300);
      const index = documentGroups.findIndex(g => g.id === id);
      if (index === -1) throw new Error('Group not found');
      documentGroups[index] = { ...documentGroups[index], ...data, updated_at: new Date().toISOString() };
      logAudit('update', 'group', id, data);
      return documentGroups[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(200);
      documentGroups = documentGroups.filter(g => g.id !== id);
      logAudit('delete', 'group', id);
    },
  },

  documents: {
    getAll: async (filters?: {
      groupId?: string;
      status?: DocumentStatus;
      search?: string;
      page?: number;
      limit?: number;
    }): Promise<{ documents: Document[]; total: number }> => {
      await delay(200);
      let filtered = [...documents];

      if (filters?.groupId) {
        filtered = filtered.filter(d => d.group_id === filters.groupId);
      }

      if (filters?.status) {
        filtered = filtered.filter(d => d.status === filters.status);
      }

      if (filters?.search) {
        const search = filters.search.toLowerCase();
        filtered = filtered.filter(
          d =>
            d.title.toLowerCase().includes(search) ||
            d.document_number.toLowerCase().includes(search) ||
            d.description.toLowerCase().includes(search)
        );
      }

      const total = filtered.length;
      const page = filters?.page || 1;
      const limit = filters?.limit || 10;
      const start = (page - 1) * limit;
      const end = start + limit;

      return {
        documents: filtered.slice(start, end),
        total,
      };
    },
    getById: async (id: string): Promise<Document | undefined> => {
      await delay(100);
      logAudit('view', 'document', id);
      return documents.find(d => d.id === id);
    },
    getByStatus: async (status: DocumentStatus): Promise<Document[]> => {
      await delay(150);
      return documents.filter(d => d.status === status);
    },
    getPendingForUser: async (userId: string): Promise<Document[]> => {
      await delay(200);
      const userWorkflowSteps = workflowSteps.filter(ws => ws.assigned_to === userId);
      const pendingDocs = documents.filter(d => {
        if (d.status !== 'pending_review') return false;
        const group = documentGroups.find(g => g.id === d.group_id);
        if (!group?.workflow_id) return false;
        const relevantSteps = userWorkflowSteps.filter(ws => ws.workflow_id === group.workflow_id);
        return relevantSteps.some(ws => ws.step_order === d.current_workflow_step + 1);
      });
      return pendingDocs;
    },
    create: async (data: Omit<Document, 'id' | 'document_number' | 'created_at' | 'updated_at'>): Promise<Document> => {
      await delay(300);
      const group = documentGroups.find(g => g.id === data.group_id);
      const year = new Date().getFullYear();
      const seq = documents.filter(d => d.group_id === data.group_id).length + 1;
      const docNumber = group?.numbering_template
        .replace('{YEAR}', year.toString())
        .replace('{GROUP}', group.name.substring(0, 3).toUpperCase())
        .replace('{SEQ}', seq.toString().padStart(3, '0')) || `DOC-${year}-${seq}`;

      const document: Document = {
        ...data,
        id: `doc-${Date.now()}`,
        document_number: docNumber,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      documents.unshift(document);
      logAudit('create', 'document', document.id, { title: document.title });
      return document;
    },
    update: async (id: string, data: Partial<Document>): Promise<Document> => {
      await delay(300);
      const index = documents.findIndex(d => d.id === id);
      if (index === -1) throw new Error('Document not found');
      documents[index] = {
        ...documents[index],
        ...data,
        updated_by: CURRENT_USER_ID,
        updated_at: new Date().toISOString(),
      };
      logAudit('update', 'document', id, data);
      return documents[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(200);
      documents = documents.filter(d => d.id !== id);
      logAudit('delete', 'document', id);
    },
    updateStatus: async (
      id: string,
      status: DocumentStatus,
      workflowStepId?: string,
      comments?: string
    ): Promise<Document> => {
      await delay(300);
      const index = documents.findIndex(d => d.id === id);
      if (index === -1) throw new Error('Document not found');

      documents[index] = {
        ...documents[index],
        status,
        current_workflow_step: status === 'approved' ? documents[index].current_workflow_step + 1 : documents[index].current_workflow_step,
        updated_by: CURRENT_USER_ID,
        updated_at: new Date().toISOString(),
      };

      if (workflowStepId) {
        const history: DocumentWorkflowHistory = {
          id: `hist-${Date.now()}`,
          document_id: id,
          workflow_step_id: workflowStepId,
          status: status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending',
          comments: comments || '',
          reviewed_by: CURRENT_USER_ID,
          reviewed_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };
        documentWorkflowHistory.unshift(history);
      }

      logAudit(status === 'approved' ? 'approve' : 'reject', 'document', id, { status, comments });
      return documents[index];
    },
  },

  documentMetadata: {
    getByDocumentId: async (documentId: string): Promise<DocumentMetadata[]> => {
      await delay(100);
      return documentMetadata.filter(m => m.document_id === documentId);
    },
    create: async (data: Omit<DocumentMetadata, 'id' | 'created_at'>): Promise<DocumentMetadata> => {
      await delay(200);
      const metadata: DocumentMetadata = {
        ...data,
        id: `meta-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      documentMetadata.push(metadata);
      return metadata;
    },
    update: async (id: string, data: Partial<DocumentMetadata>): Promise<DocumentMetadata> => {
      await delay(200);
      const index = documentMetadata.findIndex(m => m.id === id);
      if (index === -1) throw new Error('Metadata not found');
      documentMetadata[index] = { ...documentMetadata[index], ...data };
      return documentMetadata[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(150);
      documentMetadata = documentMetadata.filter(m => m.id !== id);
    },
    bulkUpsert: async (documentId: string, metadata: Array<Omit<DocumentMetadata, 'id' | 'document_id' | 'created_at'>>): Promise<void> => {
      await delay(300);
      documentMetadata = documentMetadata.filter(m => m.document_id !== documentId);
      metadata.forEach(m => {
        documentMetadata.push({
          ...m,
          id: `meta-${Date.now()}-${Math.random()}`,
          document_id: documentId,
          created_at: new Date().toISOString(),
        });
      });
    },
  },

  workflows: {
    getAll: async (): Promise<Workflow[]> => {
      await delay(150);
      return workflows;
    },
    getById: async (id: string): Promise<Workflow | undefined> => {
      await delay(100);
      return workflows.find(w => w.id === id);
    },
    create: async (data: Omit<Workflow, 'id' | 'created_at' | 'updated_at'>): Promise<Workflow> => {
      await delay(300);
      const workflow: Workflow = {
        ...data,
        id: `workflow-${Date.now()}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      workflows.push(workflow);
      logAudit('create', 'workflow', workflow.id, { name: workflow.name });
      return workflow;
    },
    update: async (id: string, data: Partial<Workflow>): Promise<Workflow> => {
      await delay(300);
      const index = workflows.findIndex(w => w.id === id);
      if (index === -1) throw new Error('Workflow not found');
      workflows[index] = { ...workflows[index], ...data, updated_at: new Date().toISOString() };
      logAudit('update', 'workflow', id, data);
      return workflows[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(200);
      workflows = workflows.filter(w => w.id !== id);
      logAudit('delete', 'workflow', id);
    },
  },

  workflowSteps: {
    getByWorkflowId: async (workflowId: string): Promise<WorkflowStep[]> => {
      await delay(150);
      return workflowSteps.filter(ws => ws.workflow_id === workflowId).sort((a, b) => a.step_order - b.step_order);
    },
    create: async (data: Omit<WorkflowStep, 'id' | 'created_at'>): Promise<WorkflowStep> => {
      await delay(250);
      const step: WorkflowStep = {
        ...data,
        id: `step-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      workflowSteps.push(step);
      return step;
    },
    update: async (id: string, data: Partial<WorkflowStep>): Promise<WorkflowStep> => {
      await delay(250);
      const index = workflowSteps.findIndex(ws => ws.id === id);
      if (index === -1) throw new Error('Workflow step not found');
      workflowSteps[index] = { ...workflowSteps[index], ...data };
      return workflowSteps[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(200);
      workflowSteps = workflowSteps.filter(ws => ws.id !== id);
    },
  },

  documentWorkflowHistory: {
    getByDocumentId: async (documentId: string): Promise<DocumentWorkflowHistory[]> => {
      await delay(150);
      return documentWorkflowHistory.filter(h => h.document_id === documentId).sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    },
  },

  permissions: {
    getAll: async (): Promise<Permission[]> => {
      await delay(150);
      return permissions;
    },
    getByUserId: async (userId: string): Promise<Permission[]> => {
      await delay(100);
      return permissions.filter(p => p.user_id === userId);
    },
    getByGroupId: async (groupId: string): Promise<Permission[]> => {
      await delay(100);
      return permissions.filter(p => p.group_id === groupId);
    },
    getUserPermission: async (userId: string, groupId: string): Promise<Permission | undefined> => {
      await delay(100);
      return permissions.find(p => p.user_id === userId && p.group_id === groupId);
    },
    create: async (data: Omit<Permission, 'id' | 'created_at'>): Promise<Permission> => {
      await delay(250);
      const existing = permissions.findIndex(p => p.user_id === data.user_id && p.group_id === data.group_id);
      if (existing !== -1) {
        permissions[existing] = { ...permissions[existing], ...data };
        logAudit('update', 'permission', permissions[existing].id, data);
        return permissions[existing];
      }
      const permission: Permission = {
        ...data,
        id: `perm-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      permissions.push(permission);
      logAudit('create', 'permission', permission.id, data);
      return permission;
    },
    update: async (id: string, data: Partial<Permission>): Promise<Permission> => {
      await delay(250);
      const index = permissions.findIndex(p => p.id === id);
      if (index === -1) throw new Error('Permission not found');
      permissions[index] = { ...permissions[index], ...data };
      logAudit('update', 'permission', id, data);
      return permissions[index];
    },
    delete: async (id: string): Promise<void> => {
      await delay(200);
      permissions = permissions.filter(p => p.id !== id);
      logAudit('delete', 'permission', id);
    },
  },

  auditLogs: {
    getAll: async (filters?: {
      userId?: string;
      entityType?: string;
      page?: number;
      limit?: number;
    }): Promise<{ logs: AuditLog[]; total: number }> => {
      await delay(200);
      let filtered = [...auditLogs];

      if (filters?.userId) {
        filtered = filtered.filter(l => l.user_id === filters.userId);
      }

      if (filters?.entityType) {
        filtered = filtered.filter(l => l.entity_type === filters.entityType);
      }

      filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      const total = filtered.length;
      const page = filters?.page || 1;
      const limit = filters?.limit || 20;
      const start = (page - 1) * limit;
      const end = start + limit;

      return {
        logs: filtered.slice(start, end),
        total,
      };
    },
  },

  statistics: {
    getDashboardStats: async (): Promise<{
      totalDocuments: number;
      pendingDocuments: number;
      approvedDocuments: number;
      rejectedDocuments: number;
      documentsByGroup: { groupId: string; groupName: string; count: number }[];
      recentActivity: AuditLog[];
    }> => {
      await delay(250);
      const documentsByGroup = documentGroups
        .filter(g => g.level === 1)
        .map(g => ({
          groupId: g.id,
          groupName: g.name,
          count: documents.filter(d => {
            const docGroup = documentGroups.find(dg => dg.id === d.group_id);
            return docGroup?.id === g.id || docGroup?.parent_id === g.id;
          }).length,
        }));

      return {
        totalDocuments: documents.length,
        pendingDocuments: documents.filter(d => d.status === 'pending_review').length,
        approvedDocuments: documents.filter(d => d.status === 'approved').length,
        rejectedDocuments: documents.filter(d => d.status === 'rejected').length,
        documentsByGroup,
        recentActivity: auditLogs.slice(0, 10),
      };
    },
  },
};
