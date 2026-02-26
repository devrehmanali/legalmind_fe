/**
 * Authentication service
 * Handles all auth-related API calls
 * 
 * NOTE: This is separate from useAuthStore and auth-context
 * This service only makes API calls, it doesn't manage state
 */

import apiClient from './api/client';
import { API_ENDPOINTS } from './api/endpoints';
import { callApi } from './api';
import { setAuthCookies, clearAuthCookies } from './auth';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
}

export interface AuthApiResponse {
  user: {
    id: string;
    email: string;
    name?: string;
  };
  token: string;
  authenticated: boolean;
}

export interface SessionResponse {
  email: string;
  id: number | string;
  full_name?: string;
  name?: string;
  is_active?: boolean;
  created_at?: string;
}

/**
 * Login with email and password
 * Backend response includes user data (NO token in response body)
 * Backend sets HTTP-only cookie with token
 */
export async function login(payload: LoginPayload): Promise<AuthApiResponse> {
  const { data } = await callApi<AuthApiResponse>(API_ENDPOINTS.AUTH_LOGIN, { method: 'POST', body: JSON.stringify(payload) });
  return data;
}

/**
 * Register new user
 * Backend response includes user data
 * Backend sets HTTP-only cookie with token
 */
export async function register(
  payload: RegisterPayload
): Promise<AuthApiResponse> {
  const { data } = await callApi<AuthApiResponse>(API_ENDPOINTS.AUTH_REGISTER, { method: 'POST', body: JSON.stringify(payload) });
  return data;
}

/**
 * Logout current user
 * Backend clears auth cookies
 */
export async function logout(): Promise<void> {
  await callApi(API_ENDPOINTS.AUTH_LOGOUT, { method: 'POST' });
}

/**
 * Get current session / authenticated user
 * Used to check if user is logged in and restore session
 */
export async function getSession(): Promise<SessionResponse> {
  const { data } = await callApi<SessionResponse>(API_ENDPOINTS.AUTH_ME, { method: 'GET' });
  return data;
}

/**
 * Refresh authentication token
 * Used to get a new token before current one expires
 */
export async function refreshToken(): Promise<AuthApiResponse> {
  const { data } = await callApi<AuthApiResponse>(API_ENDPOINTS.AUTH_REFRESH, { method: 'POST' });
  return data;
}

/**
 * Google OAuth login
 */
export async function googleLogin(token: string): Promise<AuthApiResponse> {
  const { data } = await callApi<AuthApiResponse>(API_ENDPOINTS.AUTH_GOOGLE, { method: 'POST', body: JSON.stringify({ token }) });
  return data;
}
