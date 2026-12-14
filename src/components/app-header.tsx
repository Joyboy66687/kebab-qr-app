"use client";

import Link from "next/link";
import { ChefHat, CircleUserRound, Flame } from "lucide-react";
import { useApp } from "@/lib/app-context";
import type { Language } from "@/lib/types";
import { translate } from "@/lib/translations";

export function AppHeader() {
  const { language, setLanguage, apiError } = useApp();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0b0d0e]/90 text-white backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-7">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-tomato text-white"><Flame size={23} fill="currentColor" /></span>
          <span><span className="block text-[13px] font-black tracking-[.13em] text-white">{t("brand")}</span><span className="hidden text-[10px] font-medium text-white/45 sm:block">{t("tagline")}</span></span>
        </Link>
        <nav className="flex items-center gap-1">
          <Link className="header-link hidden sm:inline-flex" href="/kitchen"><ChefHat size={15} />{t("kitchen")}</Link>
          <Link className="header-link hidden sm:inline-flex" href="/admin"><CircleUserRound size={15} />{t("admin")}</Link>
          <span className="mx-1 hidden h-6 w-px bg-black/10 sm:block" />
          <label className="sr-only" htmlFor="language-select">{t("language")}</label>
          <select id="language-select" aria-label={t("language")} value={language} onChange={(event) => setLanguage(event.target.value as Language)} className="rounded-full border border-white/10 bg-white/[0.08] px-2.5 py-2 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-amber-500/40">
            {(["PL", "EN", "UK", "RU"] as const).map((lang) => <option key={lang}>{lang}</option>)}
          </select>
          <details className="relative ml-1 sm:ml-2">
            <summary className="cursor-pointer list-none rounded-full border border-amber-500/25 bg-gradient-to-r from-amber-500/20 to-orange-600/20 px-3 py-2 text-[11px] font-bold text-amber-100">{t("demo")}</summary>
            <div className="absolute right-0 mt-2 grid min-w-36 gap-1 rounded-2xl border border-white/10 bg-[#17191a]/95 p-2 shadow-2xl backdrop-blur-xl">
              <Link className="rounded-lg px-3 py-2 text-xs font-bold text-white/75 hover:bg-white/10 hover:text-amber-300" href="/">{t("menu")}</Link>
              <Link className="rounded-lg px-3 py-2 text-xs font-bold text-white/75 hover:bg-white/10 hover:text-amber-300" href="/kitchen">{t("kitchen")}</Link>
              <Link className="rounded-lg px-3 py-2 text-xs font-bold text-white/75 hover:bg-white/10 hover:text-amber-300" href="/admin">{t("admin")}</Link>
            </div>
          </details>
        </nav>
      </div>
      {apiError && <p role="alert" className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-bold text-red-700">{apiError}</p>}
    </header>
  );
}
