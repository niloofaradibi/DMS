# API Integration Guide

This document explains how to transition from mock data to real API calls.

## Current Architecture

The application currently uses a centralized mock data system located in:
- `/src/data/mockData.ts` - Contains all mock data
- `/src/services/api.ts` - API service layer with mock implementations

## Transitioning to Real APIs

To replace mock data with real API calls, follow these steps:

### 1. Update the API Service Layer

The `api.ts` file contains all data operations. Each method currently uses mock data with simulated delays.

**Current Implementation:**
```typescript
export const api = {
  documents: {
    getAll: async (filters?: any): Promise<{ documents: Document[]; total: number }> => {
      await delay(200);
      // Mock data logic
      return { documents, total };
    },
  },
};
```

**Replace with Real API:**
```typescript
export const api = {
  documents: {
    getAll: async (filters?: any): Promise<{ documents: Document[]; total: number }> => {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filters),
      });
      return response.json();
    },
  },
};
```

### 2. Configure API Base URL

Create a configuration file for API endpoints:

```typescript
// src/config/api.ts
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export const endpoints = {
  users: `${API_BASE_URL}/users`,
  documents: `${API_BASE_URL}/documents`,
  documentGroups: `${API_BASE_URL}/document-groups`,
  workflows: `${API_BASE_URL}/workflows`,
  permissions: `${API_BASE_URL}/permissions`,
  auditLogs: `${API_BASE_URL}/audit-logs`,
};
```

### 3. Update Environment Variables

Add API configuration to `.env`:

```
VITE_API_BASE_URL=https://your-api-domain.com/api
VITE_API_TIMEOUT=30000
```

### 4. Add Error Handling

Implement proper error handling:

```typescript
async function apiCall<T>(url: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}
```

### 5. Authentication Integration

Update the authentication context to use real authentication:

```typescript
// src/contexts/AuthContext.tsx
const login = async (email: string, password: string) => {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error('Login failed');
  }

  const data = await response.json();
  setUser(data.user);
  localStorage.setItem('token', data.token);
};
```

### 6. Audit Logging

The audit logging is currently handled in the mock API. Move this to your backend:

```typescript
// Backend should log all actions
POST /api/audit-logs
{
  "user_id": "user-id",
  "action": "create",
  "entity_type": "document",
  "entity_id": "doc-id",
  "details": {},
  "ip_address": "192.168.1.1"
}
```

## API Endpoints Reference

### Documents
- `GET /api/documents` - List documents with filters
- `GET /api/documents/:id` - Get document details
- `POST /api/documents` - Create document
- `PUT /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Delete document
- `PATCH /api/documents/:id/status` - Update document status

### Document Groups
- `GET /api/document-groups` - List all groups
- `GET /api/document-groups/:id` - Get group details
- `POST /api/document-groups` - Create group
- `PUT /api/document-groups/:id` - Update group
- `DELETE /api/document-groups/:id` - Delete group

### Workflows
- `GET /api/workflows` - List all workflows
- `GET /api/workflows/:id` - Get workflow details
- `GET /api/workflows/:id/steps` - Get workflow steps
- `POST /api/workflows` - Create workflow
- `PUT /api/workflows/:id` - Update workflow
- `DELETE /api/workflows/:id` - Delete workflow

### Permissions
- `GET /api/permissions` - List all permissions
- `GET /api/permissions/user/:userId` - Get user permissions
- `POST /api/permissions` - Create permission
- `PUT /api/permissions/:id` - Update permission
- `DELETE /api/permissions/:id` - Delete permission

### Audit Logs
- `GET /api/audit-logs` - List audit logs with filters

### Users
- `GET /api/users` - List all users
- `GET /api/users/:id` - Get user details
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

## Testing the Integration

1. Start with one API endpoint (e.g., documents.getAll)
2. Test thoroughly before moving to the next
3. Keep mock data as fallback during development
4. Use environment variables to switch between mock and real APIs

## Notes

- All dates should be in ISO 8601 format
- File uploads will need multipart/form-data
- Implement pagination on the backend for large datasets
- Add request/response logging for debugging
- Consider implementing request caching for better performance
