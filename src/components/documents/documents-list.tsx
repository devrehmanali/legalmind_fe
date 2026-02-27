import React from "react";
import { useDocumentStatus } from "@/hooks/useDocumentStatus";
import { Document, DocumentStatus } from "@/store/useDocumentStore";
import "./documents-list.css";

interface DocumentsListProps {
  onDocumentSelect?: (doc: Document) => void;
}

/**
 * Status indicator component
 */
function StatusIndicator({ status, progress }: { status: DocumentStatus; progress?: number }) {
  const getStatusColor = (status: DocumentStatus): string => {
    switch (status) {
      case "uploading":
        return "status-uploading";
      case "processing":
        return "status-processing";
      case "indexing":
        return "status-indexing";
      case "indexed":
        return "status-indexed";
      case "failed":
        return "status-failed";
      default:
        return "status-unknown";
    }
  };

  const getStatusLabel = (status: DocumentStatus): string => {
    switch (status) {
      case "uploading":
        return "Uploading...";
      case "processing":
        return "Processing...";
      case "indexing":
        return "Indexing...";
      case "indexed":
        return "Indexed";
      case "failed":
        return "Failed";
      default:
        return "Unknown";
    }
  };

  const showProgress = ["uploading", "processing", "indexing"].includes(status);
  const statusLabel = getStatusLabel(status);
  const ariaLabel = showProgress && typeof progress === "number"
    ? `${statusLabel}: ${Math.round(progress)}%`
    : statusLabel;

  return (
    <div className="status-indicator" role="status" aria-label={ariaLabel}>
      <div className={`status-badge ${getStatusColor(status)}`}>
        <span className={`status-dot status-dot-${status}`}></span>
        <span className="status-label">{statusLabel}</span>
      </div>
      {showProgress && typeof progress === "number" && (
        <div className="progress-container">
          <div className="progress-bar" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={`Progress: ${Math.round(progress)}%`}>
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <span className="progress-text">{Math.round(progress)}%</span>
        </div>
      )}
    </div>
  );
}

/**
 * Document list item component
 */
function DocumentItem({
  document,
  onClick,
}: {
  document: Document;
  onClick?: (doc: Document) => void;
}) {
  const formatSize = (bytes?: number): string => {
    if (!bytes) return "—";
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="document-item" onClick={() => onClick?.(document)}>
      <div className="document-info">
        <div className="document-name" title={document.name}>
          {document.name}
        </div>
        <div className="document-meta">
          <span className="meta-size">{formatSize(document.size)}</span>
          <span className="meta-date">{formatDate(document.createdAt)}</span>
        </div>
      </div>

      <div className="document-status">
        <StatusIndicator status={document.status} progress={document.progress} />
      </div>

      {document.error && (
        <div className="document-error" title={document.error}>
          {document.error}
        </div>
      )}
    </div>
  );
}

/**
 * Documents list component
 */
export function DocumentsList({ onDocumentSelect }: DocumentsListProps) {
  const { documents, isLoading, error } = useDocumentStatus();

  if (isLoading) {
    return (
      <div className="documents-container">
        <div className="loading-state" role="status" aria-live="polite" aria-label="Loading documents">
          <div className="spinner"></div>
          <p>Loading documents...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="documents-container">
        <div className="error-state" role="alert">
          <p>⚠️ {error}</p>
        </div>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="documents-container">
        <div className="empty-state">
          <p>📄 No documents yet</p>
          <p className="empty-hint">Use the Upload button to add documents</p>
        </div>
      </div>
    );
  }

  return (
    <div className="documents-container">
      <div className="documents-header">
        <h3>Documents</h3>
        <span className="documents-count" aria-label={`${documents.length} document${documents.length !== 1 ? 's' : ''}`}>
          {documents.length}
        </span>
      </div>

      <ul className="documents-list" role="list">
        {documents.map((doc) => (
          <li key={doc.id} role="listitem">
            <DocumentItem document={doc} onClick={onDocumentSelect} />
          </li>
        ))}
      </ul>
    </div>
  );
}
