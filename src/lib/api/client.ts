/**
 * Enterprise-grade API client with:
 * - Exponential backoff retry (408, 5xx)
 * - Refresh token rotation on 401
 * - Global error handling
 * - Request deduplication
 * - Streaming support (SSE/chunked)
 * - Search endpoint debouncing
 * 
 * Authentication flow:
 * 1. All requests include HTTP-only cookies automatically (credentials: 'include')
 * 2. If request returns 401:
 *    - Call POST /auth/refresh to rotate tokens
 *    - Retry original request
 *    - If refresh fails, clear auth state and fail
 * 3. Prevents infinite refresh loops with refresh lock
 */

import { ApiException, API_ENDPOINTS } from "./endpoints";
import { env } from "../env";

interface ApiError extends Error {
  status: number;
  data?: unknown;
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

interface ApiClientConfig {
  baseUrl?: string;
  timeout?: number;
  retryConfig?: Partial<RetryConfig>;
  onUnauthorized?: () => void | Promise<void>;
}

// Request deduplication cache
const requestCache = new Map<string, Promise<unknown>>();

// Debounce cache for search endpoints
const debounceTimers = new Map<string, NodeJS.Timeout>();

// Refresh token lock - ensures only one refresh happens at a time
let refreshPromise: Promise<boolean> | null = null;

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 2,
};

class ApiClient {
  private baseUrl: string;
  private timeout: number;
  private retryConfig: RetryConfig;
  private onUnauthorized?: () => void | Promise<void>;

  constructor(config: ApiClientConfig = {}) {
    // Default to configured baseUrl or the app proxy URL (client always talks to proxy)
    this.baseUrl = config.baseUrl || env.proxyUrl;
    this.timeout = config.timeout || 3000000; // 5 minutes
    this.retryConfig = { ...DEFAULT_RETRY_CONFIG, ...config.retryConfig };
    this.onUnauthorized = config.onUnauthorized;
  }

  /**
   * Calculate exponential backoff delay
   */
  private calculateDelay(attempt: number): number {
    const delay = Math.min(
      this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffMultiplier, attempt),
      this.retryConfig.maxDelay
    );
    // Add jitter to prevent thundering herd
    return delay + Math.random() * 1000;
  }

  /**
   * Check if error is retryable
   */
  private isRetryable(status: number): boolean {
    return status === 408 || (status >= 500 && status <= 599);
  }

  /**
   * Get request headers (Content-Type only, no auth header)
   * 
   * Authentication is handled via HTTP-only cookies with credentials: 'include'
   * Never set Authorization header on the client - it defeats HTTP-only security
   */
  private getAuthHeaders(): Record<string, string> {
    return {
      "Content-Type": "application/json",
    };
  }

  /**
   * Get credentials config for fetch
   * 
   * Client-side: include credentials to send HTTP-only cookies
   * Server-side: fetch naturally includes cookies
   */
  private getClientRequestConfig(): Pick<RequestInit, 'credentials'> {
    if (typeof window !== "undefined") {
      // Browser environment - include cookies with request
      return { credentials: 'include' };
    }
    // Server environment - fetch naturally includes cookies
    return {};
  }

  /**
   * Main API request with retry logic
   * @param endpoint - API endpoint path or absolute URL
   * @param options - Fetch options, can include { isAbsolute: true } to use endpoint as-is
   */
  async request<T = unknown>(
    endpoint: string,
    options: RequestInit & { isAbsolute?: boolean; returnEnvelope?: boolean } = {}
  ): Promise<T> {
    const { isAbsolute, ...fetchOptions } = options;
    const returnEnvelope = (options as any).returnEnvelope === true;
    const url = isAbsolute ? endpoint : `${this.baseUrl}${endpoint}`;
    const cacheKey = `${fetchOptions.method || "GET"}:${url}`;

    // Skip cache for non-GET requests
    if ((fetchOptions.method || "GET") === "GET" && requestCache.has(cacheKey)) {
      return requestCache.get(cacheKey) as Promise<T>;
    }

    const requestPromise = this.executeWithRetry<T>(url, fetchOptions, 0, false, returnEnvelope);

    // Cache GET requests
    if ((fetchOptions.method || "GET") === "GET") {
      requestCache.set(cacheKey, requestPromise);
      requestPromise.catch(() => { }).finally(() => {
        // Clear cache after 5 minutes
        setTimeout(() => requestCache.delete(cacheKey), 1000 * 60 * 5);
      });
    }

    return requestPromise;
  }

  /**
   * Attempt to refresh authentication tokens
   * Uses a lock to prevent multiple simultaneous refresh attempts
   * Returns true if refresh succeeded, false if it failed
   */
  private async attemptRefresh(): Promise<boolean> {
    // If refresh already in progress, wait for it
    if (refreshPromise) {
      return refreshPromise;
    }

    // Create refresh promise and lock
    refreshPromise = (async () => {
      try {
        // Don't use this.request() to avoid infinite loops
        // Call refresh endpoint directly using canonical endpoint
        const refreshUrl = `${this.baseUrl}${API_ENDPOINTS.AUTH_REFRESH}`;
        console.debug(`[ApiClient] Attempting token refresh POST ${refreshUrl}`);
        const response = await fetch(refreshUrl, {
          method: 'POST',
          ...this.getClientRequestConfig(),
          headers: this.getAuthHeaders(),
        });

        if (response.ok) {
          // Refresh succeeded - cookies are now updated by backend
          return true;
        }

        // Refresh failed - clear auth state
        await this.onUnauthorized?.();
        return false;
      } catch (error) {
        // Network error during refresh - clear auth state
        console.error('Refresh token error:', error);
        await this.onUnauthorized?.();
        return false;
      } finally {
        // Release lock
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  }

  /**
   * Execute request with retry logic and automatic token refresh
   * 
   * Flow:
   * 1. Try original request
   * 2. If 401: attempt refresh, then retry original request
   * 3. If refresh fails or 401 persists: clear auth and throw
   * 4. Prevent infinite loops with refresh lock
   */
  private async executeWithRetry<T>(
    url: string,
    options: RequestInit,
    attempt: number = 0,
    hasRefreshed: boolean = false,
    returnEnvelope: boolean = false
  ): Promise<T> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const method = options.method || 'GET';
      const credentialsConfig = this.getClientRequestConfig();

      console.debug(`[ApiClient] ${method} ${url}`, {
        credentials: credentialsConfig.credentials,
        hasBody: !!options.body,
        bodyPreview: options.body ? String(options.body).slice(0, 100) : undefined
      });
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        // Include credentials (HTTP-only cookies) for authenticated requests
        ...credentialsConfig,
        headers: {
          ...this.getAuthHeaders(),
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        // Log success status with response preview
        const responseText = await response.text();
        console.debug(`[ApiClient] ✓ ${response.status} ${method} ${url}`, responseText.slice(0, 200));

        // Try to parse JSON response
        let parsed: any = null;
        try {
          parsed = responseText ? JSON.parse(responseText) : null;
        } catch (e) {
          // Not JSON - return raw text
          return (responseText as unknown) as T;
        }

        // If backend uses the new envelope format, handle it here
        if (parsed && typeof parsed === 'object' && Object.prototype.hasOwnProperty.call(parsed, 'success')) {
          if (parsed.success) {
            // Log requestId for correlation
            if (parsed.requestId) {
              console.debug(`[ApiClient] requestId=${parsed.requestId} ${method} ${url}`);
            }
            return (returnEnvelope ? parsed : parsed.data) as T;
          }

          // Backend returned an error envelope - normalize and throw
          const errObj = parsed.error || {};
          const apiErr = new ApiException(errObj.message || 'API Error', response.status, errObj.code, {
            details: errObj.details,
            requestId: parsed.requestId,
            raw: parsed,
          });
          throw apiErr;
        }

        // Not an envelope - return parsed JSON
        return parsed as T;
      }

      // Handle 401 Unauthorized - attempt token refresh
      if (response.status === 401) {
        const errorBody = await response.text();
        console.warn(`[ApiClient] ✗ 401 ${method} ${url} - attempting token refresh...`, errorBody.slice(0, 200));
        let parsedError: any = null;
        try {
          parsedError = errorBody ? JSON.parse(errorBody) : null;
        } catch { }
        // Prevent infinite refresh loops: only refresh once per request
        if (!hasRefreshed) {
          const refreshed = await this.attemptRefresh();
          if (refreshed) {
            // Refresh succeeded - retry original request
            console.log(`[ApiClient] Token refresh succeeded, retrying ${method} ${url.replace(this.baseUrl, '')}`);
            return this.executeWithRetry<T>(url, options, attempt, true);
          }
        }

        // Refresh failed or already attempted - dispatch event and throw auth error
        console.error(`[ApiClient] ✗ 401 error, refresh failed or already attempted. Body:`, errorBody);

        // Dispatch global event so UI can show error toast and redirect to login
        if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
          const message = parsedError?.error?.message || parsedError?.message || 'Your session has expired';
          window.dispatchEvent(new CustomEvent('api:unauthorized', {
            detail: { status: 401, message, data: parsedError, endpoint: url }
          }));
        }

        if (parsedError && typeof parsedError === 'object' && Object.prototype.hasOwnProperty.call(parsedError, 'success') && parsedError.success === false) {
          const errObj = parsedError.error || {};
          throw new ApiException(errObj.message || 'Unauthorized', 401, errObj.code || 'UNAUTHORIZED', { details: errObj.details, requestId: parsedError.requestId, raw: parsedError });
        }
        throw new ApiException("Unauthorized", 401, "UNAUTHORIZED", { body: errorBody });
      }

      // Handle 403 Forbidden - user doesn't have permission
      if (response.status === 403) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          // Response wasn't JSON
        }
        // Dispatch global event so UI can show error toast
        if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
          const message = errorData.error.message
            ? errorData.error.message
            : 'Access denied';
          window.dispatchEvent(new CustomEvent('api:forbidden', {
            detail: { status: 403, message, data: errorData, endpoint: url }
          }));
        }

        throw new ApiException("Forbidden", 403, "FORBIDDEN", errorData);
      }

      // Retry on 408 or 5xx
      if (this.isRetryable(response.status) && attempt < this.retryConfig.maxRetries) {
        const delay = this.calculateDelay(attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.executeWithRetry<T>(url, options, attempt + 1, hasRefreshed);
      }

      // Throw error for non-retryable responses - include response body for debugging
      const errorBody = await response.text();
      console.error(`[ApiClient] ✗ ${response.status} ${method} ${url}`, errorBody.slice(0, 300));
      let parsedError: any = null;
      try {
        parsedError = errorBody ? JSON.parse(errorBody) : null;
      } catch { }

      if (parsedError && typeof parsedError === 'object' && Object.prototype.hasOwnProperty.call(parsedError, 'success') && parsedError.success === false) {
        const errObj = parsedError.error || {};
        throw new ApiException(errObj.message || `API Error: ${response.status}`, response.status, errObj.code, { details: errObj.details, requestId: parsedError.requestId, raw: parsedError });
      }

      throw new ApiException(`API Error: ${response.status}`, response.status, undefined, { body: errorBody });
    } catch (error) {
      // Retry on network errors
      if (
        error instanceof TypeError &&
        attempt < this.retryConfig.maxRetries
      ) {
        const delay = this.calculateDelay(attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.executeWithRetry<T>(url, options, attempt + 1);
      }
      throw error;
    }
  }

  /**
   * Debounced request for search endpoints
   */
  async debouncedRequest<T = unknown>(
    endpoint: string,
    delay: number = 300,
    options: RequestInit = {}
  ): Promise<T> {
    const cacheKey = `debounce:${endpoint}`;

    // Clear existing timer
    if (debounceTimers.has(cacheKey)) {
      clearTimeout(debounceTimers.get(cacheKey)!);
    }

    return new Promise((resolve, reject) => {
      const timer = setTimeout(async () => {
        try {
          const result = await this.request<T>(endpoint, options);
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          debounceTimers.delete(cacheKey);
        }
      }, delay);

      debounceTimers.set(cacheKey, timer);
    });
  }

  /**
   * Streaming API for Server-Sent Events or chunked responses
   * @param endpoint - API endpoint path or absolute URL
   * @param onChunk - Callback function that receives each chunk
   * @param options - Fetch options, can include { isAbsolute: true } to use endpoint as-is
   */
  async stream(
    endpoint: string,
    onChunk: (chunk: string) => void,
    options: RequestInit & { isAbsolute?: boolean } = {}
  ): Promise<void> {
    const { isAbsolute, ...fetchOptions } = options;
    const url = isAbsolute ? endpoint : `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      ...fetchOptions,
      method: fetchOptions.method || "POST",
      ...this.getClientRequestConfig(),
      headers: {
        ...this.getAuthHeaders(),
        ...fetchOptions.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`Streaming failed: ${response.status}`);
    }

    if (!response.body) {
      throw new Error("Response body is empty");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        onChunk(chunk);
      }
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * Server-Sent Events stream
   */
  streamSSE(
    endpoint: string,
    onMessage: (data: unknown) => void,
    onError?: (error: Error) => void
  ): () => void {
    const url = `${this.baseUrl}${endpoint}`;
    const eventSource = new EventSource(url);

    eventSource.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error("Parse error"));
      }
    });

    eventSource.addEventListener("error", () => {
      eventSource.close();
      onError?.(new Error("Connection lost"));
    });

    // Return cleanup function
    return () => eventSource.close();
  }

  /**
   * Stream with SSE event handlers
   * Handles specific event types: token, citation, done, error
   * 
   * @param endpoint - API endpoint path or absolute URL
   * @param handlers - Callback functions for different event types
   * @param signal - Optional AbortSignal for cancellation
   */
  /**
   * Stream with events - supports retry logic for network failures
   * Respects AbortSignal for user cancellations (won't retry those)
   */
  async streamWithEvents(
    endpoint: string,
    handlers: {
      onToken?: (token: string) => void;
      onCitation?: (citation: { id: string; source: string; page?: number; text?: string }) => void;
      onDone?: () => void;
      onError?: (error: Error) => void;
    },
    signal?: AbortSignal,
    attempt: number = 1,
    options: RequestInit = {}
  ): Promise<void> {
    const url = `${this.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        method: "POST",
        ...options,
        ...this.getClientRequestConfig(),
        headers: {
          ...this.getAuthHeaders(),
          ...(options.headers || {}),
        },
        signal,
      });

      if (!response.ok) {
        const error = new Error(`Streaming failed: ${response.status}`);

        // Retry on 5xx or 408 errors
        if (
          (response.status === 408 || (response.status >= 500 && response.status <= 599)) &&
          attempt < this.retryConfig.maxRetries
        ) {
          const delay = this.calculateDelay(attempt - 1);
          console.warn(
            `[ApiClient] Streaming failed with ${response.status}, retrying in ${Math.round(delay)}ms (attempt ${attempt}/${this.retryConfig.maxRetries})`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          return this.streamWithEvents(endpoint, handlers, signal, attempt + 1, options);
        }

        handlers.onError?.(error);
        throw error;
      }

      if (!response.body) {
        const error = new Error("Response body is empty");
        handlers.onError?.(error);
        throw error;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          // Check if signal was aborted
          if (signal?.aborted) {
            reader.releaseLock();
            return;
          }

          const { done, value } = await reader.read();
          if (done) {
            handlers.onDone?.();
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            this.handleSSELine(line, handlers);
          }
        }

        // Process remaining buffer
        if (buffer) {
          this.handleSSELine(buffer, handlers);
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      // User cancelled - don't retry, don't call onError
      if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        return;
      }

      // Network error - attempt retry
      if (error instanceof TypeError && attempt < this.retryConfig.maxRetries) {
        const delay = this.calculateDelay(attempt - 1);
        console.warn(
          `[ApiClient] Streaming network error, retrying in ${Math.round(delay)}ms (attempt ${attempt}/${this.retryConfig.maxRetries})`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.streamWithEvents(endpoint, handlers, signal, attempt + 1, options);
      }

      // Max retries exhausted or non-retryable error
      handlers.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Handle a single SSE line
   */
  private handleSSELine(
    line: string,
    handlers: {
      onToken?: (token: string) => void;
      onCitation?: (citation: { id: string; source: string; page?: number; text?: string }) => void;
      onDone?: () => void;
      onError?: (error: Error) => void;
    }
  ): void {
    const trimmed = line.trim();
    if (!trimmed || trimmed === ':') return;

    if (trimmed === '[DONE]') {
      handlers.onDone?.();
      return;
    }

    if (!trimmed.startsWith('data:')) return;

    const dataStr = trimmed.slice(5).trim();
    if (!dataStr) return;

    try {
      const data = JSON.parse(dataStr);

      // Validate data is an object
      if (!data || typeof data !== 'object') {
        console.debug('[ApiClient] Invalid data object from SSE:', dataStr);
        return;
      }

      if (data.type === 'token') {
        handlers.onToken?.(String(data.token || ''));
      } else if (data.type === 'citation' && data.citation) {
        // Only call onCitation if citation data exists and is valid
        const citation = data.citation;
        if (citation && typeof citation === 'object' && citation.id && citation.source) {
          handlers.onCitation?.(citation);
        }
      } else if (data.type === 'error') {
        handlers.onError?.(new Error(data.message || 'Stream error'));
      } else if (data.type === 'done') {
        handlers.onDone?.();
      } else if (typeof data.token === 'string') {
        // Fallback for simple token events
        handlers.onToken?.(data.token);
      }
    } catch (error) {
      // Silently ignore JSON parse errors
      console.debug('[ApiClient] Failed to parse SSE line:', dataStr);
    }
  }

  /**
   * Clear request cache
   */
  clearCache(): void {
    requestCache.clear();
  }
}

// Create singleton instance
const apiClient = new ApiClient();

/**
 * Helper for Next.js API routes to create streaming responses
 * Used in edge runtime API routes to proxy streaming requests to backend
 */
export async function createStreamingResponse(options: {
  backendUrl: string;
  requestBody: Record<string, unknown>;
  authHeader?: string;
  cookieHeader?: string;
  endpointName?: string;
}): Promise<Response> {
  const { backendUrl, requestBody, authHeader, cookieHeader, endpointName = "Streaming" } = options;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Ensure stream=true is always appended to backend URL
        const url = new URL(backendUrl);
        url.searchParams.set("stream", "true");
        const streamingUrl = url.toString();

        console.log(`[${endpointName} Proxy] forwarding to ${streamingUrl}`);

        // Use apiClient.stream() for consistent HTTP client behavior
        await apiClient.stream(
          streamingUrl,
          (chunk) => {
            controller.enqueue(chunk);
          },
          {
            method: "POST",
            body: JSON.stringify(requestBody),
            headers: {
              ...(authHeader && { Authorization: authHeader }),
              ...(cookieHeader && { Cookie: cookieHeader }),
            },
            isAbsolute: true,
          }
        );

        controller.close();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error(`[${endpointName} Proxy] Error:`, errorMessage);
        controller.enqueue(`error: ${errorMessage}`);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

/**
 * Validate request body for API routes
 */
export function validateRequest(options: {
  body: unknown;
  requiredFields: string[];
}): { valid: boolean; response?: Response; error?: string } {
  const { body, requiredFields } = options;

  if (!body || typeof body !== "object") {
    return {
      valid: false,
      response: new Response(
        JSON.stringify({ error: "Invalid request body" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      ),
      error: "Invalid request body",
    };
  }

  const bodyObj = body as Record<string, unknown>;

  for (const field of requiredFields) {
    if (!(field in bodyObj) || (typeof bodyObj[field] === "string" && !bodyObj[field])) {
      return {
        valid: false,
        response: new Response(
          JSON.stringify({ error: `Missing required field: ${field}` }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        ),
        error: `Missing required field: ${field}`,
      };
    }
  }

  return { valid: true };
}

export default apiClient;
export { ApiClient, type ApiError };
export type { ApiClientConfig, RetryConfig };
