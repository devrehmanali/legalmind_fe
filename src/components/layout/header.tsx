"use client";

import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/useAuthStore";
import { useUiStore } from "@/store/useUiStore";

export function Header() {
  const t = useTranslations("Navigation");
  const user = useAuthStore((s) => s.user);
  const { sidebarOpen, toggleSidebar } = useUiStore();

  const role = (user as any)?.role || '';
  const isUploader = role === 'Admin' || role === 'Partner';

  return (
    <header className="border-b border-border bg-card text-foreground">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          {/* collapse toggle visible on md+ */}
          <button
            onClick={toggleSidebar}
            className="hidden md:inline-flex p-2 rounded hover:bg-muted"
            aria-label="Toggle navigation"
          >
            {sidebarOpen ? '«' : '☰'}
          </button>
          <span className="font-semibold">{user?.full_name || t('home')}</span>
          {role && (
            <span
              className={`ml-2 px-2 py-1 rounded text-xs font-medium 
                ${role === 'Admin' ? 'bg-primary text-white' : role === 'Partner' ? 'bg-accent text-white' : 'bg-muted text-foreground'}`}
            >
              {role}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isUploader && (
            <button className="px-3 py-1 rounded bg-primary text-white text-sm hover:bg-primary/90">
              {t('upload') || 'Upload'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
