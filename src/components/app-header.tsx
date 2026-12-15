"use client";

import Link from "next/link";
import { ChefHat, CircleUserRound, Flame } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { translate } from "@/lib/translations";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

export function AppHeader() {
  const { language, setLanguage, apiError } = useApp();
  const pathname = usePathname();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#F7F5F0]/90 text-[#18181B] backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-7">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-tomato text-white"><Flame size={23} fill="currentColor" /></span>
          <span><span className="block text-[13px] font-black tracking-[.13em] text-[#18181B]">{t("brand")}</span><span className="hidden text-[10px] font-medium text-stone-500 sm:block">{t("tagline")}</span></span>
        </Link>
        <nav className="flex items-center gap-1">
          <Link className="relative hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-stone-600 sm:inline-flex" href="/">
            {pathname === "/" && <motion.span layoutId="activeNavTab" className="absolute inset-0 rounded-full bg-[#1A241E] shadow-sm" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
            <span className={`relative ${pathname === "/" ? "text-white" : ""}`}>{t("menu")}</span>
          </Link>
          <Link className="relative hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-stone-600 sm:inline-flex" href="/kitchen">
            {pathname === "/kitchen" && <motion.span layoutId="activeNavTab" className="absolute inset-0 rounded-full bg-[#1A241E] shadow-sm" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
            <ChefHat size={15} className="relative" /><span className={`relative ${pathname === "/kitchen" ? "text-white" : ""}`}>{t("kitchen")}</span>
          </Link>
          <Link className="relative hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-stone-600 sm:inline-flex" href="/admin">
            {pathname === "/admin" && <motion.span layoutId="activeNavTab" className="absolute inset-0 rounded-full bg-[#1A241E] shadow-sm" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
            <CircleUserRound size={15} className="relative" /><span className={`relative ${pathname === "/admin" ? "text-white" : ""}`}>{t("admin")}</span>
          </Link>
          <span className="mx-1 hidden h-6 w-px bg-black/10 sm:block" />
          <div className="flex rounded-full border border-stone-200 bg-white p-0.5" role="group" aria-label={t("language")}>
            {(["PL", "EN", "UK", "RU"] as const).map((lang) => (
              <button key={lang} type="button" onClick={() => setLanguage(lang)} className="relative min-w-8 rounded-full px-1.5 py-1.5 text-[10px] font-black text-stone-500">
                {language === lang && <motion.span layoutId="activeLanguage" className="pointer-events-none absolute inset-0 rounded-full bg-[#1A241E] shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
                <span className={`pointer-events-none relative ${language === lang ? "text-white" : ""}`}>{lang}</span>
              </button>
            ))}
          </div>
          <details className="relative ml-1 sm:ml-2">
            <summary className="cursor-pointer list-none rounded-full border border-orange-200 bg-[#FFF1E7] px-3 py-2 text-[11px] font-bold text-[#C2410C]">{t("demo")}</summary>
            <div className="absolute right-0 mt-2 grid min-w-36 gap-1 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl backdrop-blur-xl">
              <Link className="rounded-lg px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100" href="/">{t("menu")}</Link>
              <Link className="rounded-lg px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100" href="/kitchen">{t("kitchen")}</Link>
              <Link className="rounded-lg px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100" href="/admin">{t("admin")}</Link>
            </div>
          </details>
        </nav>
      </div>
      {apiError && <p role="alert" className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-bold text-red-700">{apiError}</p>}
    </header>
  );
}
