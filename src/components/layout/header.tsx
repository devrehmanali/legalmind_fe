"use client";

import { useTranslations } from "next-intl";

export function Header() {
  const t = useTranslations("Navigation");
  console.log("Header translations:", t);

  return (
    <header className="border-b border-border bg-card">
      <div className="flex items-center justify-between px-4 py-3">
        <h1 className="text-lg font-bold">Islamic AI</h1>
        <nav className="flex space-x-4">
          {/* Theme toggle and language switcher will go here */}
        </nav>
      </div>
    </header>
  );
}
