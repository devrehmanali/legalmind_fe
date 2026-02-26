import { create } from "zustand";

export interface Citation {
  id: string;
  source: string;
  page?: number;
  text?: string;
}

interface StreamingState {
  isStreaming: boolean;
  activeMessageId: string | null;
  abortController: AbortController | null;
  error: string | null;
  citations: Citation[];

  // Actions
  startStreaming: (messageId: string) => void;
  stopStreaming: () => void;
  setAbortController: (controller: AbortController | null) => void;
  setError: (error: string | null) => void;
  addCitation: (citation: Citation) => void;
  clearCitations: () => void;
  cancelStream: () => void;
}

export const useStreamingStore = create<StreamingState>((set, get) => ({
  isStreaming: false,
  activeMessageId: null,
  abortController: null,
  error: null,
  citations: [],

  startStreaming: (messageId: string) =>
    set({
      isStreaming: true,
      activeMessageId: messageId,
      error: null,
      citations: [],
    }),

  stopStreaming: () =>
    set({
      isStreaming: false,
      activeMessageId: null,
      abortController: null,
    }),

  setAbortController: (controller: AbortController | null) =>
    set({ abortController: controller }),

  setError: (error: string | null) =>
    set({ error }),

  addCitation: (citation: Citation) =>
    set((state) => ({
      citations: [...state.citations, citation],
    })),

  clearCitations: () =>
    set({ citations: [] }),

  cancelStream: () => {
    const { abortController } = get();
    if (abortController) {
      abortController.abort();
      set({
        isStreaming: false,
        activeMessageId: null,
        abortController: null,
      });
    }
  },
}));
