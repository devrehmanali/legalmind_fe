'use client';

import { useState, useCallback } from "react";
import apiClient from "@/lib/api/client";
import { QuranQuery, HadithQuery } from "@/lib/api";

/**
 * Generic research streaming hook
 * Accumulates streamed chunks into a complete response
 * Used for both Quran and Hadith streaming research queries
 */
interface UseStreamingResearchReturn {
  content: string;
  isLoading: boolean;
  error: string | null;
  streamQuery: (params: QuranQuery | HadithQuery, endpoint: string) => Promise<void>;
  clearContent: () => void;
  clearError: () => void;
}

export function useStreamingResearch(): UseStreamingResearchReturn {
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamQuery = useCallback(
    async (
      params: QuranQuery | HadithQuery,
      endpoint: string
    ): Promise<void> => {
      setContent("");
      setIsLoading(true);
      setError(null);

      try {
        let accumulatedContent = "";

        await apiClient.stream(endpoint, (chunk) => {
          accumulatedContent += chunk;
          setContent(accumulatedContent);
        }, {
          method: "POST",
          body: JSON.stringify(params),
        });
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to stream research query";
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const clearContent = useCallback(() => {
    setContent("");
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    content,
    isLoading,
    error,
    streamQuery,
    clearContent,
    clearError,
  };
}


