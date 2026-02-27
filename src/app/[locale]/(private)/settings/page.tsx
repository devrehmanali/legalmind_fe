'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { DocumentsList } from '@/components/documents/documents-list';
import { useRef, useState } from 'react';

export default function SettingsPage() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Basic file validation
    const file = files[0];
    const maxSize = 50 * 1024 * 1024; // 50MB

    if (file.size > maxSize) {
      setUploadError('File size must be less than 50MB');
      return;
    }

    if (!file.type.includes('pdf') && !file.type.includes('text')) {
      setUploadError('Please upload a PDF or text file');
      return;
    }

    // TODO: Implement actual upload logic
    console.log('File selected:', file.name);
    setUploadError(null);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Settings</h1>
        <button
          onClick={() => {
            logout();
            router.push('/auth');
          }}
          className="logout-btn"
          aria-label="Logout from account"
        >
          Logout
        </button>
      </div>

      <div className="page-content">
        <div className="card">
          <h2>⚙️ Settings</h2>
          <div className="settings-group">
            <h3>Account Information</h3>
            <p>Email: {user?.email || 'N/A'}</p>
            <p>Name: {user?.full_name || 'N/A'}</p>
          </div>

          <div className="settings-group">
            <h3>📄 Documents</h3>

            {/* Upload Form */}
            <div className="upload-section" role="region" aria-label="Document upload">
              <label htmlFor="file-input" className="upload-label">
                Upload Document
              </label>
              <input
                ref={fileInputRef}
                id="file-input"
                type="file"
                onChange={handleFileSelect}
                accept=".pdf,.txt,.doc,.docx"
                className="sr-only"
                aria-label="Select a document file to upload (PDF or text)"
                aria-describedby="file-help"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="upload-btn"
                aria-label="Click to browse and upload a document"
              >
                Choose File
              </button>
              <p id="file-help" className="text-sm text-muted">
                Supported formats: PDF, TXT, DOC, DOCX (max 50MB)
              </p>
              {uploadError && (
                <div role="alert" className="upload-error">
                  {uploadError}
                </div>
              )}
            </div>

            <DocumentsList />
          </div>

          <div className="card-actions">
            <button
              onClick={() => router.push('/chat')}
              className="btn-primary"
              aria-label="Return to chat interface"
            >
              Back to Chat
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .page-container {
          min-h-screen;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 2rem;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          background: white;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .page-header h1 {
          margin: 0;
          color: #333;
        }

        .logout-btn {
          padding: 0.75rem 1.5rem;
          background: #ff6b6b;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          transition: background 0.2s;
        }

        .logout-btn:hover {
          background: #ff5252;
        }

        .logout-btn:focus-visible {
          outline: 2px solid #667eea;
          outline-offset: 2px;
        }

        .page-content {
          max-width: 800px;
          margin: 0 auto;
        }

        .card {
          background: white;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .card h2 {
          margin-top: 0;
          color: #333;
        }

        .settings-group {
          margin-bottom: 2rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid #e5e7eb;
        }

        .settings-group h3 {
          margin-top: 0;
          margin-bottom: 1rem;
          color: #333;
        }

        .settings-group p {
          margin: 0.5rem 0;
          color: #666;
        }

        .upload-section {
          margin-bottom: 2rem;
          padding: 1.5rem;
          background: #f9fafb;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }

        .upload-label {
          display: block;
          margin-bottom: 1rem;
          font-weight: 600;
          color: #333;
        }

        .upload-btn {
          padding: 0.75rem 1.5rem;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          transition: background 0.2s;
        }

        .upload-btn:hover {
          background: #5a67d8;
        }

        .upload-btn:focus-visible {
          outline: 2px solid #667eea;
          outline-offset: 2px;
        }

        .upload-error {
          margin-top: 0.75rem;
          padding: 0.75rem;
          background: #fee;
          color: #dc2626;
          border-radius: 4px;
          border-left: 4px solid #dc2626;
        }

        .text-sm {
          font-size: 0.875rem;
        }

        .text-muted {
          color: #6b7280;
        }

        .card-actions {
          display: flex;
          gap: 1rem;
          margin-top: 2rem;
          padding-top: 1.5rem;
          border-top: 1px solid #e5e7eb;
        }

        .btn-primary {
          padding: 0.75rem 1.5rem;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          transition: background 0.2s;
        }

        .btn-primary:hover {
          background: #5a67d8;
        }

        .btn-primary:focus-visible {
          outline: 2px solid #667eea;
          outline-offset: 2px;
        }

        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border-width: 0;
        }

                .settings-group {
          margin-bottom: 2rem;
          padding-bottom: 2rem;
          border-bottom: 1px solid #eee;
        }

        .settings-group h3 {
          margin-top: 0;
          color: #667eea;
        }

        .settings-group p {
          margin: 0.5rem 0;
          color: #666;
        }

        .card-actions {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          margin-top: 1.5rem;
        }

        .btn-primary {
          padding: 0.75rem 1.5rem;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          transition: all 0.2s;
        }

        .btn-primary:hover {
          background: #5568d3;
        }

      `}</style>
    </div>
  );
}
