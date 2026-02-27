import { create } from "zustand";

export type DocumentStatus = "uploading" | "processing" | "indexing" | "indexed" | "failed";

export interface Document {
  id: string;
  name: string;
  status: DocumentStatus;
  progress?: number; // 0-100
  error?: string;
  createdAt: number;
  size?: number;
}

interface DocumentState {
  documents: Document[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  addDocument: (doc: Document) => void;
  updateDocument: (id: string, updates: Partial<Document>) => void;
  removeDocument: (id: string) => void;
  setDocuments: (docs: Document[]) => void;
  clearError: () => void;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  
  // Status tracking
  updateDocumentStatus: (id: string, status: DocumentStatus) => void;
  updateDocumentProgress: (id: string, progress: number) => void;
}

export const useDocumentStore = create<DocumentState>((set) => ({
  documents: [],
  isLoading: false,
  error: null,

  addDocument: (doc: Document) =>
    set((state) => ({
      documents: [doc, ...state.documents],
      error: null,
    })),

  updateDocument: (id: string, updates: Partial<Document>) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id ? { ...doc, ...updates } : doc
      ),
    })),

  removeDocument: (id: string) =>
    set((state) => ({
      documents: state.documents.filter((doc) => doc.id !== id),
    })),

  setDocuments: (docs: Document[]) =>
    set({
      documents: docs,
      error: null,
    }),

  clearError: () =>
    set({ error: null }),

  setError: (error: string | null) =>
    set({ error }),

  setLoading: (loading: boolean) =>
    set({ isLoading: loading }),

  updateDocumentStatus: (id: string, status: DocumentStatus) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id
          ? { ...doc, status, error: status === "failed" ? doc.error : undefined }
          : doc
      ),
    })),

  updateDocumentProgress: (id: string, progress: number) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id ? { ...doc, progress: Math.min(100, Math.max(0, progress)) } : doc
      ),
    })),
}));
