'use client';

import { useState } from 'react';
import './chat-message.css';
import { MarkdownRenderer } from '../shared/markdown-renderer';

interface ChatMessageProps {
  role: 'user' | 'assistant';
    content: string;
  deepThinking?: boolean;
  isError?: boolean;
}

export default function ChatMessage({ role, content, deepThinking, isError }: ChatMessageProps) {
    const [copied, setCopied] = useState(false);
    const isUser = role === 'user';

    const copyToClipboard = async () => {
        await navigator.clipboard.writeText(content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

  return (
      <div className={`chat-message ${isUser ? 'user' : 'assistant'} ${deepThinking ? 'deep-thinking' : ''} ${isError ? 'error' : ''}`}>
      <div className="message-avatar">
              {isUser ? <span aria-label="User message">U</span> : <span aria-label="Assistant message">⚖</span>}
      </div>

      <div className="message-content">
              <div className="message-header">
                  <span className="message-sender">
                      {isUser ? 'You' : 'LegalMind'}
                  </span>
                  {deepThinking && (
                      <span className="deep-thinking-badge" aria-label="Deep thinking mode active">🧠 Deep Thinking</span>
                  )}
                  {isError && (
                      <span className="error-badge" aria-label="Error occurred">⚠️ Error</span>
                  )}
              </div>

        <div className="message-text">
                  {content.split('\n').map((paragraph, index) => (
                      <MarkdownRenderer key={index} content={paragraph || '\u00A0'} />
                  ))}
        </div>

              {!isUser && (
                  <div className="message-actions">
                      <button
                          onClick={copyToClipboard}
                          className="action-btn"
                          title="Copy message to clipboard"
                          aria-label={copied ? 'Message copied to clipboard' : 'Copy message to clipboard'}
                      >
                          {copied ? '✓' : '📋'}
                      </button>
                  </div>
              )}
      </div>
    </div>
  );
}
