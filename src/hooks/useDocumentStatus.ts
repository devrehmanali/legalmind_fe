import { useCallback, useRef, useEffect } from "react";
import apiClient from "@/lib/api/client";
import { useDocumentStore, type Document } from "@/store/useDocumentStore";
import { useToastStore } from "@/store/useToastStore";

interface DocumentStatusEvent {
  type: "status_changed" | "progress_updated" | "error" | "done";
  documentId: string;
  status?: string;
  progress?: number;
  error?: string;
}

interface UseDocumentStatusReturn {
  documents: Document[];
  isLoading: boolean;
  error: string | null;
  fetchDocuments: () => Promise<void>;
  streamDocumentStatus: (documentId: string) => void;
  stopStreamingDocument: (documentId: string) => void;
}

// Map to track active streams per document
const activeStreams = new Map<string, AbortController>();

export function useDocumentStatus(): UseDocumentStatusReturn {
  const {
    documents,
    isLoading,
    error,
    setLoading,
    setError,
    setDocuments,
    updateDocumentStatus,
    updateDocumentProgress,
  } = useDocumentStore();

  const { addToast } = useToastStore();
  const fetchAttemptedRef = useRef(false);

  /**
   * Fetch all documents for current user
   */
  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.request<{ documents: Document[] }>(
        "/api/v1/documents",
        {
          method: "GET",
        }
      );

      if (response && response.documents) {
        setDocuments(response.documents);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch documents";
      setError(message);
      addToast(
        `Failed to load documents: ${message}`,
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setDocuments, addToast]);

  /**
   * Stream document status updates via SSE
   */
  const streamDocumentStatus = useCallback(
    (documentId: string) => {
      // Stop any existing stream for this document
      stopStreamingDocument(documentId);

      const controller = new AbortController();
      activeStreams.set(documentId, controller);

      // Build the streaming endpoint
      const endpoint = `/api/documents/${documentId}/status/stream`;

      apiClient.streamWithEvents(
        endpoint,
        {
          onToken: (token: string) => {
            // Parse token as JSON for document status events
            try {
              const event = JSON.parse(token) as DocumentStatusEvent;
              handleDocumentStatusEvent(event);
            } catch (e) {
              // Token might not be JSON, skip
            }
          },
          onCitation: () => {
            // Not used for document status streaming
          },
          onDone: () => {
            activeStreams.delete(documentId);
            // Refresh documents list when a document finishes indexing
            fetchDocuments();
          },
          onError: (error: Error) => {
            activeStreams.delete(documentId);
            console.error(`Document status stream error for ${documentId}:`, error);
            addToast(
              `Document update failed: ${error.message}`,
              "error"
            );
          },
        },
        controller.signal
      );
    },
    [fetchDocuments, addToast]
  );

  /**
   * Handle incoming document status events
   */
  const handleDocumentStatusEvent = useCallback(
    (event: DocumentStatusEvent) => {
      switch (event.type) {
        case "status_changed":
          if (event.status) {
            updateDocumentStatus(event.documentId, event.status as any);
            
            // Show toast on state changes
            switch (event.status) {
              case "indexed":
                addToast(
                  `Document indexed successfully`,
                  "success"
                );
                break;
              case "failed":
                addToast(
                  `Document indexing failed: ${event.error || "Unknown error"}`,
                  "error"
                );
                break;
            }
          }
          break;

        case "progress_updated":
          if (typeof event.progress === "number") {
            updateDocumentProgress(event.documentId, event.progress);
          }
          break;

        case "error":
          updateDocumentStatus(event.documentId, "failed");
          addToast(
            `Document error: ${event.error || "Unknown error"}`,
            "error"
          );
          break;

        case "done":
          // Document processing complete
          fetchDocuments();
          break;
      }
    },
    [updateDocumentStatus, updateDocumentProgress, addToast, fetchDocuments]
  );

  /**
   * Stop streaming for a specific document
   */
  const stopStreamingDocument = useCallback((documentId: string) => {
    const controller = activeStreams.get(documentId);
    if (controller) {
      controller.abort();
      activeStreams.delete(documentId);
    }
  }, []);

  /**
   * Initialize document list on mount
   */
  useEffect(() => {
    if (!fetchAttemptedRef.current) {
      fetchAttemptedRef.current = true;
      fetchDocuments();
    }

    // Cleanup: stop all streams on unmount
    return () => {
      activeStreams.forEach((controller) => controller.abort());
      activeStreams.clear();
    };
  }, [fetchDocuments]);

  return {
    documents,
    isLoading,
    error,
    fetchDocuments,
    streamDocumentStatus,
    stopStreamingDocument,
  };
}
