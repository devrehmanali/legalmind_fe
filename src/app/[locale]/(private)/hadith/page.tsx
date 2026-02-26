'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  useSaveHadithSearch,
  useHadithSearchHistory,
  useDeleteConversation,
  useConversationDetail,
  useStreamHadithQuery
} from '@/hooks/useApiQueries';
import { createStreamProcessor } from '@/lib/utils';
import Sidebar from '@/components/shared/sidebar';
import './hadith-search.css';
import { MarkdownRenderer } from '@/components/shared/markdown-renderer';

export default function HadithSearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { logout } = useAuth();
  const mode = searchParams.get('mode') || 'simple';

  const [query, setQuery] = useState('');
  const [narrator, setNarrator] = useState('');
  const [topic, setTopic] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [displayedResult, setDisplayedResult] = useState<string | null>(null);

  // TanStack Query hooks for API integrations
  const streamHadithMutation = useStreamHadithQuery();
  const saveSearchMutation = useSaveHadithSearch();
  const { data: hadithHistory = [], isLoading: isHistoryLoading } = useHadithSearchHistory();
  const deleteConversationMutation = useDeleteConversation();
  const { data: conversationDetail } = useConversationDetail(selectedHistoryId || '');

  const handleLogout = (): void => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async (): Promise<void> => {
    setShowLogoutConfirm(false);
    await logout();
    router.push('/auth');
  };

  const handleSearch = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!query.trim()) return;

    setDisplayedResult('');

    try {
      let streamedContent = '';

      // Create stream processor to parse SSE format (data: {...}) chunks
      const { consumeStreamChunk, flushPendingText } = createStreamProcessor();

      // Use TanStack Query mutation for streaming
      await streamHadithMutation.mutateAsync({
        query,
        narrator: narrator || null,
        topic: topic || null,
        onChunk: (chunk) => {
          // Parse SSE format chunks (data: {"type": "content", ...})
          const chunkText = consumeStreamChunk(chunk);
          if (!chunkText) return;

          streamedContent += chunkText;
          setDisplayedResult(streamedContent);
        }
      });

      // Flush any remaining pending text
      const remaining = flushPendingText();
      if (remaining) {
        streamedContent += remaining;
        setDisplayedResult(streamedContent);
      }

      // Save search to history after streaming completes
      if (streamedContent) {
        try {
          await saveSearchMutation.mutateAsync({
            query,
            result: streamedContent,
            narrator: narrator || null,
            topic: topic || null,
          });
        } catch (saveError) {
          console.error('Failed to save search to history:', saveError);
        }
      }
    } catch (err) {
      console.error('Hadith search error:', err);
    }
  };

  const handleSelectHistory = (historyId: string): void => {
    setSelectedHistoryId(historyId);
    // Find the history item and populate form with previous search
    const historyItem = hadithHistory.find(item => item.conversation_id === historyId);
    if (historyItem) {
      // Extract query from the title (you may need to parse it differently based on your backend)
      setQuery(historyItem.title);
      setSidebarOpen(false);
    }
  };

  const handleNewSearch = (): void => {
    setQuery('');
    setNarrator('');
    setTopic('');
    setSelectedHistoryId(null);
  };

  const handleDeleteHistory = async (historyId: string): Promise<void> => {
    try {
      await deleteConversationMutation.mutateAsync(historyId);
    } catch (error) {
      console.error('Error deleting history:', error);
      throw error;
    }
  };

  // Load conversation details when a history item is selected
  useEffect(() => {
    if (conversationDetail && conversationDetail.messages && selectedHistoryId) {
      // Find the assistant's response from the conversation messages
      const assistantMessage = conversationDetail.messages.find((msg) => msg.role === 'assistant');
      if (assistantMessage) {
        setDisplayedResult(assistantMessage.content);
      }

      // Optionally populate the search form with the conversation title
      setQuery(conversationDetail.title);
    } else if (!selectedHistoryId) {
      // Clear displayed result when starting a new search
      setDisplayedResult(null);
    }
  }, [conversationDetail, selectedHistoryId]);

  return (
    <div className="hadith-search-page">
      {/* Overlay for mobile sidebar */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <div className={`chat-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <Sidebar
          conversations={hadithHistory}
          isLoading={isHistoryLoading}
          currentItemId={selectedHistoryId}
          onSelectConversation={handleSelectHistory}
          onNewItem={handleNewSearch}
          onLogout={handleLogout}
          onDelete={handleDeleteHistory}
          newItemButtonLabel="+ New Search"
          emptyStateText="No searches yet"
          emptyStateHint="Start a new search to begin"
          deleteConfirmMessage="Are you sure you want to delete this search?"
          queryKey={['hadith-search-history']}
        />
      </div>

      {/* Main Content */}
      <div className="search-main">
        {/* Header */}
        <div className="search-header">
          <div className="header-left">
            <button className="menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
              ☰
            </button>
            <h1>📚 Hadith Search</h1>
            <div className="mode-badge">{mode === 'deep' ? '🔬 Deep Research' : '⚡ Simple'}</div>
          </div>
        </div>

        {/* Search Area */}
        <div className="search-content">
          <div className="search-form-container">
            <form onSubmit={handleSearch} className="search-form">
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Enter your question about Hadith..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="query-input"
                />
              </div>

              <div className="form-row inline">
                <input
                  type="text"
                  placeholder="Narrator (optional)"
                  value={narrator}
                  onChange={(e) => setNarrator(e.target.value)}
                  className="filter-input"
                />
                <input
                  type="text"
                  placeholder="Topic (optional)"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="filter-input"
                />
                <button type="submit" disabled={streamHadithMutation.isPending} className="search-button">
                  {streamHadithMutation.isPending ? 'Searching...' : '🔍 Search'}
                </button>
              </div>
            </form>

            {streamHadithMutation.error && (
              <div className="error-message">
                ❌ {streamHadithMutation.error.message}
              </div>
            )}

            {streamHadithMutation.isPending && (
              <div className="loading-indicator">
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <p>Searching Hadith...</p>
              </div>
            )}

            {displayedResult && (
              <div className="response-container">
                <div className="response-header">
                  <h3>📚 Hadith Results</h3>
                  <div className="filters-used">
                    {narrator && <span className="filter-tag">👤 {narrator}</span>}
                    {topic && <span className="filter-tag">🏷️ {topic}</span>}
                  </div>
                </div>
                <div className="response-content">
                  <MarkdownRenderer
                    content={displayedResult || ''}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm Logout</h3>
            <p>Are you sure you want to logout?</p>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowLogoutConfirm(false)}>
                Cancel
              </button>
              <button className="btn-confirm" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
