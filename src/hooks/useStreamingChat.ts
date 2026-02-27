import { useState, useCallback, useRef } from "react";
import apiClient from "@/lib/api/client";
import { useStreamingStore, type Citation } from "@/store/useStreamingStore";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  citations?: Citation[];
}

interface UseStreamingChatReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
  stopGenerating: () => void;
  citations: Citation[];
}

export function useStreamingChat(): UseStreamingChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    isStreaming,
    activeMessageId,
    startStreaming,
    stopStreaming,
    setAbortController,
    setError: setStoreError,
    citations,
    addCitation,
    clearCitations,
  } = useStreamingStore();

  const sendMessage = useCallback(
    async (content: string) => {
      if (isStreaming) return;

      // Create new abort controller for this request
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setAbortController(controller);

      // Add user message optimistically
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      clearCitations();
      setError(null);
      setStoreError(null);

      const assistantMessageId = `assistant-${Date.now()}`;
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        citations: [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
      startStreaming(assistantMessageId);

      try {
        let assistantContent = "";

        await apiClient.streamWithEvents(
          "/api/chat",
          {
            onToken: (token: string) => {
              assistantContent += token;
              setMessages((prev) => {
                const updated = [...prev];
                const messageIndex = updated.findIndex(
                  (m) => m.id === assistantMessageId
                );
                if (messageIndex !== -1) {
                  updated[messageIndex] = {
                    ...updated[messageIndex],
                    content: assistantContent,
                    citations: [...citations],
                  };
                }
                return updated;
              });
            },
            onCitation: (citation: Citation) => {
              addCitation(citation);
              setMessages((prev) => {
                const updated = [...prev];
                const messageIndex = updated.findIndex(
                  (m) => m.id === assistantMessageId
                );
                if (messageIndex !== -1) {
                  updated[messageIndex] = {
                    ...updated[messageIndex],
                    citations: [...citations, citation],
                  };
                }
                return updated;
              });
            },
            onDone: () => {
              stopStreaming();
            },
            onError: (err: Error) => {
              const errorMessage = err.message || "Streaming error";
              setError(errorMessage);
              setStoreError(errorMessage);
              stopStreaming();
            },
          },
          controller.signal,
          1,
          {
            body: JSON.stringify({
              message: content,
              mode: 'simple',
              conversationId: null,
              history: messages,
            }),
          }
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to send message";
        setError(errorMessage);
        setStoreError(errorMessage);
        stopStreaming();
      } finally {
        abortControllerRef.current = null;
        setAbortController(null);
      }
    },
    [
      isStreaming,
      citations,
      startStreaming,
      stopStreaming,
      setAbortController,
      setStoreError,
      addCitation,
      clearCitations,
    ]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setStoreError(null);
    clearCitations();
  }, [setStoreError, clearCitations]);

  const stopGenerating = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    stopStreaming();
    setAbortController(null);
  }, [stopStreaming, setAbortController]);

  return {
    messages,
    isLoading: isStreaming,
    error,
    sendMessage,
    clearMessages,
    stopGenerating,
    citations,
  };
}

