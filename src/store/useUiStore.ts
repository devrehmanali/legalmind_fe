import { create } from "zustand";

interface UiState {
  sidebarOpen: boolean;
  chatSidebarOpen: boolean;
  theme: "light" | "dark";
  locale: "en" | "ar";

  // Actions
  toggleSidebar: () => void;
  closeSidebar: () => void;
  toggleChatSidebar: () => void;
  setChatSidebarOpen: (open: boolean) => void;
  setTheme: (theme: "light" | "dark") => void;
  setLocale: (locale: "en" | "ar") => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  chatSidebarOpen: true,
  theme: "light",
  locale: "en",

  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),
  closeSidebar: () =>
    set({ sidebarOpen: false }),
  toggleChatSidebar: () =>
    set((state) => ({
      chatSidebarOpen: !state.chatSidebarOpen,
    })),
  setChatSidebarOpen: (open: boolean) =>
    set({ chatSidebarOpen: open }),

  setTheme: (theme) => set({ theme }),

  setLocale: (locale) => set({ locale }),
}));
