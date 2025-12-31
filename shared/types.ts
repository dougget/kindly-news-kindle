export interface User {
  username: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}
export interface Feed {
  id: string;
  url: string;
  title: string;
  addedAt: number;
}
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
export interface AuthResponse {
  user: {
    username: string;
    email: string;
  };
  token: string;
}