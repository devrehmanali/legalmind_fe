# LegalMind Frontend Implementation Phases

This document outlines the step-by-step implementation plan for the LegalMind case study frontend. It is intended to be attached to each development session when requesting a new phase, ensuring clarity and focus.

---

## 📊 Phase Status Summary

| Phase | Title | Status |
|-------|-------|--------|
| 1 | Design System & Brand Update | ✅ Complete |
| 2 | Layout Restructure | ✅ Complete |
| 3 | Chat Streaming UI (SSE Integration) | ✅ Complete |
| 4 | Source Citation Panel | ⏳ Next |
| 5 | Document Status Stream | ✅ Complete |
| 6 | Message History Optimization | ✅ Complete |
| 7 | Error Boundary & Resilience | ✅ Complete |
| 8 | Accessibility & Polish | 📋 Planned |

**Current Focus**: Ready for Phase 4 — Source Citation Panel

---

## 🎯 Phase 1 — Design System & Brand Update (Foundation)

**Goal:** Update styling and design tokens to present a premium legal SaaS look.

### Tasks
1. **Tailwind config**
   - Set brand palette:
     - Primary bg: `slate-900`
     - Surface: `slate-800`
     - Border: `slate-700`
     - Text primary: `slate-100`
     - Muted text: `slate-400`
     - Action color: `indigo-600` (hover `indigo-500`)
     - Error: `red-600`
     - Success: `emerald-600`
   - Add semantic color tokens (`primary`, `secondary`, `destructive`, `muted`, `accent`, plus `success`, `warning`, `info`).
   - Ensure dark mode default (`class`) with variables.

2. **Global CSS**
   - Force dark-mode legal theme.
   - Apply smooth font rendering (`-webkit-font-smoothing`, etc.).
   - Improve scrollbar styling (subtle, professional for webkit + Firefox).
   - Enhance focus ring styles for accessibility.

3. **Shadcn theme adjustments**
   - Buttons: primary = `indigo-600`, secondary = `slate-700`.
   - Cards: bg `slate-800` with subtle border.
   - Inputs: dark background with indigo focus ring.

4. **Accessibility & compliance**
   - WCAG 2.1 AA contrast checks.
   - Ensure keyboard focus is visible.
   - Verify no visual regressions after changes.

> ✅ After completion: application should feel like a premium legal SaaS product.

---

## 🗂 Phase 2 — Layout Restructure (Legal Work Desktop First)

**Goal:** Adapt layout for a professional legal workflow, desktop-focused.

### Tasks
1. **Sidebar**
   - Dark `slate-900` background.
   - Make collapsible; hamburger toggle on tablet screens.
   - Persist collapse state in Zustand store (use central `useUiStore` for all sidebars).

2. **Main Chat Layout**
   - Split-screen layout:
     - Left: Chat component.
     - Right: Source Citation Panel (collapsible/resizable).

3. **Header**
   - Display active session name and role badge (Admin/Partner/Junior).
   - Render upload button only for Admin/Partner (RBAC-based).

4. **General**
   - Responsive (desktop-first).
   - Clean spacing; nothing feels cramped.

> ✅ Stop once layout works properly across breakpoints.

---

## 🛠 Phase 3 — Chat Streaming UI (SSE Integration) ✅ COMPLETE

Integration with backend streaming endpoints.

### Tasks ✅
1. ✅ Replace chat request logic with streaming handler using `EventSource` or `ReadableStream`.
   - Added `useStreamingStore` Zustand store for streaming state management
   - Added `streamWithEvents()` method to API client with proper SSE event handling
   
2. ✅ Handle SSE events:
   - `token` → append to assistant message.
   - `citation` → attach citation metadata.
   - `done` → finalize message.
   - `error` → show toast.
   
3. ✅ Zustand state for streaming (status, active message ID, cancel ability).
   - Created `useStreamingStore` with full streaming lifecycle management
   
4. ✅ Implement `AbortController` on new messages, disable input while streaming, add "Stop Generating".
   - Full AbortController support in `useStreamingChat` hook
   - Input textarea disabled while streaming
   - Stop Generating button (⏹️) replaces Send button during streaming
   
5. ✅ Ensure no leaks, duplicates; keep scroll-to-bottom clean.
   - Proper cleanup with timeout refs
   - Smooth scroll-to-bottom on message updates and loading states

### Implementation Details
- **New Files**: `useStreamingStore.ts` for streaming state management
- **Enhanced**: `useStreamingChat.ts` with AbortController and citation support
- **Updated**: `chat-input.tsx` with Stop Generating button and disabled input state
- **Improved**: `chat-area.tsx` with better scroll-to-bottom handling and cleanup
- **Enhanced API Client**: Added `streamWithEvents()` method with proper SSE parsing and event dispatch

---

## � Phase 5 — Document Status Stream ✅ COMPLETE

Real-time upload/index status via SSE.

### Tasks ✅
1. ✅ Replace polling with `GET /api/documents/:id/status/stream` SSE.
   - Created `useDocumentStatus` hook for document management and streaming
   
2. ✅ Display states: uploading, processing, indexing, indexed, failed.
   - Built `DocumentsList` component with status indicators and progress bars
   - Status-specific colors and animations for visual feedback
   
3. ✅ Show progress indicator; toast on failure.
   - Progress bars display percentage during uploading/processing/indexing
   - Toast notifications for success (indexed), failure (failed), and errors
   
4. ✅ Auto-refresh document list when indexing completes.
   - Document list auto-refreshes on stream completion
   - New documents appear at top of list

### Implementation Details

**New Files:**
- `src/store/useDocumentStore.ts` - Zustand store for document state management
- `src/hooks/useDocumentStatus.ts` - Hook for document status streaming and management
- `src/components/documents/documents-list.tsx` - Document list component with status display
- `src/components/documents/documents-list.css` - Styling for documents list and status indicators

**Updated Files:**
- `src/lib/api/endpoints.ts` - Added document API endpoints (DOCUMENTS_LIST, DOCUMENT_UPLOAD, DOCUMENT_STATUS_STREAM)
- `src/app/[locale]/(private)/settings/page.tsx` - Integrated DocumentsList component into settings page

**Key Features:**
- Real-time SSE streaming for document status updates
- Progress tracking with visual percentage indicators
- Status indicators with color-coded badges and animation
- Toast notifications for important status changes
- Automatic document list refresh on completion
- Proper cleanup of SSE streams on unmount
- Empty/loading/error states for documents list

---

## �📚 Phase 4 — Source Citation Panel

Connect citations to document viewer.

### Tasks
1. Build right-side citation panel listing citations per message.
2. Click citation to open document, navigate to page, highlight paragraph.
3. Use `react-pdf-viewer` with controlled navigation and highlight plugin.
4. Lazy-load PDF viewer and virtualize long lists.

---

## 📊 Phase 5 — Document Status Stream

Real-time upload/index status via SSE.

### Tasks
1. Replace polling with `GET /api/documents/:id/status/stream` SSE.
2. Display states: uploading, processing, indexing, indexed, failed.
3. Show progress indicator; toast on failure.
4. Auto-refresh document list when indexing completes.

---

---

## 🧠 Phase 6 — Message History Optimization ✅ COMPLETE

Handle large chat histories with virtualization.

### Tasks ✅
1. ✅ Implemented `react-window` virtualization for chat history
   - Created virtualized message rendering with `List` component from react-window
   - Handles thousands of messages efficiently
   
2. ✅ Smooth scrolling with proper scroll position handling
   - Auto-scroll to bottom when new messages arrive
   - Scroll position preserved when appending tokens
   - Debounced scroll detection to prevent jank
   
3. ✅ Message virtualization with estimated item heights
   - ~120px average height per message for accurate scrolling
   - Proper scroll-to-item implementation
   - Container height tracking with ResizeObserver
   
4. ✅ Citations remain fully interactive
   - Citation data persists through virtualization
   - Citation metadata properly forwarded to messages

### Implementation Details

**Enhanced File:**
- `src/components/chat/chat-area.tsx`:
  - Implemented react-window `List` virtualization
  - Added scroll handling with `ScrollEvent` callback
  - Implemented auto-scroll on new messages
  - Added ResizeObserver for responsive height tracking
  - Maintained citation interactivity through virtual rendering

**Key Features:**
- Virtual rendering for performance (shows only visible messages)
- Smooth auto-scroll when new messages arrive
- Responsive container height tracking
- Proper scroll state management
- Efficient timeout cleanup on unmount
- Compatible with streaming message updates

---

## 🚧 Phase 7 — Error Boundary & Resilience ✅ COMPLETE

Improved robustness with error boundaries, global error handling, and SSE retry logic.

### Tasks ✅
1. ✅ Added React Error Boundary in chat area with "Reset Chat" fallback
   - Created `ChatErrorBoundary` component that catches rendering errors
   - Provides user-friendly error UI with reset button
   - Shows error details in development mode for debugging
   
2. ✅ Enhanced global toast handling for 401/403/network errors
   - Extended `ApiErrorHandler` to listen for both `api:unauthorized` (401) and `api:forbidden` (403) events
   - Added session expiration handling with automatic logout and redirect
   - 401 errors now properly clear auth state and redirect to login
   - Network errors handled via automatic retry logic in API client
   
3. ✅ Added retry logic for failed SSE streams
   - Enhanced `streamWithEvents()` method with exponential backoff retry
   - Retries on 5xx, 408 (timeout), and network errors
   - Respects user cancellation (AbortSignal) - won't retry if user cancels
   - Logs retry attempts for debugging

### Implementation Details

**New Files:**
- `src/components/chat/chat-error-boundary.tsx` - Error boundary component with reset UI

**Enhanced Files:**
- `src/lib/api/client.ts`:
  - Added 401 error event dispatch with `api:unauthorized` event
  - Enhanced `streamWithEvents()` with retry logic (exponential backoff)
  - Retry respects AbortSignal for user cancellations
  
- `src/components/api-error-handler.tsx`:
  - Now listens for both `api:unauthorized` (401) and `api:forbidden` (403) events
  - Handles 401 by clearing auth state and redirecting to login
  - Proper session expiration flow
  
- `src/app/[locale]/(private)/chat/page.tsx`:
  - Wrapped `ChatArea` with `ChatErrorBoundary`
  - Catches and recovers from chat rendering errors

**Key Features:**
- Error boundary catches unexpected rendering errors
- Global 401 handler with auth state cleanup
- SSE streaming auto-retry with exponential backoff (up to 30 seconds)
- AbortSignal respected (won't retry on user cancellation)
- Console logging for error tracking and debugging
- Development-friendly error details in error boundary UI
- Production-safe error messages for users

---

## ♿ Phase 8 — Accessibility & Polish

Fine-tune accessibility.

### Tasks
1. `aria-live="polite"` for AI typing indicators.
2. Ensure full keyboard navigation and tab order.
3. Escape key closes panels.
4. Accessible upload modal.
5. Verify color contrast compliance.

---

### 🗂 General Rules

- Leave existing code mostly untouched; extend, don't rewrite.
- Maintain current state libraries and auth flows.
- Follow repo patterns; keep components atomic.
- Reuse Shadcn primitives.
- Keep TypeScript strict, avoid `any`.
- No new UI libraries.
- Keep production-grade code.

---

Attach this document to your session requests and specify the phase to implement next.

Good luck, and proceed phase-by-phase! 🚀