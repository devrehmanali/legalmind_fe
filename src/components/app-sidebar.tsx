'use client';

import { useState, useEffect } from 'react';
import './app-sidebar.css';

interface AppSidebarProps {
  onLogout: () => void;
  onNavigateToChat: () => void;
}

export function AppSidebar({ onLogout, onNavigateToChat }: AppSidebarProps) {
  const [isDark, setIsDark] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Load user data from localStorage
    const userData = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }
  }, []);

  useEffect(() => {
    // Check saved theme preference or system preference
    const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('theme') : null;
    const prefersDark =
      typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
    const isDarkMode = savedTheme === 'dark' || (!savedTheme && prefersDark);

    setIsDark(isDarkMode);

    // Apply theme on mount
    if (isDarkMode && typeof document !== 'undefined') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);

    // Toggle dark class on document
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

  return (
    <div className="app-sidebar-container">
      {/* Header */}
      <div className="app-sidebar-header">
        <div className="app-sidebar-logo">
          <div className="logo-circle">
            <span>ع</span>
          </div>
          <div>
            <h2>Islamic AI</h2>
            <p>Your Learning Companion</p>
          </div>
        </div>

        <button onClick={onNavigateToChat} className="navigate-chat-btn">
          💬 Go to Chat
        </button>
      </div>

      {/* Navigation Menu */}
      <div className="app-sidebar-menu">
        <div className="menu-section">
          <h3 className="menu-title">Explore</h3>
          <p className="menu-description">Deepen your understanding of Islamic knowledge through various resources.</p>
        </div>
      </div>

      {/* Footer */}
      <div className="app-sidebar-footer">
        <div className="user-dropdown">
          <button className="user-info-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
            <div className="user-avatar">{user?.full_name?.charAt(0).toUpperCase() || 'U'}</div>
            <span className="user-name">{user?.full_name || 'User'}</span>
            <span className={`dropdown-arrow ${dropdownOpen ? 'open' : ''}`}>▼</span>
          </button>

          {dropdownOpen && (
            <div className="dropdown-menu">
              <button onClick={toggleTheme} className="theme-btn">
                {isDark ? '☀️' : '🌙'} {isDark ? 'Light' : 'Dark'}
              </button>
              <button onClick={onLogout} className="sidebar-logout-btn">
                🚪 Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
