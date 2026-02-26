'use client';

import { useState, useEffect } from 'react';
import { Conversation } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import './sidebar.css';

interface SidebarProps {
  conversations: Conversation[];
  isLoading: boolean;
  currentItemId: string | null;
  onSelectConversation: (id: string) => void;
  onNewItem: () => void;
  onLogout: () => void;
  onDelete: (id: string) => Promise<void>;
  newItemButtonLabel?: string;
  emptyStateText?: string;
  emptyStateHint?: string;
  deleteConfirmMessage?: string;
  queryKey: string[];
}

export default function Sidebar({
  conversations,
  isLoading,
  currentItemId,
  onSelectConversation,
  onNewItem,
  onLogout,
  onDelete,
  newItemButtonLabel = '+ New Conversation',
  emptyStateText = 'No conversations yet',
  emptyStateHint = 'Start a new chat to begin',
  deleteConfirmMessage = 'Are you sure you want to delete this conversation?',
  queryKey,
}: SidebarProps) {
  const queryClient = useQueryClient();
  const [isDark, setIsDark] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userData = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }

    const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('theme') : null;
    const prefersDark =
      typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
    const isDarkMode = savedTheme === 'dark' || (!savedTheme && prefersDark);

    setIsDark(isDarkMode);
    if (isDarkMode && typeof document !== 'undefined') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const deleteConversation = async (id: string, e: React.MouseEvent): Promise<void> => {
    e.stopPropagation();

    if (typeof window !== 'undefined' && !window.confirm(deleteConfirmMessage)) {
      return;
    }

    try {
      await onDelete(id);

      // Invalidate conversations query to refetch
      queryClient.invalidateQueries({ queryKey });

      if (currentItemId === id) {
        onNewItem();
      }
    } catch (error) {
      console.error('Error deleting item:', error);
      if (typeof window !== 'undefined') {
        alert('Failed to delete item. Please try again.');
      }
    }
  };

  const toggleTheme = (): void => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);

    if (typeof document !== 'undefined') {
      if (newIsDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="sidebar-container">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-circle">
            <span>ع</span>
          </div>
          <div>
            <h2>Islamic AI</h2>
            <p>Your Learning Companion</p>
          </div>
        </div>

        <button onClick={onNewItem} className="new-chat-btn">
          {newItemButtonLabel}
        </button>
      </div>

      <div className="conversations-list">
        {isLoading ? (
          <div className="loading-state">
            <p>Loading history...</p>
          </div>
        ) : conversations.length > 0 ? (
          conversations.map((conversation) => (
            <div
              key={conversation.conversation_id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectConversation(conversation.conversation_id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onSelectConversation(conversation.conversation_id);
                }
              }}
              className={`conversation-item ${
                currentItemId === conversation.conversation_id ? 'active' : ''
              }`}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div className="conversation-content">
                <p className="conversation-title">{conversation.title}</p>
                <p className="conversation-date">{formatDate(conversation.updated_at)}</p>
              </div>
              <button
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteConversation(conversation.conversation_id, e);
                }}
                aria-label="Delete item"
              >
                ×
              </button>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>{emptyStateText}</p>
            <p className="empty-hint">{emptyStateHint}</p>
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="user-dropdown">
          <button
            className="user-info-btn"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <div className="user-avatar">
              {user?.full_name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span className="user-name">{user?.full_name || 'User'}</span>
            <span className={`dropdown-arrow ${dropdownOpen ? 'open' : ''}`}>▼</span>
          </button>

          {dropdownOpen && (
            <div className="dropdown-menu">
              <button onClick={toggleTheme} className="theme-btn">
                {isDark ? '☀️' : '🌙'} {isDark ? 'Light' : 'Dark'}
              </button>
              {onLogout && (
                <button onClick={onLogout} className="sidebar-logout-btn">
                  🚪 Logout
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
