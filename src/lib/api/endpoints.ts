
export const API_VERSION_PREFIX = "/api/v1";

/**
 * Centralized API endpoint definitions
 * Organized by feature domain
 *
 * Note: Streaming endpoints use the Next.js proxy routes (/api/*)
 * which automatically add ?stream=true parameter to backend calls
 */

export const API_ENDPOINTS = {
  // Auth endpoints
  AUTH_LOGIN: `${API_VERSION_PREFIX}/auth/login`,
  AUTH_REGISTER: `${API_VERSION_PREFIX}/auth/register`,
  AUTH_LOGOUT: `${API_VERSION_PREFIX}/auth/logout`,
  AUTH_REFRESH: `${API_VERSION_PREFIX}/auth/refresh`,
  AUTH_ME: `${API_VERSION_PREFIX}/auth/me`,
  AUTH_GOOGLE: `${API_VERSION_PREFIX}/auth/google`,

  // Chat endpoints - query is non-streaming, stream uses proxy
  CHAT_QUERY: `${API_VERSION_PREFIX}/chat`,
  CHAT_SEND_MESSAGE: `/api/chat`,
  CHAT_STREAM: `/api/chat`,

  // Quran endpoints - query is non-streaming, stream uses proxy
  QURAN_QUERY: `${API_VERSION_PREFIX}/research/quran`,
  QURAN_QUERY_STREAM: `/api/research/quran`,
  QURAN_SEARCH: `${API_VERSION_PREFIX}/search/quran`,

  // Hadith endpoints - query is non-streaming, stream uses proxy
  HADITH_QUERY: `${API_VERSION_PREFIX}/research/hadith`,
  HADITH_QUERY_STREAM: `/api/research/hadith`,
  HADITH_SEARCH: `${API_VERSION_PREFIX}/search/hadith`,

  // Configuration endpoints
  MODES_LIST: `${API_VERSION_PREFIX}/modes`,
  SCHOLARS_LIST: `${API_VERSION_PREFIX}/scholars`,

  // Health check
  HEALTH: "/health",

  // History/Conversation endpoints
  CONVERSATIONS_LIST: `${API_VERSION_PREFIX}/history/conversations`,
  CONVERSATION_DETAIL: `${API_VERSION_PREFIX}/history/conversations/:conversationId`,
  CONVERSATION_MESSAGES: `${API_VERSION_PREFIX}/history/conversations/:conversationId/messages`,
  CONVERSATION_TITLE: `${API_VERSION_PREFIX}/history/conversations/:conversationId/title`,
  QURAN_SEARCH_HISTORY: `${API_VERSION_PREFIX}/history/conversations/quran-search`,
  HADITH_SEARCH_HISTORY: `${API_VERSION_PREFIX}/history/conversations/hadith-search`,

  // User endpoints
  USER_PROFILE: `${API_VERSION_PREFIX}/user/profile`,
  USER_SETTINGS: `${API_VERSION_PREFIX}/user/settings`,
} as const;

/**
 * API error with typed information
 */
export interface ApiErrorResponse {
  message: string;
  status: number;
  code?: string;
  data?: unknown;
}

/**
 * Normalize and type API errors
 */
export class ApiException extends Error implements ApiErrorResponse {
  status: number;
  code?: string;
  data?: unknown;

  constructor(message: string, status: number, code?: string, data?: unknown) {
    super(message);
    this.name = "ApiException";
    this.status = status;
    this.code = code;
    this.data = data;
    Object.setPrototypeOf(this, ApiException.prototype);
  }
}

/**
 * Handle and normalize API errors
 */
export const handleApiError = (error: unknown): ApiErrorResponse => {
  if (error instanceof ApiException) {
    return {
      message: error.message,
      status: error.status,
      code: error.code,
      data: error.data,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      status: 0,
    };
  }

  return {
    message: "An unknown error occurred",
    status: 0,
  };
};
