export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export interface JwtPayload {
  sub: number;
  email: string;
  workspaceId?: number;
}
