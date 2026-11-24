import type { WorkspaceRole } from '../enums.js';

export interface CreateWorkspaceRequest {
  name: string;
}

export interface WorkspaceResponse {
  id: number;
  name: string;
  slug: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface WorkspaceMemberResponse {
  id: number;
  userId: number;
  name: string;
  email: string;
  role: WorkspaceRole;
}
