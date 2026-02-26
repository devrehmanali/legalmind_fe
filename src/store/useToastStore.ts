import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number; // ms, 0 = no auto-dismiss
}

interface ToastState {
  toasts: Toast[];
  
  // Actions
  addToast: (message: string, type: ToastType, duration?: number) => string; // returns toast ID
  removeToast: (id: string) => void;
  clearAll: () => void;
}

export const useToastStore = create<ToastState>((set) => {
  return {
    toasts: [],

    addToast: (message: string, type: ToastType, duration: number = 3500) => {
      const id = `${Date.now()}-${Math.random()}`;
      
      // Queue-based: add to end of queue, only first one displays
      set((state) => ({
        toasts: [...state.toasts, { id, message, type, duration }],
      }));

      // Auto-dismiss if duration > 0
      if (duration > 0) {
        setTimeout(() => {
          set((state) => {
            // Remove the first (current) toast, which automatically shows next one
            const remaining = state.toasts.filter((t) => t.id !== id);
            return { toasts: remaining };
          });
        }, duration);
      }

      return id;
    },

    removeToast: (id: string) => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    },

    clearAll: () => {
      set({ toasts: [] });
    },
  };
});
