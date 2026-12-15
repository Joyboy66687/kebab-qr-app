"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, CircleDollarSign, LockKeyhole, Plus, Printer, QrCode, Save, Trash2, UtensilsCrossed } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useApp } from "@/lib/app-context";
import { translate } from "@/lib/translations";
import type { MenuItem, Review } from "@/lib/types";
import { motion } from "framer-motion";

type QrCard = { label: string; url: string; isCounter?: boolean };

export default function AdminPage() {
  const { data, language, loaded, updateMenu, updateSettings, loadReviews } = useApp();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [adminTab, setAdminTab] = useState<"menu" | "feedback">("menu");
  const [tables, setTables] = useState(6);
  const [includeCounter, setIncludeCounter] = useState(true);
  const [cards, setCards] = useState<QrCard[]>([]);
  const [origin, setOrigin] = useState("");
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState("");
  const [adminError, setAdminError] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsError, setReviewsError] = useState("");
  useEffect(() => {
    if (!unlocked || adminTab !== "feedback") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const pollReviews = async () => {
      try {
        const latest = await loadReviews(adminPin);
        if (active) {
          setReviews(latest);
          setReviewsError("");
        }
      } catch (error) {
        if (active) {
          setReviewsError(error instanceof Error ? error.message : translate(language, "saveReviewError"));
          console.error("Could not load reviews for the admin panel.", error);
        }
      }
      if (active) timer = setTimeout(pollReviews, 2_000);
    };
    void pollReviews();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [unlocked, adminTab, adminPin, loadReviews, language]);

  const sortedMenu = useMemo(() => [...data.menu].sort((a, b) => a.category.localeCompare(b.category)), [data.menu]);
  const categoryLabel = (category: MenuItem["category"]) => category === "kebab" ? t("food") : category === "side" ? t("sides") : t("drinks");
  const openAdmin = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, scope: "admin" }),
      });
      if (!response.ok) throw new Error("Admin authentication failed.");
      setUnlocked(true);
      setAdminPin(pin);
      setPinError(false);
      setOrigin(window.location.origin);
    } catch (error) {
      setPinError(true);
      console.error("Could not authenticate the admin panel.", error);
    }
  };
  const generate = () => {
    const base = origin || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
    const next: QrCard[] = Array.from({ length: Math.max(1, Math.min(60, tables)) }, (_, index) => {
      const number = index + 1;
      return { label: `${t("tableLabel")} №${number}`, url: `${base}/?table=${number}` };
    });
    if (includeCounter) next.push({ label: t("queueLabel"), url: `${base}/?source=counter`, isCounter: true });
    setCards(next);
  };
  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const formData = new FormData(event.currentTarget);
    const item: MenuItem = {
      ...editing,
      name: String(formData.get("name") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      price: Math.max(0, Number(formData.get("price")) || 0),
      category: formData.get("category") as MenuItem["category"],
      emoji: String(formData.get("emoji") || "🌯"),
    };
    if (!item.name) return;
    const exists = data.menu.some((current) => current.id === item.id);
    try {
      await updateMenu(exists ? data.menu.map((current) => current.id === item.id ? item : current) : [...data.menu, item], adminPin);
      setAdminError("");
      setEditing(null);
      setToast(t("menuUpdated"));
      window.setTimeout(() => setToast(""), 2500);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : t("saveMenuError"));
      console.error("Could not save menu item.", error);
    }
  };
  const toggleAvailability = async (item: MenuItem) => {
    try {
      await updateMenu(data.menu.map((current) => current.id === item.id ? { ...current, available: !current.available } : current), adminPin);
      setAdminError("");
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : t("saveMenuError"));
      console.error("Could not update menu availability.", error);
    }
  };
  const removeItem = async (id: string) => {
    try {
      await updateMenu(data.menu.filter((item) => item.id !== id), adminPin);
      setAdminError("");
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : t("saveMenuError"));
      console.error("Could not remove menu item.", error);
    }
  };
  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    try {
      await updateSettings({ googleMapsUrl: String(formData.get("googleMapsUrl") || "").trim() }, adminPin);
      setAdminError("");
      setToast(t("settingsSaved"));
      window.setTimeout(() => setToast(""), 2500);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : t("saveSettingsError"));
      console.error("Could not save admin settings.", error);
    }
  };
  const beginNewItem = () => setEditing({ id: `item-${crypto.randomUUID()}`, name: "", description: "", price: 0, category: "kebab", emoji: "🌯", available: true });

  if (!loaded) return <main className="min-h-screen" />;
  if (!unlocked) return <main className="flex min-h-[calc(100vh-68px)] items-center justify-center px-4 py-10">
    <form onSubmit={openAdmin} className="panel w-full max-w-md p-7 sm:p-9">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0e9] text-tomato"><LockKeyhole size={25} /></div>
      <p className="mt-5 text-center text-[10px] font-black uppercase tracking-[.18em] text-tomato">{t("admin")}</p>
      <h1 className="mt-1 text-center text-2xl font-black">{t("pinTitle")}</h1>
      <p className="mx-auto mt-2 max-w-xs text-center text-sm leading-relaxed text-ink/55">{t("pinText")}</p>
      <label htmlFor="pin" className="mb-2 mt-6 block text-xs font-extrabold">{t("pin")}</label>
      <input id="pin" inputMode="numeric" autoComplete="current-password" maxLength={8} value={pin} onChange={(event) => setPin(event.target.value)} className="input text-center text-xl font-black tracking-[.45em]" placeholder="••••" />
      {pinError && <p role="alert" className="mt-2 text-center text-xs font-bold text-red-600">{t("wrongPin")}</p>}
      <button className="primary-btn mt-4 w-full">{t("login")}</button>
      <p className="mt-4 text-center text-[10px] text-ink/40">{t("demoPin")}</p>
    </form>
  </main>;

  return <main className="mx-auto min-h-[calc(100vh-68px)] max-w-7xl px-4 py-6 sm:px-7">
    <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><Link href="/" className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-ink/50 hover:text-tomato"><ChevronLeft size={14} />{t("backMenu")}</Link><h1 className="flex items-center gap-2 text-3xl font-black"><UtensilsCrossed size={26} />{t("admin")}</h1></div>
      <div className="flex gap-2"><Link href="/kitchen" className="soft-btn">↗ {t("kitchen")}</Link><Link href="/" className="soft-btn">↗ {t("menu")}</Link></div>
    </div>
    {adminError && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{adminError}</p>}
    <nav role="tablist" aria-label={t("admin")} className="mb-5 flex w-fit gap-1 rounded-full border border-stone-200 bg-white p-1 shadow-sm">
      <button role="tab" aria-selected={adminTab === "menu"} onClick={() => setAdminTab("menu")} className="relative rounded-full px-4 py-2 text-xs font-extrabold transition">
        {adminTab === "menu" && <motion.span layoutId="activeAdminTab" className="absolute inset-0 rounded-full bg-[#1A241E]" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
        <span className={`relative ${adminTab === "menu" ? "text-white" : "text-stone-500"}`}>{t("menuAndQr")}</span>
      </button>
      <button role="tab" aria-selected={adminTab === "feedback"} onClick={() => setAdminTab("feedback")} className="relative rounded-full px-4 py-2 text-xs font-extrabold transition">
        {adminTab === "feedback" && <motion.span layoutId="activeAdminTab" className="absolute inset-0 rounded-full bg-[#1A241E]" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
        <span className={`relative ${adminTab === "feedback" ? "text-white" : "text-stone-500"}`}>{t("feedbackTab")}{reviews.length > 0 && <span className="ml-2 rounded-full bg-orange-600 px-1.5 py-0.5 text-[9px] text-white">{reviews.length}</span>}</span>
      </button>
    </nav>
    {adminTab === "menu" && <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_.95fr]">
      <section className="panel no-print p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[.16em] text-tomato">{t("editor")}</p><h2 className="mt-1 text-xl font-black">{t("menuTitle")}</h2></div><button onClick={beginNewItem} className="primary-btn !px-3 !py-2.5 text-xs"><Plus size={15} />{t("newItem")}</button></div>
        <div className="divide-y divide-black/5">
          {sortedMenu.map((item) => <div key={item.id} className="flex items-center gap-3 py-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f7f5ef] text-2xl">{item.emoji}</span>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-extrabold">{item.name}</p><span className="rounded-full bg-[#f2f1eb] px-2 py-0.5 text-[9px] font-bold text-ink/50">{categoryLabel(item.category)}</span></div><p className="mt-1 truncate text-[11px] text-ink/45">{item.description}</p></div>
            <strong className="whitespace-nowrap text-sm">{item.price} zł</strong>
            <button onClick={() => void toggleAvailability(item)} aria-label={item.available ? t("soldOut") : t("available")} title={item.available ? t("soldOut") : t("available")} className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${item.available ? "bg-olive" : "bg-black/20"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${item.available ? "translate-x-5" : ""}`} /></button>
            <button onClick={() => setEditing(item)} aria-label={t("edit")} title={t("edit")} className="rounded-lg p-2 text-ink/45 hover:bg-[#f2f1eb] hover:text-tomato"><Save size={16} /></button>
            <button onClick={() => void removeItem(item.id)} aria-label={t("remove")} title={t("remove")} className="rounded-lg p-2 text-ink/35 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
          </div>)}
        </div>
      </section>

      <section className="panel p-4 sm:p-6">
        <div className="mb-4"><p className="text-[10px] font-black uppercase tracking-[.16em] text-tomato">{t("admin")}</p><h2 className="mt-1 text-xl font-black">{t("mapsUrl")}</h2></div>
        <form onSubmit={saveSettings}>
          <label htmlFor="google-maps-url" className="mb-2 block text-xs font-bold">{t("mapsUrl")}</label>
          <input id="google-maps-url" name="googleMapsUrl" type="url" inputMode="url" defaultValue={data.settings.googleMapsUrl} placeholder="https://maps.app.goo.gl/…" className="input" />
          <p className="mt-2 text-xs leading-relaxed text-ink/50">{t("mapsUrlHelp")}</p>
          <button className="primary-btn mt-4 w-full"><Check size={15} />{t("saveSettings")}</button>
        </form>
      </section>

      <section className="panel p-4 sm:p-6">
        <div className="no-print mb-4 flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f0f3e8] text-olive"><QrCode size={22} /></span><div><p className="text-[10px] font-black uppercase tracking-[.16em] text-tomato">{t("admin")}</p><h2 className="text-xl font-black">{t("qrTitle")}</h2></div></div>
        <div className="no-print">
          <label htmlFor="table-count" className="mb-2 block text-xs font-extrabold">{t("tables")}</label>
          <input id="table-count" type="number" min={1} max={60} value={tables} onChange={(event) => setTables(Math.max(1, Math.min(60, Number(event.target.value))))} className="input" />
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-bold"><input type="checkbox" checked={includeCounter} onChange={(event) => setIncludeCounter(event.target.checked)} className="accent-tomato" />{t("counterQr")}</label>
          <button onClick={generate} className="primary-btn mt-4 w-full"><QrCode size={16} />{t("generate")}</button>
        </div>
        {cards.length > 0 && <>
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f2f7ed] px-3 py-2 text-xs text-olive"><span><Check size={14} className="mr-1 inline" />{cards.length} QR · {origin || "localhost"}</span><button onClick={() => window.print()} className="soft-btn !bg-white !py-2"><Printer size={14} />{t("print")}</button></div>
          <div className="print-grid mt-5 grid gap-3 sm:grid-cols-2">
            {cards.map((card) => <article key={card.url} className="print-card rounded-2xl border border-black/10 bg-white p-4 text-center">
              <p className="mb-2 text-[10px] font-black uppercase tracking-[.18em] text-tomato">{card.isCounter ? t("queueLabel") : t("tableLabel")}</p>
              <h3 className="mb-3 text-xl font-black">{card.isCounter ? t("counter") : card.label}</h3>
              <div className="mx-auto flex w-fit rounded-xl bg-white p-2"><QRCodeSVG value={card.url} size={142} level="H" includeMargin /></div>
              <p className="mt-3 text-sm font-extrabold">{t("scan")}</p>
              <p className="mt-1 break-all text-[10px] text-ink/45">{card.url}</p>
            </article>)}
          </div>
        </>}
      </section>
    </div>}

    {adminTab === "feedback" && <section role="tabpanel" className="panel p-4 sm:p-6">
      <div className="mb-4"><p className="text-[10px] font-black uppercase tracking-[.16em] text-tomato">{t("admin")}</p><h2 className="mt-1 text-xl font-black">{t("reviews")}</h2></div>
      {reviewsError && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{reviewsError}</p>}
      {!reviews.length ? <p className="rounded-xl bg-[#f7f6f1] p-4 text-sm text-ink/55">{t("noReviews")}</p> : <div className="grid gap-3 md:grid-cols-2">
        {reviews.map((review) => {
          const order = data.orders.find((entry) => entry.id === review.orderId);
          return <article key={review.id} className="rounded-2xl bg-[#f7f6f1] p-4">
            <div className="flex items-start justify-between gap-3">
              <strong className="text-sm">{review.kind === "complaint" ? t("complaint") : t("review")} · {review.rating}/5</strong>
              <span className="text-right text-[10px] text-ink/45">#{review.orderNumber ?? order?.number ?? "—"}{(review.tableNumber || order?.table) ? ` · ${t("reviewTableNo")} №${review.tableNumber || order?.table}` : ""}</span>
            </div>
            {review.comment && <p className="mt-2 whitespace-pre-wrap text-sm text-ink/75">{review.comment}</p>}
            {review.promoCode && <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-olive">{t("promoCodeMessage")} <span className="font-mono">{review.promoCode}</span></p>}
            <time className="mt-2 block text-[10px] text-ink/40">{new Date(review.createdAt).toLocaleString(language === "PL" ? "pl-PL" : language === "UK" ? "uk-UA" : language === "RU" ? "ru-RU" : "en-GB")}</time>
          </article>;
        })}
      </div>}
    </section>}

    {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-3 text-xs font-bold text-white shadow-soft">{toast}</div>}
    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
      <form onSubmit={saveItem} className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-soft">
        <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-black">{editing.name ? t("edit") : t("newItem")}</h2><button type="button" onClick={() => setEditing(null)} className="rounded-full bg-[#f2f1eb] px-3 py-1 text-sm font-bold">{t("close")}</button></div>
        <label className="mb-1.5 block text-xs font-bold">{t("itemName")}</label><input name="name" defaultValue={editing.name} required className="input mb-3" />
        <label className="mb-1.5 block text-xs font-bold">{t("description")}</label><input name="description" defaultValue={editing.description} className="input mb-3" />
        <div className="grid grid-cols-2 gap-3"><div><label className="mb-1.5 block text-xs font-bold">{t("price")}</label><input name="price" type="number" min="0" step="0.5" defaultValue={editing.price} required className="input" /></div><div><label className="mb-1.5 block text-xs font-bold">{t("emoji")}</label><input name="emoji" defaultValue={editing.emoji} className="input" /></div></div>
        <label className="mb-1.5 mt-3 block text-xs font-bold">{t("menu")}</label><select name="category" defaultValue={editing.category} className="input"><option value="kebab">{t("food")}</option><option value="side">{t("sides")}</option><option value="drink">{t("drinks")}</option></select>
        <button className="primary-btn mt-5 w-full"><CircleDollarSign size={16} />{t("saveItem")}</button>
      </form>
    </div>}
  </main>;
}
