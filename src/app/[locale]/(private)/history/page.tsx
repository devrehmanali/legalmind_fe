'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function HistoryPage() {
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async (): Promise<void> => {
    await logout();
    router.push('/auth');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Search History</h1>
        <button
          onClick={handleLogout}
          className="logout-btn"
        >
          Logout
        </button>
      </div>

      <div className="page-content">
        <div className="card">
          <h2>📝 Your Search History</h2>
          <p>Your search history will appear here</p>
          <div className="card-actions">
            <button onClick={() => router.push('/chat')} className="btn-primary">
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
        }

        .logout-btn:hover {
          background: #ff5252;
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
