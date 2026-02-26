'use client';

import { useState, useRef, useEffect } from 'react';
import './chat-input.css';

interface ChatInputProps {
    onSend: (message: string) => Promise<void>;
  isLoading: boolean;
}

export default function ChatInput({ onSend, isLoading }: ChatInputProps) {
  const [message, setMessage] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  return (
      <div className="chat-input-container">
          <form onSubmit={handleSubmit} className="chat-input-form">
              <div className="input-wrapper">
                  <textarea
                      ref={textareaRef}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSubmit(e);
                          }
                      }}
                      placeholder="Ask about Islam, Quran, Hadith, or Islamic knowledge..."
                      className="message-textarea"
                      rows={1}
                      disabled={isLoading}
                  />
                  <button
                      type="submit"
                      className="send-btn"
                      disabled={!message.trim() || isLoading}
                  >
                      {isLoading ? '⏳' : '➤'}
                  </button>
              </div>
          </form>
      </div>
  );
}
