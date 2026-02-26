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
| 5 | Document Status Stream | 📋 Planned |
| 6 | Message History Optimization | 📋 Planned |
| 7 | Error Boundary & Resilience | 📋 Planned |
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

## 📚 Phase 4 — Source Citation Panel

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

## 🧠 Phase 6 — Message History Optimization

Handle large chat histories.

### Tasks
1. Use `react-window` for virtualized chat history.
2. Support thousands of messages with smooth scrolling.
3. Preserve scroll position when appending tokens.
4. Keep citations interactive.

---

## 🚧 Phase 7 — Error Boundary & Resilience

Improve robustness.

### Tasks
1. Add React Error Boundary in chat area; provide "Reset Chat" fallback.
2. Global toast handling for 401/403/network errors with retries.
3. Retry logic for failed SSE streams.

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