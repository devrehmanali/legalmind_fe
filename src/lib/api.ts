/**
 * Refactored API service layer
 * Uses centralized API client for all HTTP requests
 * Fully typed with proper error handling
 */

import apiClient from "./api/client";
import { API_ENDPOINTS, ApiException, handleApiError } from "./api/endpoints";

// Envelope returned by backend
export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown> | null;
  timestamp?: string;
  requestId?: string;
}

/**
 * Centralized wrapper to call apiClient and always request the envelope.
 * Returns { data, meta, requestId } for callers to consume.
 */
export async function callApi<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ data: T; meta?: any; requestId?: string }> {
  const envelope = await apiClient.request<ApiEnvelope<T>>(endpoint, { ...options, returnEnvelope: true });

  // Safety: if envelope doesn't match, assume raw data
  if (!envelope || typeof envelope !== 'object' || !('success' in envelope)) {
    return { data: envelope as unknown as T };
  }

  if (!envelope.success) {
    // apiClient should have already thrown, but guard anyway
    const err = (envelope as any).error || { message: 'API error' };
    throw new ApiException(err.message || 'API Error', 0, err.code, { details: err.details, requestId: envelope.requestId, raw: envelope });
  }

  return { data: envelope.data as T, meta: envelope.meta, requestId: envelope.requestId };
}

/**
 * Type definitions for API request/response data
 */

// Auth types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  full_name: string;
}

export interface AuthResponse {
  created_at: string;
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  // token?: string;
  // user?: {
  //   id: string;
  //   email: string;
  //   full_name?: string;
  // };
}

export interface GoogleAuthPayload {
  token: string;
}

// Chat types
export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  mode?: string;
  conversationId?: string | null;
  history?: ChatMessage[];
}

export interface ChatResponse {
  id?: string;
  message?: string;
  conversationId?: string;
  conversation_id?: string; // backward compat
  timestamp?: string;
  result?: string; // backward compat
  response?: string; // backward compat
  metadata?: Record<string, unknown>; // backward compat
}

// Quran types
export interface QuranQuery {
  query: string;
  surah?: number | null;
  ayah?: number | null;
  scholars?: string[] | null;
}

export interface QuranSearchResult {
  result: string;
  query: string;
  surah?: number;
  ayah?: number;
  text?: string;
  translation?: string;
}

export interface QuranQueryResponse {
  result: string; // The actual markdown content from the API
  query: string;
}

// Hadith types
export interface HadithQuery {
  query: string;
  narrator?: string | null;
  topic?: string | null;
}

export interface HadithSearchResult {
  id: string;
  hadith: string;
  narrator: string;
  collection: string;
}

export interface HadithQueryResponse {
  result: string; // The actual markdown content from the API
  query: string;
}

// Configuration types
export interface Mode {
  id: string;
  name: string;
  description?: string;
}

export interface Scholar {
  id: string;
  name: string;
  field?: string;
}

// Conversation types
export interface Conversation {
  conversation_id: string;
  title: string;
  updated_at: string;
  id?: string; // TypeScript convenience alias
  created_at?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  metadata?: unknown;
  createdAt: string;
}

export interface ConversationDetail extends Conversation {
  messages: ConversationMessage[];
}

// Health check
export interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
}

/**
 * Auth Service
 */
export const authService = {
  /**
   * Login with email and password
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      console.debug('[authService] login ->', API_ENDPOINTS.AUTH_LOGIN, credentials.email);
      const { data, requestId } = await callApi<AuthResponse>(API_ENDPOINTS.AUTH_LOGIN, { method: 'POST', body: JSON.stringify(credentials) });
      console.debug('[authService] login response ->', { email: data?.email, requestId });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "LOGIN_FAILED");
    }
  },

  /**
   * Register new user
   */
  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      console.debug('[authService] register ->', API_ENDPOINTS.AUTH_REGISTER, credentials.email);
      const { data, requestId } = await callApi<AuthResponse>(API_ENDPOINTS.AUTH_REGISTER, { method: 'POST', body: JSON.stringify(credentials) });
      console.debug('[authService] register response ->', { email: data?.email, requestId });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "REGISTRATION_FAILED");
    }
  },

  /**
   * Google OAuth authentication
   */
  async googleAuth(payload: GoogleAuthPayload): Promise<AuthResponse> {
    try {
      console.debug('[authService] googleAuth ->', API_ENDPOINTS.AUTH_GOOGLE);
      const { data, requestId } = await callApi<AuthResponse>(API_ENDPOINTS.AUTH_GOOGLE, { method: 'POST', body: JSON.stringify(payload) });
      console.debug('[authService] googleAuth response ->', { email: data?.email, requestId });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GOOGLE_AUTH_FAILED");
    }
  },

  /**
   * Logout
   */
  async logout(): Promise<void> {
    try {
      console.debug('[authService] logout ->', API_ENDPOINTS.AUTH_LOGOUT);
      await callApi(API_ENDPOINTS.AUTH_LOGOUT, { method: 'POST' });
      console.debug('[authService] logout completed successfully');
    } catch (error) {
      console.error('[authService] logout error:', error);
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "LOGOUT_FAILED");
    }
  },

  /**
   * Refresh authentication token
   */
  async refresh(): Promise<AuthResponse> {
    try {
      console.debug('[authService] refresh ->', API_ENDPOINTS.AUTH_REFRESH);
      const { data, requestId } = await callApi<AuthResponse>(API_ENDPOINTS.AUTH_REFRESH, { method: 'POST' });
      console.debug('[authService] refresh response ->', { requestId });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "TOKEN_REFRESH_FAILED");
    }
  },

  /**
   * Get current authenticated user
   */
  async getMe(): Promise<AuthResponse> {
    try {
      console.debug('[authService] getMe ->', API_ENDPOINTS.AUTH_ME);
      const { data, requestId } = await callApi<AuthResponse>(API_ENDPOINTS.AUTH_ME, { method: 'GET' });
      console.debug('[authService] getMe response ->', { email: data?.email, requestId });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GET_USER_FAILED");
    }
  },
};

/**
 * Chat Service
 */
export const chatService = {
  /**
   * Send a chat message with streaming response
   * Backend now returns streamed response when ?stream=true query parameter is used
   */
  async sendMessage(
    request: ChatRequest,
    onChunk?: (chunk: string) => void
  ): Promise<ChatResponse> {
    try {
      // If onChunk callback is provided, use streaming
      if (onChunk) {
        await apiClient.stream(API_ENDPOINTS.CHAT_SEND_MESSAGE, onChunk, {
          method: "POST",
          body: JSON.stringify(request),
        });
        // Return empty response as streaming handles updates via callback
        return {};
      }

      // Fallback to regular request if no streaming callback
      const { data, requestId } = await callApi<ChatResponse>(API_ENDPOINTS.CHAT_SEND_MESSAGE, { method: 'POST', body: JSON.stringify(request) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "SEND_MESSAGE_FAILED");
    }
  },

  /**
   * Stream chat response
   */
  async streamMessage(
    request: ChatRequest,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      await apiClient.stream(API_ENDPOINTS.CHAT_STREAM, onChunk, {
        method: "POST",
        body: JSON.stringify(request),
      });
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "STREAM_MESSAGE_FAILED");
    }
  },
};

/**
 * Quran Service
 */
export const quranService = {
  /**
   * Query Quran with tafsir
   */
  async query(params: QuranQuery): Promise<QuranQueryResponse> {
    try {
      const { data } = await callApi<QuranQueryResponse>(API_ENDPOINTS.QURAN_QUERY, { method: 'POST', body: JSON.stringify(params) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "QURAN_QUERY_FAILED");
    }
  },

  /**
   * Stream Quran query response
   */
  async streamQuery(
    params: QuranQuery,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      await apiClient.stream(API_ENDPOINTS.QURAN_QUERY_STREAM, onChunk, {
        method: "POST",
        body: JSON.stringify(params),
      });
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "QURAN_QUERY_STREAM_FAILED");
    }
  },

  /**
   * Search Quran
   */
  async search(query: string): Promise<QuranQueryResponse> {
    try {
      const { data } = await callApi<QuranQueryResponse>(API_ENDPOINTS.QURAN_SEARCH, { method: 'POST', body: JSON.stringify({ query }) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "QURAN_SEARCH_FAILED");
    }
  },
};

/**
 * Hadith Service
 */
export const hadithService = {
  /**
   * Query hadith
   */
  async query(params: HadithQuery): Promise<HadithQueryResponse> {
    try {
      const { data } = await callApi<HadithQueryResponse>(API_ENDPOINTS.HADITH_QUERY, { method: 'POST', body: JSON.stringify(params) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "HADITH_QUERY_FAILED");
    }
  },

  /**
   * Stream hadith query response
   */
  async streamQuery(
    params: HadithQuery,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      await apiClient.stream(API_ENDPOINTS.HADITH_QUERY_STREAM, onChunk, {
        method: "POST",
        body: JSON.stringify(params),
      });
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "HADITH_QUERY_STREAM_FAILED");
    }
  },

  /**
   * Search hadith
   */
  async search(query: string): Promise<HadithQueryResponse> {
    try {
      const { data } = await callApi<HadithQueryResponse>(API_ENDPOINTS.HADITH_SEARCH, { method: 'POST', body: JSON.stringify({ query }) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "HADITH_SEARCH_FAILED");
    }
  },
};

/**
 * Configuration Service
 */
export const configService = {
  /**
   * Get available chat modes
   */
  async getModes(): Promise<{ data: Mode[]; meta?: any; requestId?: string }> {
    try {
      const { data, meta, requestId } = await callApi<Mode[]>(API_ENDPOINTS.MODES_LIST);
      return { data, meta, requestId };
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GET_MODES_FAILED");
    }
  },

  /**
   * Get available scholars
   */
  async getScholars(): Promise<{ data: Scholar[]; meta?: any; requestId?: string }> {
    try {
      const { data, meta, requestId } = await callApi<Scholar[]>(API_ENDPOINTS.SCHOLARS_LIST);
      return { data, meta, requestId };
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GET_SCHOLARS_FAILED");
    }
  },

  /**
   * Health check - uses absolute path without locale routing
   */
  async healthCheck(): Promise<HealthStatus> {
    try {
      // Use absolute URL to bypass locale routing - health is a system endpoint
      const { data } = await callApi<HealthStatus>(API_ENDPOINTS.HEALTH, { method: 'GET' });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "HEALTH_CHECK_FAILED");
    }
  },
};

/**
 * Conversation/History Service
 */
export const conversationService = {
  /**
   * Get all conversations for the user
   */
  async getConversations(): Promise<Conversation[]> {
    try {
      const { data, meta, requestId } = await callApi<Conversation[]>(API_ENDPOINTS.CONVERSATIONS_LIST);
      // Return envelope-shaped result for list endpoints
      return data as Conversation[];
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GET_CONVERSATIONS_FAILED");
    }
  },

  /**
   * Get conversation with all messages
   */
  async getConversationDetail(
    conversationId: string
  ): Promise<ConversationDetail> {
    try {
      const endpoint = API_ENDPOINTS.CONVERSATION_DETAIL.replace(
        ":conversationId",
        conversationId
      );
      const { data } = await callApi<ConversationDetail>(endpoint);
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(
        message,
        status,
        "GET_CONVERSATION_FAILED",
        { conversationId }
      );
    }
  },

  /**
   * Create new conversation
   */
  async createConversation(
    conversation_id: string,
    title: string
  ): Promise<Conversation> {
    try {
      const { data } = await callApi<Conversation>(API_ENDPOINTS.CONVERSATIONS_LIST, { method: 'POST', body: JSON.stringify({ conversation_id, title }) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "CREATE_CONVERSATION_FAILED");
    }
  },

  /**
   * Add message to conversation
   */
  async addMessage(
    conversationId: string,
    role: "user" | "assistant",
    content: string,
    metadata?: unknown
  ): Promise<ConversationMessage> {
    try {
      const endpoint = API_ENDPOINTS.CONVERSATION_MESSAGES.replace(
        ":conversationId",
        conversationId
      );
      const { data } = await callApi<ConversationMessage>(endpoint, { method: 'POST', body: JSON.stringify({ role, content, metadata }) });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "ADD_MESSAGE_FAILED");
    }
  },

  /**
   * Delete conversation
   */
  async deleteConversation(conversationId: string): Promise<void> {
    try {
      const endpoint = API_ENDPOINTS.CONVERSATION_DETAIL.replace(
        ":conversationId",
        conversationId
      );
      await callApi(endpoint, { method: 'DELETE' });
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(
        message,
        status,
        "DELETE_CONVERSATION_FAILED",
        { conversationId }
      );
    }
  },

  /**
   * Update conversation title
   */
  async updateTitle(
    conversationId: string,
    title: string
  ): Promise<Conversation> {
    try {
      const endpoint = API_ENDPOINTS.CONVERSATION_TITLE.replace(
        ":conversationId",
        conversationId
      );
      const { data } = await callApi<Conversation>(`${endpoint}?title=${encodeURIComponent(title)}`, { method: 'PUT' });
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "UPDATE_TITLE_FAILED");
    }
  },

  /**
   * Get Quran search history
   */
  async getQuranSearchHistory(): Promise<Conversation[]> {
    try {
      const { data } = await callApi<Conversation[]>(API_ENDPOINTS.QURAN_SEARCH_HISTORY);
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GET_QURAN_SEARCH_HISTORY_FAILED");
    }
  },

  /**
   * Save Quran search to history
   */
  async saveQuranSearch(
    query: string,
    result: string,
    surah?: number | null,
    ayah?: number | null
  ): Promise<void> {
    try {
      await callApi(API_ENDPOINTS.QURAN_SEARCH_HISTORY, { method: 'POST', body: JSON.stringify({ query, result, surah, ayah }) });
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(
        message,
        status,
        "SAVE_QURAN_SEARCH_FAILED"
      );
    }
  },

  /**
   * Get Hadith search history
   */
  async getHadithSearchHistory(): Promise<Conversation[]> {
    try {
      const { data } = await callApi<Conversation[]>(API_ENDPOINTS.HADITH_SEARCH_HISTORY);
      return data;
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(message, status, "GET_HADITH_SEARCH_HISTORY_FAILED");
    }
  },

  /**
   * Save Hadith search to history
   */
  async saveHadithSearch(
    query: string,
    result: string,
    narrator?: string | null,
    topic?: string | null
  ): Promise<void> {
    try {
      await callApi(API_ENDPOINTS.HADITH_SEARCH_HISTORY, { method: 'POST', body: JSON.stringify({ query, result, narrator, topic }) });
    } catch (error) {
      const { message, status } = handleApiError(error);
      throw new ApiException(
        message,
        status,
        "SAVE_HADITH_SEARCH_FAILED"
      );
    }
  },
};

/**
 * Aggregated service export with backward-compatible wrapper functions
 */
export const apiService = {
  // Auth service
  login: authService.login,
  register: authService.register,
  googleAuth: authService.googleAuth,
  logout: authService.logout,
  refresh: authService.refresh,
  getMe: authService.getMe,

  // Chat service
  sendMessage: async (
    message: string,
    mode: string = "simple",
    conversationId: string | null = null,
    history: ChatMessage[] = [],
    onChunk?: (chunk: string) => void
  ) => {
    return chatService.sendMessage({
      message,
      mode,
      conversationId,
      history,
    }, onChunk);
  },

  streamMessage: chatService.streamMessage,

  // Quran service
  queryQuran: (
    query: string,
    surah: number | null = null,
    ayah: number | null = null,
    scholars: string[] | null = null
  ) => {
    return quranService.query({ query, surah, ayah, scholars });
  },

  streamQueryQuran: (
    query: string,
    surah: number | null = null,
    ayah: number | null = null,
    scholars: string[] | null = null,
    onChunk?: (chunk: string) => void
  ) => {
    if (!onChunk) {
      throw new Error("onChunk callback is required for streaming");
    }
    return quranService.streamQuery({ query, surah, ayah, scholars }, onChunk);
  },

  // Hadith service
  queryHadith: (
    query: string,
    narrator: string | null = null,
    topic: string | null = null
  ) => {
    return hadithService.query({ query, narrator, topic });
  },

  streamQueryHadith: (
    query: string,
    narrator: string | null = null,
    topic: string | null = null,
    onChunk?: (chunk: string) => void
  ) => {
    if (!onChunk) {
      throw new Error("onChunk callback is required for streaming");
    }
    return hadithService.streamQuery({ query, narrator, topic }, onChunk);
  },

  // Config service
  getModes: configService.getModes,
  getScholars: configService.getScholars,
  healthCheck: configService.healthCheck,

  // Conversation service
  getConversations: conversationService.getConversations,
  getConversationDetail: conversationService.getConversationDetail,
  createConversation: conversationService.createConversation,
  addMessageToConversation: (
    conversationId: string,
    role: "user" | "assistant",
    content: string,
    metadata?: unknown
  ) => {
    return conversationService.addMessage(conversationId, role, content, metadata);
  },
  deleteConversation: conversationService.deleteConversation,
  updateConversationTitle: conversationService.updateTitle,
  getQuranSearchHistory: conversationService.getQuranSearchHistory,
  saveQuranSearch: conversationService.saveQuranSearch,
  getHadithSearchHistory: conversationService.getHadithSearchHistory,
  saveHadithSearch: conversationService.saveHadithSearch,
};

export default apiService;

