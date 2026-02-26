import { create } from "zustand";

interface UiState {
  sidebarOpen: boolean;
  theme: "light" | "dark";
  locale: "en" | "ar";

  // Actions
  toggleSidebar: () => void;
  setTheme: (theme: "light" | "dark") => void;
  setLocale: (locale: "en" | "ar") => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  theme: "light",
  locale: "en",

  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),

  setTheme: (theme) => set({ theme }),

  setLocale: (locale) => set({ locale }),
}));
