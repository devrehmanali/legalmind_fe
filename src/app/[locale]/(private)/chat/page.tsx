'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useSendMessage, useHealthCheck, useConversations, useCreateConversation, useAddMessage, useConversationDetail, useDeleteConversation } from '@/hooks/useApiQueries';
import apiService from '@/lib/api';
import type { ConversationMessage } from '@/lib/api';
import { createStreamProcessor } from '@/lib/utils';
import Sidebar from '@/components/shared/sidebar';
import ChatArea from '@/components/chat/chat-area';
import { ChatErrorBoundary } from '@/components/chat/chat-error-boundary';
import { CitationViewer } from '@/components/chat/citation-viewer';
import './chat.css';
import { useUiStore } from '@/store/useUiStore';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isError?: boolean;
}

export default function ChatPage() {
  const router = useRouter();
  const { logout } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const { chatSidebarOpen, toggleChatSidebar } = useUiStore();
  const [citationOpen, setCitationOpen] = useState(false);
  const [citationUrl, setCitationUrl] = useState<string | null>(null);
  const [citationPage, setCitationPage] = useState<number>(1);
  const [deepThinkingMode, setDeepThinkingMode] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const lastEnsuredHistoryIdRef = React.useRef<string | null>(null);

  // Query hooks
  const { data: healthStatus, status: healthStatus_status } = useHealthCheck();
  const { data: conversations } = useConversations();
  const createConversationMutation = useCreateConversation();
  const addMessageMutation = useAddMessage();
  const { data: conversationDetail, isLoading: isConversationLoading } = useConversationDetail(conversationId || '');

  const apiStatus = healthStatus_status === 'success' ? 'healthy' : healthStatus_status === 'error' ? 'offline' : 'checking';


  const handleSendMessage = useCallback(async (message: string): Promise<void> => {
    if (!message.trim()) return;

    const getErrorMessage = (err: unknown): string => {
      if (err instanceof Error) return err.message;
      return 'Unknown error';
    };

    const userMessage: ChatMessage = {
      role: 'user',
      content: message,
      id: Date.now().toString(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);

    let activeConversationId = conversationId;
    let assistantContent = '';

    const updateConversationIdFromStream = (value: string) => {
      if (!value) return;
      if (value === activeConversationId) return;
      activeConversationId = value;
      setConversationId(value);
    };

    const ensureHistoryConversation = async (id: string, title: string) => {
      if (!id || lastEnsuredHistoryIdRef.current === id) return;
      try {
        await createConversationMutation.mutateAsync({
          conversation_id: id,
          title,
        });
        lastEnsuredHistoryIdRef.current = id;
        console.log('[Chat] History conversation ensured:', id);
      } catch (e) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        if (errorMsg.includes('409') || errorMsg.includes('Conflict')) {
          lastEnsuredHistoryIdRef.current = id;
          console.log('[Chat] History conversation already exists:', id);
          return;
        }
        console.error('[Chat] Error ensuring history conversation:', e);
      }
    };

    // Create stream processor with conversation ID callback
    const { consumeStreamChunk, flushPendingText } = createStreamProcessor(updateConversationIdFromStream);

    try {
      setIsStreaming(true);
      const mode = deepThinkingMode ? 'deep' : 'simple';

      // Create assistant message that will be updated with streamed chunks
      const assistantMessageId = (Date.now() + 1).toString();
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: '',
        id: assistantMessageId,
        timestamp: new Date(),
      };

      // Add empty assistant message to start streaming into
      setMessages(prev => [...prev, assistantMessage]);

      // Stream the response with real-time updates
      await apiService.streamMessage({
        message,
        mode,
        conversationId,
        history: messages,
      }, (chunk) => {
        const chunkText = consumeStreamChunk(chunk);
        if (!chunkText) return;

        assistantContent += chunkText;
        // Update the message in real-time as chunks arrive
        setMessages(prev => {
          const updated = [...prev];
          const messageIndex = updated.findIndex(m => m.id === assistantMessageId);
          if (messageIndex !== -1) {
            updated[messageIndex] = {
              ...updated[messageIndex],
              content: assistantContent,
            };
          }
          return updated;
        });
      });

      const trailingText = flushPendingText();
      if (trailingText) {
        assistantContent += trailingText;
        setMessages(prev => {
          const updated = [...prev];
          const messageIndex = updated.findIndex(m => m.id === assistantMessageId);
          if (messageIndex !== -1) {
            updated[messageIndex] = {
              ...updated[messageIndex],
              content: assistantContent,
            };
          }
          return updated;
        });
      }

      // After streaming completes, handle conversation creation if one wasn't provided by stream
      if (!activeConversationId) {
        const fallbackId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : Date.now().toString();
        activeConversationId = fallbackId;
        setConversationId(activeConversationId);
      }

      await ensureHistoryConversation(activeConversationId, message.substring(0, 50));

      // Save user message to conversation history
      if (activeConversationId) {
        try {
          await addMessageMutation.mutateAsync({
            conversationId: activeConversationId,
            role: 'user',
            content: message,
          });
          console.log('[Chat] User message saved to history');
        } catch (e) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          // Only log non-404 errors to console (404 means endpoint doesn't exist on backend)
          if (!errorMsg.includes('404') && !errorMsg.includes('Not Found')) {
            console.error('[Chat] Error saving user message to history:', e);
          } else {
            console.warn('[Chat] History endpoint not available on backend (404). Messages will not be saved to history.');
          }
        }
      }

      // Save assistant message to conversation history
      if (activeConversationId && assistantContent) {
        try {
          await addMessageMutation.mutateAsync({
            conversationId: activeConversationId,
            role: 'assistant',
            content: assistantContent,
          });
          console.log('[Chat] Assistant message saved to history');
        } catch (e) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          // Only log non-404 errors to console (404 means endpoint doesn't exist on backend)
          if (!errorMsg.includes('404') && !errorMsg.includes('Not Found')) {
            console.error('[Chat] Error saving assistant message to history:', e);
          } else {
            console.warn('[Chat] History endpoint not available on backend (404). Messages will not be saved to history.');
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: `❌ Error: Unable to connect to the LegalMind backend. Please ensure the server is running.\n\nDetails: ${getErrorMessage(error)}`,
        id: (Date.now() + 1).toString(),
        timestamp: new Date(),
        isError: true,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsStreaming(false);
    }
  }, [conversationId, deepThinkingMode, messages, createConversationMutation, addMessageMutation]);

  React.useEffect(() => {
    // Only load conversation when explicitly selected by user, not when streaming
    if (isStreaming) return;

    // Only load if conversationDetail has data AND we have more than 1 message (avoid overwriting single user message)
    if (conversationDetail && conversationDetail.messages && conversationDetail.messages.length > 0) {
      const formattedMessages = conversationDetail.messages.map((msg: ConversationMessage) => ({
        id: msg.id || Date.now().toString(),
        role: msg.role,
        content: msg.content,
        timestamp: msg.createdAt ? new Date(msg.createdAt) : new Date(),
        isError: false,
      }));

      // Only update if the message IDs are different (i.e., we're loading a different conversation)
      if (JSON.stringify(formattedMessages.map(m => m.id)) !== JSON.stringify(messages.map(m => m.id))) {
        setMessages(formattedMessages);
      }
    }
  }, [conversationDetail, isStreaming]);

  const handleSelectConversation = (id: string): void => {
    setConversationId(id);
    useUiStore.getState().setChatSidebarOpen(false);
    // Load conversation messages would happen via useConversationDetail hook in ChatSidebar
  };

  const handleNewConversation = (): void => {
    setMessages([]);
    setConversationId(null);
    useUiStore.getState().setChatSidebarOpen(false);
  };

  const deleteConversationMutation = useDeleteConversation();

  const handleDeleteConversation = async (id: string): Promise<void> => {
    try {
      await deleteConversationMutation.mutateAsync(id);
    } catch (error) {
      console.error('Error deleting conversation:', error);
      throw error;
    }
  };

  const handleLogout = (): void => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async (): Promise<void> => {
    setShowLogoutConfirm(false);
    await logout();
    router.push('/auth');
  };

  // Handle Escape key to close logout modal
  useEffect(() => {
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showLogoutConfirm) {
        setShowLogoutConfirm(false);
      }
    };

    if (showLogoutConfirm) {
      window.addEventListener('keydown', handleEscapeKey);
      return () => window.removeEventListener('keydown', handleEscapeKey);
    }
  }, [showLogoutConfirm]);


  const handleCitationClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'A' && target.hasAttribute('href')) {
      const href = target.getAttribute('href')!;
      // Expected format: #page=5 or fileUrl#page=5
      if (href.includes('#page=')) {
        e.preventDefault();
        const parts = href.split('#page=');
        let fileUrl = parts[0] || citationUrl;
        const page = parseInt(parts[1], 10);

        // Mock document URL if empty
        if (!fileUrl || fileUrl.startsWith('#')) {
          fileUrl = 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf';
        }

        setCitationUrl(fileUrl);
        setCitationPage(isNaN(page) ? 1 : page);
        if (!citationOpen) setCitationOpen(true);
      }
    }
  }, [citationUrl, citationOpen]);

  return (
    <div className="chat-container">
      {chatSidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => useUiStore.getState().setChatSidebarOpen(false)}
        />
      )}

      <div className={`chat-sidebar ${chatSidebarOpen ? 'open' : ''}`}>
        <Sidebar
          conversations={conversations || []}
          isLoading={false}
          currentItemId={conversationId}
          onSelectConversation={handleSelectConversation}
          onNewItem={handleNewConversation}
          onLogout={handleLogout}
          onDelete={handleDeleteConversation}
          newItemButtonLabel="+ New Conversation"
          emptyStateText="No conversations yet"
          emptyStateHint="Start a new chat to begin"
          deleteConfirmMessage="Are you sure you want to delete this conversation?"
          queryKey={['conversations']}
        />
      </div>

      <div className="chat-main" onClick={handleCitationClick}>
        <div className="chat-header">
          <div className="header-left">
            <button
              className="menu-btn"
              onClick={toggleChatSidebar}
              aria-label="Toggle conversations sidebar"
            >
              ☰
            </button>
            <h1>LegalMind Chat</h1>
            <span className={`api-status ${apiStatus}`} title={`API Status: ${apiStatus}`}>
              {apiStatus === 'healthy' && '🟢'}
              {apiStatus === 'offline' && '🔴'}
              {apiStatus === 'checking' && '🟡'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              className={`deep-thinking-toggle ${deepThinkingMode ? 'active' : ''}`}
              onClick={() => setDeepThinkingMode(!deepThinkingMode)}
              title={deepThinkingMode ? 'Deep Research Mode: ON (1-3 min responses)' : 'Simple Mode: ON (30-60 sec responses)'}
            >
              <span>{deepThinkingMode ? '🔬 Deep Research' : '⚡ Simple Mode'}</span>
              <div className="toggle-switch"></div>
            </button>
            <button
              className="px-2 py-1 rounded bg-muted text-muted-foreground text-sm hover:bg-muted/90"
              onClick={() => setCitationOpen(!citationOpen)}
            >
              {citationOpen ? 'Hide Sources' : 'Show Sources'}
            </button>
          </div>
        </div>

        {apiStatus === 'offline' && (
          <div className="api-warning">
            ⚠️ Backend API is offline. Please start the server: <code>cd backend && python main.py</code>
          </div>
        )}

        <ChatErrorBoundary>
          <ChatArea
            messages={messages}
            isLoading={isStreaming || isConversationLoading}
            onSendMessage={handleSendMessage}
            deepThinkingMode={deepThinkingMode}
            selectedMode={deepThinkingMode ? 'deep' : 'simple'}
            onStop={() => setIsStreaming(false)}
          />
        </ChatErrorBoundary>
      </div> {/* close chat-main container */}

      {/* citation panel */}
      <div className={`citation-panel ${citationOpen ? 'flex' : 'hidden'} lg:flex w-1/3 flex-col border-l border-border bg-card`}>
        {citationOpen && (
          <CitationViewer citationUrl={citationUrl} page={citationPage} />
        )}
      </div>

      {showLogoutConfirm && (
        <div
          className="modal-overlay"
          onClick={() => setShowLogoutConfirm(false)}
          role="none"
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            aria-describedby="logout-modal-desc"
          >
            <h3 id="logout-modal-title">Confirm Logout</h3>
            <p id="logout-modal-desc">Are you sure you want to logout?</p>
            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setShowLogoutConfirm(false)}
                aria-label="Cancel logout"
              >
                Cancel
              </button>
              <button
                className="btn-confirm"
                onClick={confirmLogout}
                aria-label="Confirm logout"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
