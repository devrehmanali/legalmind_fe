'use client';

import {
  useQuery,
  useMutation,
  UseQueryResult,
  UseMutationResult,
} from '@tanstack/react-query';
import {
  apiService,
  type Conversation,
  type ConversationDetail,
  type ConversationMessage,
  type ChatRequest,
  type ChatResponse,
  type Mode,
  type Scholar,
  type HealthStatus,
  type QuranQuery,
  type QuranQueryResponse,
  type HadithQuery,
  type HadithQueryResponse,
} from '@/lib/api';

/**
 * TanStack Query hooks for data fetching
 * Centralized query hooks with consistent configuration
 * 
 * Components use these hooks instead of calling service functions directly
 */

// ============================================================================
// Chat Queries/Mutations
// ============================================================================

/**
 * Send chat message - mutation
 */
export function useSendMessage(): UseMutationResult<ChatResponse, Error, ChatRequest, unknown> {
  return useMutation({
    mutationFn: async (request: ChatRequest) => {
      return apiService.sendMessage(request.message, request.mode, request.conversationId, request.history);
    },
  });
}

/**
 * Stream chat message - mutation (for streaming responses)
 */
export function useStreamMessage(): UseMutationResult<void, Error, { request: ChatRequest; onChunk: (chunk: string) => void }, unknown> {
  return useMutation({
    mutationFn: async ({ request, onChunk }) => {
      return apiService.streamMessage(request, onChunk);
    },
  });
}

// ============================================================================
// Conversation/History Queries/Mutations
// ============================================================================

/**
 * Get all conversations - query
 */
export function useConversations(): UseQueryResult<Conversation[], Error> {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await apiService.getConversations();
      // support both { data, meta } and raw array responses
      return Array.isArray(res) ? res : (res && (res as any).data) || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Get conversation detail - query
 */
export function useConversationDetail(conversationId: string): UseQueryResult<ConversationDetail, Error> {
  return useQuery({
    queryKey: ['conversations', conversationId],
    queryFn: () => apiService.getConversationDetail(conversationId),
    enabled: !!conversationId, // Only fetch if conversationId is provided
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Create conversation - mutation
 */
export function useCreateConversation(): UseMutationResult<Conversation, Error, { conversation_id: string; title: string }, unknown> {
  return useMutation({
    mutationFn: async ({ conversation_id, title }) => {
      return apiService.createConversation(conversation_id, title);
    },
  });
}

/**
 * Add message to conversation - mutation
 */
export function useAddMessage(): UseMutationResult<ConversationMessage, Error, { conversationId: string; role: 'user' | 'assistant'; content: string; metadata?: unknown }, unknown> {
  return useMutation({
    mutationFn: async ({ conversationId, role, content, metadata }) => {
      return apiService.addMessageToConversation(conversationId, role, content, metadata);
    },
  });
}

/**
 * Delete conversation - mutation
 */
export function useDeleteConversation(): UseMutationResult<void, Error, string, unknown> {
  return useMutation({
    mutationFn: (conversationId: string) => apiService.deleteConversation(conversationId),
  });
}

/**
 * Update conversation title - mutation
 */
export function useUpdateConversationTitle(): UseMutationResult<Conversation, Error, { conversationId: string; title: string }, unknown> {
  return useMutation({
    mutationFn: async ({ conversationId, title }) => {
      return apiService.updateConversationTitle(conversationId, title);
    },
  });
}

// ============================================================================
// Quran Queries/Mutations
// ============================================================================

/**
 * Query Quran - query
 */
export function useQuranQuery(query: QuranQuery, enabled: boolean = true): UseQueryResult<QuranQueryResponse, Error> {
  return useQuery({
    queryKey: ['quran', query],
    queryFn: () => apiService.queryQuran(query.query, query.surah ?? null, query.ayah ?? null, query.scholars ?? null),
    enabled,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
}

/**
 * Stream Quran query - mutation (for streaming responses)
 */
export function useStreamQuranQuery(): UseMutationResult<void, Error, { query: string; surah?: number | null; ayah?: number | null; scholars?: string[] | null; onChunk: (chunk: string) => void }, unknown> {
  return useMutation({
    mutationFn: async ({ query, surah, ayah, scholars, onChunk }) => {
      return apiService.streamQueryQuran(query, surah ?? null, ayah ?? null, scholars ?? null, onChunk);
    },
  });
}

/**
 * Save Quran search - mutation
 */
export function useSaveQuranSearch(): UseMutationResult<void, Error, { query: string; result: string; surah?: number | null; ayah?: number | null }, unknown> {
  return useMutation({
    mutationFn: async ({ query, result, surah, ayah }) => {
      return apiService.saveQuranSearch(query, result, surah, ayah);
    },
  });
}

// ============================================================================
// Hadith Queries/Mutations
// ============================================================================

/**
 * Query Hadith - query
 */
export function useHadithQuery(query: HadithQuery, enabled: boolean = true): UseQueryResult<HadithQueryResponse, Error> {
  return useQuery({
    queryKey: ['hadith', query],
    queryFn: () => apiService.queryHadith(query.query, query.narrator ?? null, query.topic ?? null),
    enabled,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
}

/**
 * Stream Hadith query - mutation (for streaming responses)
 */
export function useStreamHadithQuery(): UseMutationResult<void, Error, { query: string; narrator?: string | null; topic?: string | null; onChunk: (chunk: string) => void }, unknown> {
  return useMutation({
    mutationFn: async ({ query, narrator, topic, onChunk }) => {
      return apiService.streamQueryHadith(query, narrator ?? null, topic ?? null, onChunk);
    },
  });
}

/**
 * Save Hadith search - mutation
 */
export function useSaveHadithSearch(): UseMutationResult<void, Error, { query: string; result: string; narrator?: string | null; topic?: string | null }, unknown> {
  return useMutation({
    mutationFn: async ({ query, result, narrator, topic }) => {
      return apiService.saveHadithSearch(query, result, narrator, topic);
    },
  });
}

/**
 * Get Quran search history - query
 */
export function useQuranSearchHistory(): UseQueryResult<Conversation[], Error> {
  return useQuery({
    queryKey: ['quran-search-history'],
    queryFn: async () => {
      const res = await apiService.getQuranSearchHistory();
      return Array.isArray(res) ? res : (res && (res as any).data) || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Get Hadith search history - query
 */
export function useHadithSearchHistory(): UseQueryResult<Conversation[], Error> {
  return useQuery({
    queryKey: ['hadith-search-history'],
    queryFn: async () => {
      const res = await apiService.getHadithSearchHistory();
      return Array.isArray(res) ? res : (res && (res as any).data) || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

// ============================================================================
// Configuration Queries
// ============================================================================

/**
 * Get available modes - query
 */
export function useModes(): UseQueryResult<Mode[], Error> {
  return useQuery({
    queryKey: ['modes'],
    queryFn: async () => {
      const res = await apiService.getModes();
      return Array.isArray(res) ? res : (res && (res as any).data) || [];
    },
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

/**
 * Get available scholars - query
 */
export function useScholars(): UseQueryResult<Scholar[], Error> {
  return useQuery({
    queryKey: ['scholars'],
    queryFn: async () => {
      const res = await apiService.getScholars();
      return Array.isArray(res) ? res : (res && (res as any).data) || [];
    },
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

/**
 * Health check - query
 */
export function useHealthCheck(): UseQueryResult<HealthStatus, Error> {
  return useQuery({
    queryKey: ['health'],
    queryFn: () => apiService.healthCheck(),
    staleTime: 1000 * 30, // 30 seconds
  });
}
