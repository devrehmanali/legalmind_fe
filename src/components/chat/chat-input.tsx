'use client';

import { useState, useRef, useEffect } from 'react';
import { useStreamingStore } from '@/store/useStreamingStore';
import './chat-input.css';

interface ChatInputProps {
    onSend: (message: string) => Promise<void>;
  isLoading: boolean;
    onStop?: () => void;
}

export default function ChatInput({ onSend, isLoading, onStop }: ChatInputProps) {
  const [message, setMessage] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const { cancelStream } = useStreamingStore();

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
        }
    }, [message]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
        onSend(message.trim());
      setMessage('');
    }
  };

    const handleStop = () => {
        cancelStream();
        onStop?.();
    };

    // Handle Escape key in textarea to clear the message, not stop generation
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e as any);
        }
        // Note: Escape key in textarea is left to clear message, not preventDefault
    };

  return (
      <div className="chat-input-container">
          <form onSubmit={handleSubmit} className="chat-input-form">
              <div className="input-wrapper">
                  <textarea
                      ref={textareaRef}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask about legal matters..."
                      className="message-textarea"
                      rows={1}
                      disabled={isLoading}
                      aria-label="Message input"
                      aria-describedby="submit-hint"
                  />
                  {isLoading ? (
                      <button
                          type="button"
                          className="stop-btn"
                          onClick={handleStop}
                          title="Stop generating response"
                          aria-label="Stop generating response"
                      >
                          ⏹️
                      </button>
                  ) : (
                          <button
                              type="submit"
                              className="send-btn"
                              disabled={!message.trim() || isLoading}
                              title="Send message"
                              aria-label="Send message"
                          >
                              ➤
                          </button>
                  )}
              </div>
              <div id="submit-hint" className="sr-only">
                  Press Enter to send, Shift+Enter for new line
              </div>
          </form>
      </div>
  );
}
