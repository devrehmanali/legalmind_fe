'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { List, type RowComponentProps } from 'react-window';
import ChatMessage from './chat-message';
import ChatInput from './chat-input';
import './chat-area.css';

// ============================================================================
// Types
// ============================================================================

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
  onStop?: () => void;
}

interface RowProps {
  messages: Message[];
  isLoading: boolean;
  deepThinkingMode: boolean;
}

interface ScrollEvent {
  scrollDirection: 'forward' | 'backward';
  scrollOffset: number;
  scrollUpdateWasRequested: boolean;
}

// React-window List instance type
type ListInstance = InstanceType<typeof List>;

// ============================================================================
// Constants
// ============================================================================

const MESSAGE_ITEM_HEIGHT = 120; // Average estimated height for virtualization
const SCROLL_THRESHOLD = 50; // Pixels from bottom to consider "at bottom"
const DEBOUNCE_DELAY = 0; // Minimal delay for auto-scroll

// ============================================================================
// Main Component
// ============================================================================

export default function ChatArea({
  messages,
  isLoading,
  onSendMessage,
  deepThinkingMode,
  selectedMode,
  onStop,
}: ChatAreaProps) {
  const router = useRouter();
  const listRef = useRef<ListInstance>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const announcementRef = useRef<HTMLDivElement>(null);

  // State management
  const [scrolledToBottom, setScrolledToBottom] = useState(true);
  const [containerHeight, setContainerHeight] = useState(0);
  const previousMessageCountRef = useRef(0);

  // ============================================================================
  // Effects: Setup and Cleanup
  // ============================================================================

  /**
   * Initialize container height and setup resize observer
   */
  useEffect(() => {
    if (!containerRef.current) return;

    const updateHeight = (): void => {
      if (containerRef.current) {
        setContainerHeight(containerRef.current.clientHeight);
      }
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  /**
   * Cleanup timeout on unmount
   */
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current !== null) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // ============================================================================
  // Scroll Handlers
  // ============================================================================

  /**
   * Handle scroll events from the virtualized list
   * Determines if user is scrolled to the bottom
   */
  const handleScroll = useCallback(
    (props: ScrollEvent): void => {
      const { scrollDirection, scrollOffset, scrollUpdateWasRequested } = props;

      // Estimate if user is at bottom
      // In react-window v2, we calculate based on scroll offset and container size
      const estimatedTotalHeight = (messages.length + (isLoading ? 1 : 0)) * MESSAGE_ITEM_HEIGHT;
      const isAtBottom = scrollOffset + containerHeight >= estimatedTotalHeight - SCROLL_THRESHOLD;

      setScrolledToBottom(isAtBottom);
    },
    [containerHeight, messages.length, isLoading]
  );

  /**
   * Auto-scroll to bottom when new messages arrive
   */
  useEffect(() => {
    if (!scrolledToBottom) return;

    if (scrollTimeoutRef.current !== null) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      if (listRef.current) {
        const lastItemIndex = Math.max(0, messages.length - 1);
        listRef.current.scrollToItem(lastItemIndex, 'end');
      }
    }, DEBOUNCE_DELAY);

    previousMessageCountRef.current = messages.length;

    return () => {
      if (scrollTimeoutRef.current !== null) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [messages, scrolledToBottom]);

  /**
   * Auto-scroll when loading state changes (for typing indicator)
   */
  useEffect(() => {
    if (!isLoading || !scrolledToBottom || !listRef.current) return;

    if (scrollTimeoutRef.current !== null) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      if (listRef.current) {
        const typingIndicatorIndex = messages.length;
        listRef.current.scrollToItem(typingIndicatorIndex, 'end');
      }
    }, 50);

    return () => {
      if (scrollTimeoutRef.current !== null) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [isLoading, messages.length, scrolledToBottom]);

  // ============================================================================
  // Row Component (Virtualized List Item)
  // ============================================================================

  /**
   * Renderer for each row in the virtualized list
   * Handles both message items and loading indicator
   */
  const rowComponent = ({
    index,
    style,
    data,
  }: RowComponentProps<RowProps>): React.ReactElement => {
    const { messages: messageList, isLoading: loading, deepThinkingMode: isDeepThinking } = data;
    const isLoadingIndicator = index === messageList.length && loading;

    if (isLoadingIndicator) {
      return (
        <div
          style={style}
          className={`loading-indicator ${isDeepThinking ? 'deep-thinking' : ''}`}
          role="status"
          aria-label="Loading message"
        >
          {isDeepThinking ? (
            <div className="deep-thinking-loader">
              <div className="brain-icon" aria-hidden="true">
                🧠
              </div>
              <div className="thinking-text">Deep thinking in progress...</div>
              <div className="thinking-waves" aria-hidden="true">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          ) : (
              <div className="typing-dots" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </div>
          )}
        </div>
      );
    }

    const message = messageList[index];

    if (!message) {
      return <div style={style}></div>;
    }

    return (
      <div style={style} key={message.id}>
        <ChatMessage
          role={message.role}
          content={message.content}
          deepThinking={message.deepThinking}
          isError={message.isError}
        />
      </div>
    );
  };

  // ============================================================================
  // Computed Values
  // ============================================================================

  const isEmpty = messages.length === 0;
  const itemCount = messages.length + (isLoading ? 1 : 0);

  // Props object for the row component
  const rowProps: RowProps = {
    messages,
    isLoading,
    deepThinkingMode,
  };

  // ============================================================================
  // Announce streaming status changes
  // ============================================================================

  useEffect(() => {
    if (!announcementRef.current) return;

    if (isLoading) {
      announcementRef.current.textContent = deepThinkingMode
        ? 'Assistant is thinking deeply, please wait...'
        : 'Assistant is responding...';
    } else if (messages.length > 0 && messages[messages.length - 1].role === 'assistant') {
      announcementRef.current.textContent = 'Response completed';
    }
  }, [isLoading, deepThinkingMode, messages]);

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <div className="chat-area-container">
      {/* Accessibility: ARIA live region for streaming status announcements */}
      <div
        ref={announcementRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        role="status"
      />

      <div className="messages-container" ref={containerRef}>
        {isEmpty ? (
          <div className="welcome-screen">
            <div className="welcome-content">
              <div className="welcome-icon">
                <span>⚖</span>
              </div>
              <h2>Welcome</h2>
              <p>Welcome to LegalMind - Your companion for legal research</p>

              <div className="suggested-questions">
                <h3>Get Started with Chat:</h3>
                <div className="question-cards">
                  <button
                    className="question-card"
                    onClick={() => onSendMessage('How can I improve my daily prayers?')}
                    type="button"
                    aria-label="Ask about improving daily prayers"
                  >
                    <span className="question-icon" aria-hidden="true">
                      💡
                    </span>
                    <span>Legal Research</span>
                  </button>
                  <button
                    className="question-card"
                    onClick={() => onSendMessage('What is the significance of daily charity?')}
                    type="button"
                    aria-label="Ask about the significance of daily charity"
                  >
                    <span className="question-icon" aria-hidden="true">
                      🌙
                    </span>
                    <span>General Guidance</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : containerHeight > 0 ? (
          <List
            ref={listRef}
            height={containerHeight}
            itemCount={itemCount}
            itemSize={MESSAGE_ITEM_HEIGHT}
            width="100%"
            onScroll={handleScroll}
            itemData={rowProps}
            rowComponent={rowComponent}
          />
        ) : null}
      </div>

      <ChatInput onSend={onSendMessage} isLoading={isLoading} onStop={onStop} />
    </div>
  );
}