export type UserRole = 'admin' | 'manager' | 'user';

export type DocumentStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'archived';

export type WorkflowStepStatus = 'pending' | 'approved' | 'rejected';

export type AuditAction = 'create' | 'update' | 'delete' | 'view' | 'download' | 'approve' | 'reject';

export type EntityType = 'document' | 'group' | 'user' | 'permission' | 'workflow';

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentGroup {
  id: string;
  name: string;
  description: string;
  parent_id: string | null;
  level: 1 | 2;
  numbering_template: string;
  workflow_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  document_number: string;
  title: string;
  description: string;
  file_url: string | null;
  file_name: string | null;
  file_size: number;
  file_type: string | null;
  group_id: string;
  status: DocumentStatus;
  current_workflow_step: number;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentMetadata {
  id: string;
  document_id: string;
  key: string;
  value: string;
  data_type: 'text' | 'number' | 'date' | 'boolean';
  created_at: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface WorkflowStep {
  id: string;
  workflow_id: string;
  step_order: number;
  step_name: string;
  assigned_to: string;
  required: boolean;
  created_at: string;
}

export interface DocumentWorkflowHistory {
  id: string;
  document_id: string;
  workflow_step_id: string;
  status: WorkflowStepStatus;
  comments: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface Permission {
  id: string;
  user_id: string;
  group_id: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  created_by: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: AuditAction;
  entity_type: EntityType;
  entity_id: string;
  details: Record<string, any>;
  ip_address: string;
  created_at: string;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  file_url: string;
  file_name: string;
  file_size: number;
  changes_description: string;
  created_by: string;
  created_at: string;
}

export interface DocumentTag {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface DocumentTagAssignment {
  id: string;
  document_id: string;
  tag_id: string;
  assigned_at: string;
}
