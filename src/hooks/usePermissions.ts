import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import type { Permission } from '../types';

export function usePermissions() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadPermissions();
    }
  }, [user]);

  const loadPermissions = async () => {
    if (!user) return;
    try {
      if (user.role === 'admin') {
        setPermissions([]);
      } else {
        const perms = await api.permissions.getByUserId(user.id);
        setPermissions(perms);
      }
    } catch (error) {
      console.error('Error loading permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const canView = (groupId: string): boolean => {
    if (user?.role === 'admin') return true;
    return permissions.some(p => p.group_id === groupId && p.can_view);
  };

  const canCreate = (groupId: string): boolean => {
    if (user?.role === 'admin') return true;
    return permissions.some(p => p.group_id === groupId && p.can_create);
  };

  const canEdit = (groupId: string): boolean => {
    if (user?.role === 'admin') return true;
    return permissions.some(p => p.group_id === groupId && p.can_edit);
  };

  const canDelete = (groupId: string): boolean => {
    if (user?.role === 'admin') return true;
    return permissions.some(p => p.group_id === groupId && p.can_delete);
  };

  const canApprove = (groupId: string): boolean => {
    if (user?.role === 'admin') return true;
    return permissions.some(p => p.group_id === groupId && p.can_approve);
  };

  return {
    permissions,
    loading,
    canView,
    canCreate,
    canEdit,
    canDelete,
    canApprove,
    isAdmin: user?.role === 'admin',
  };
}
