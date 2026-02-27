"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useAuthStore } from "@/store/useAuthStore";
import { useUiStore } from "@/store/useUiStore";
import { useEffect } from "react";

export function Sidebar() {
  const t = useTranslations("Navigation");
  const { isAuthenticated } = useAuthStore();
  const { sidebarOpen, toggleSidebar, closeSidebar } = useUiStore();

  // Handle Escape key to close sidebar on mobile
  useEffect(() => {
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarOpen) {
        closeSidebar();
      }
    };

    window.addEventListener('keydown', handleEscapeKey);
    return () => window.removeEventListener('keydown', handleEscapeKey);
  }, [sidebarOpen, closeSidebar]);

  return (
    <>
      {/* Toggle button for mobile/tablet; hide on large screens */}
      <button
        onClick={toggleSidebar}
        className="fixed bottom-4 right-4 z-40 rounded-lg bg-primary p-3 text-white lg:hidden"
        aria-label="Toggle navigation sidebar"
        aria-pressed={sidebarOpen}
      >
        ☰
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 border-r border-border bg-sidebar text-sidebar-foreground transition-transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
        aria-label="Main navigation"
      >
        <nav className="space-y-2 p-4" role="navigation" aria-label="Main menu">
          <Link
            href="/"
            className="block rounded px-4 py-2 text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {t("home")}
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                href="/dashboard"
                className="block rounded px-4 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t("search")}
              </Link>
              <Link
                href="/chat"
                className="block rounded px-4 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t("chat")}
              </Link>
              <Link
                href="/history"
                className="block rounded px-4 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t("history")}
              </Link>
              <Link
                href="/settings"
                className="block rounded px-4 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t("settings")}
              </Link>
              <button
                // onClick={logout}
                className="w-full rounded px-4 py-2 text-left text-sm text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label="Logout from account"
              >
                {t("logout")}
              </button>
            </>
          ) : (
            <Link
              href="/login"
                className="block rounded px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("login")}
            </Link>
          )}
        </nav>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={toggleSidebar}
          role="none"
        />
      )}
    </>
  );
}
