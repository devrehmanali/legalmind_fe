'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useSaveQuranSearch, useQuranSearchHistory, useDeleteConversation, useConversationDetail } from '@/hooks/useApiQueries';
import apiService from '@/lib/api';
import { createStreamProcessor } from '@/lib/utils';
import Sidebar from '@/components/shared/sidebar';
import './quran.css';
import { MarkdownRenderer } from '@/components/shared/markdown-renderer';

export default function QuranSearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { logout } = useAuth();
  const mode = searchParams.get('mode') || 'simple';

  const [query, setQuery] = useState('');
  const [surah, setSurah] = useState('');
  const [ayah, setAyah] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [displayedResult, setDisplayedResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Query hooks
  const saveSearchMutation = useSaveQuranSearch();
  const { data: quranHistory = [], isLoading: isHistoryLoading } = useQuranSearchHistory();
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

    setIsLoading(true);
    setError(null);
    setDisplayedResult('');

    try {
      let streamedContent = '';

      // Create stream processor to parse JSON chunks
      const { consumeStreamChunk, flushPendingText } = createStreamProcessor();

      // Stream the Quran query response
      await apiService.streamQueryQuran(
        query,
        surah ? parseInt(surah) : null,
        ayah ? parseInt(ayah) : null,
        null, // scholars
        (chunk) => {
          const chunkText = consumeStreamChunk(chunk);
          if (!chunkText) return;

          streamedContent += chunkText;
          setDisplayedResult(streamedContent);
        }
      );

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
            surah: surah ? parseInt(surah) : null,
            ayah: ayah ? parseInt(ayah) : null,
          });
        } catch (saveError) {
          console.error('Failed to save search to history:', saveError);
        }
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to query Quran';
      setError(errorMsg);
      console.error('Quran search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectHistory = (historyId: string): void => {
    setSelectedHistoryId(historyId);
    // Find the history item and populate form with previous search
    const historyItem = quranHistory.find(item => item.conversation_id === historyId);
    if (historyItem) {
      // Extract query from the title (you may need to parse it differently based on your backend)
      setQuery(historyItem.title);
      setSidebarOpen(false);
    }
  };

  const handleNewSearch = (): void => {
    setQuery('');
    setSurah('');
    setAyah('');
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
      const assistantMessage = conversationDetail.messages.find(msg => msg.role === 'assistant');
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
    <div className="quran-search-page">
      {/* Overlay for mobile sidebar */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <div className={`chat-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <Sidebar
          conversations={quranHistory}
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
          queryKey={['quran-search-history']}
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
            <h1>📖 Quran Tafsir Search</h1>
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
                  placeholder="Enter your question about the Quran..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="query-input"
                />
              </div>

              <div className="form-row inline">
                <input
                  type="number"
                  placeholder="Surah # (1-114)"
                  value={surah}
                  onChange={(e) => setSurah(e.target.value)}
                  min="1"
                  max="114"
                  className="number-input"
                />
                <input
                  type="number"
                  placeholder="Ayah #"
                  value={ayah}
                  onChange={(e) => setAyah(e.target.value)}
                  min="1"
                  className="number-input"
                />
                <button type="submit" disabled={isLoading} className="search-button">
                  {isLoading ? 'Searching...' : '🔍 Search'}
                </button>
              </div>
            </form>

            {error && <div className="error-message">❌ {error}</div>}

            {isLoading && (
              <div className="loading-indicator">
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <p>Searching Quran Tafsir...</p>
              </div>
            )}

            {displayedResult && (
              <div className="response-container">
                <div className="response-header">
                  <h3>📖 Tafsir Results</h3>
                  {surah && ayah && <span className="verse-ref">Surah {surah}:{ayah}</span>}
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
