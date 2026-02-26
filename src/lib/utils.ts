import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Extracts text content from various streaming payload formats
 * Handles metadata, tool_use, and different response structures
 */
export function extractTextFromPayload(
  payload: unknown,
  onConversationId?: (id: string) => void
): string {
  if (!payload || typeof payload !== 'object') return '';
  const data = payload as Record<string, unknown>;

  if (typeof data.type === 'string') {
    if (data.type === 'metadata') {
      // Handle conversation ID from metadata
      if (onConversationId && typeof data.conversationId === 'string') {
        onConversationId(data.conversationId);
      }
      return '';
    }

    if (data.type === 'tool_use') {
      return '';
    }
  }

  if (typeof data.text === 'string') return data.text;
  if (typeof data.delta === 'string') return data.delta;
  if (typeof data.content === 'string') return data.content;
  if (typeof data.message === 'string') return data.message;

  if (Array.isArray(data.content)) {
    return data.content
      .map((item) => {
        if (!item || typeof item !== 'object') return '';
        const entry = item as Record<string, unknown>;
        if (entry.type && entry.type !== 'text') return '';
        return typeof entry.text === 'string' ? entry.text : '';
      })
      .join('');
  }

  if (Array.isArray(data.choices)) {
    return data.choices
      .map((choice) => {
        if (!choice || typeof choice !== 'object') return '';
        const c = choice as Record<string, unknown>;
        if (typeof c.text === 'string') return c.text;
        if (c.delta && typeof c.delta === 'object' && typeof (c.delta as Record<string, unknown>).content === 'string') {
          return (c.delta as Record<string, unknown>).content as string;
        }
        return '';
      })
      .join('');
  }

  return '';
}

/**
 * Parses a single SSE line to extract text content
 * Handles "data:" prefix and [DONE] markers
 */
export function parseLineToText(
  line: string,
  onConversationId?: (id: string) => void
): string {
  const trimmed = line.trim();
  if (!trimmed) return '';
  if (trimmed === '[DONE]') return '';

  const payloadText = trimmed.startsWith('data:')
    ? trimmed.slice(5).trim()
    : trimmed;

  if (!payloadText || payloadText === '[DONE]') return '';

  try {
    const parsed = JSON.parse(payloadText);
    return extractTextFromPayload(parsed, onConversationId);
  } catch {
    return payloadText;
  }
}

/**
 * Creates a stream chunk processor with internal buffer state
 * Returns functions to consume chunks and flush remaining buffer
 */
export function createStreamProcessor(onConversationId?: (id: string) => void) {
  let pendingChunkBuffer = '';

  const consumeStreamChunk = (chunk: string): string => {
    pendingChunkBuffer += chunk;
    let combinedText = '';
    const lines = pendingChunkBuffer.split(/\r?\n/);
    pendingChunkBuffer = lines.pop() ?? '';

    for (const line of lines) {
      combinedText += parseLineToText(line, onConversationId);
    }

    return combinedText;
  };

  const flushPendingText = (): string => {
    const remaining = pendingChunkBuffer;
    pendingChunkBuffer = '';
    return remaining ? parseLineToText(remaining, onConversationId) : '';
  };

  return {
    consumeStreamChunk,
    flushPendingText,
  };
}

