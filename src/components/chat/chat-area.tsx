'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import ChatMessage from './chat-message';
import ChatInput from './chat-input';
import './chat-area.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: Date;
  deepThinking?: boolean;
  isError?: boolean;
}

interface ChatAreaProps {
  messages: Message[];
  isLoading: boolean;
    onSendMessage: (message: string) => Promise<void>;
  deepThinkingMode: boolean;
  selectedMode: string;
}

export default function ChatArea({ messages, isLoading, onSendMessage, deepThinkingMode, selectedMode }: ChatAreaProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const isEmpty = messages.length === 0;

  return (
    <div className="chat-area-container">
      <div className="messages-container" ref={scrollRef}>
        {isEmpty ? (
          <div className="welcome-screen">
            <div className="welcome-content">
              <div className="welcome-icon">
                <span>ع</span>
              </div>
              <h2>As-salamu alaykum</h2>
              <p>Welcome to Islamic AI - Your companion for learning about Islam</p>

              <div className="suggested-questions">
                <h3>Explore Islamic Knowledge:</h3>
                <div className="question-cards">
                  <button
                    className="question-card"
                                      onClick={() => router.push('/quran')}
                  >
                    <span className="question-icon">📖</span>
                    <span>Quran & Tafsir</span>
                  </button>
                  <button
                    className="question-card"
                                      onClick={() => router.push('/hadith')}
                  >
                    <span className="question-icon">📚</span>
                    <span>Hadith Search</span>
                  </button>
                  <button
                    className="question-card"
                    onClick={() => onSendMessage('How can I improve my daily prayers?')}
                  >
                    <span className="question-icon">💡</span>
                    <span>Islamic Learning</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                role={message.role}
                content={message.content}
                deepThinking={message.deepThinking}
                isError={message.isError}
              />
            ))}
            {isLoading && (
              <div className={`loading-indicator ${deepThinkingMode ? 'deep-thinking' : ''}`}>
                {deepThinkingMode ? (
                  <div className="deep-thinking-loader">
                    <div className="brain-icon">🧠</div>
                    <div className="thinking-text">Deep thinking in progress...</div>
                    <div className="thinking-waves">
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                ) : (
                  <div className="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <ChatInput onSend={onSendMessage} isLoading={isLoading} />
    </div>
  );
}
