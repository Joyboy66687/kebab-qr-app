"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Clock3, ExternalLink, Info, Minus, Plus, ShieldCheck, ShoppingBag, Sparkles, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/lib/app-context";
import { menuCopy, translate } from "@/lib/translations";
import { ConfigPreview, HeroVisual } from "@/components/luxury-visual";
import Image from "next/image";
import type { MenuItem, Order, OrderLine } from "@/lib/types";

type Customization = { size: string; meat: string; sauce: string; modifiers: string[] };
type CartLine = OrderLine & { category: MenuItem["category"] };

const dishImages: Record<string, string> = {
  lawasz: "/images/lawasz.png",
  bulka: "/images/bulka.png",
  box: "/images/box.png",
  falafel: "/images/falafel.png",
};

function buildOrder(table: string | null, takeaway: boolean, cart: CartLine[]): Omit<Order, "id" | "number" | "createdAt" | "status"> {
  const items = cart.map(({ id, menuItemId, name, quantity, unitPrice, size, meat, sauce, modifiers }) => ({ id, menuItemId, name, quantity, unitPrice, size, meat, sauce, modifiers }));
  return {
    source: table ? "table" : "counter", table: table || undefined,
    type: table ? "dine-in" : takeaway ? "takeaway" : "dine-in",
    items,
    total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  };
}

export default function HomePage() {
  return <Suspense fallback={<main className="min-h-screen" />}><MenuPage /></Suspense>;
}

function MenuPage() {
  const { data, language, saveOrder, saveReview, loaded } = useApp();
  const searchParams = useSearchParams();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const table = searchParams.get("table");
  const [takeaway, setTakeaway] = useState(false);
  const [activeProduct, setActiveProduct] = useState<MenuItem | null>(null);
  const [custom, setCustom] = useState<Customization>({ size: "small", meat: "chicken", sauce: "mild", modifiers: [] });
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewStep, setReviewStep] = useState<"rating" | "complaint" | "thanks">("rating");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewPromoCode, setReviewPromoCode] = useState("");
  const [reviewSubmittedFor, setReviewSubmittedFor] = useState<string | null>(null);

  const availableMenu = useMemo(() => data.menu.filter((item) => item.available), [data.menu]);
  const kebabs = availableMenu.filter((item) => item.category === "kebab");
  const extras = availableMenu.filter((item) => item.category !== "kebab");
  const total = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const itemText = (item: MenuItem) => menuCopy(language, item);

  const openProduct = (item: MenuItem) => {
    setCustom({ size: "small", meat: item.id === "falafel" ? "falafel" : "chicken", sauce: "mild", modifiers: [] });
    setActiveProduct(item);
  };
  const configurePrice = (item: MenuItem, selection: Customization) => {
    const sizePrice = selection.size === "large" ? 5 : selection.size === "mega" ? 9 : 0;
    const modifierPrice = selection.modifiers.reduce((sum, key) => sum + (key === "double" ? 6 : key === "feta" ? 3 : key === "jalapeno" ? 2 : 0), 0);
    return item.price + sizePrice + modifierPrice;
  };
  const addConfigured = () => {
    if (!activeProduct) return;
    const price = configurePrice(activeProduct, custom);
    const labels: Record<string, string> = { noOnion: t("noOnion"), noTomato: t("noTomato"), double: t("doubleMeat"), feta: t("feta"), jalapeno: t("jalapeno") };
    const line: CartLine = {
      id: crypto.randomUUID(), menuItemId: activeProduct.id, name: itemText(activeProduct).name, quantity: 1, unitPrice: price,
      size: custom.size === "small" ? t("small") : custom.size === "large" ? t("large") : t("mega"),
      meat: custom.meat === "chicken" ? t("chicken") : custom.meat === "beef" ? t("beef") : custom.meat === "mixed" ? t("mixed") : t("falafel"),
      sauce: custom.sauce === "mild" ? t("mild") : custom.sauce === "spicy" ? t("spicy") : custom.sauce === "mixed" ? t("mixed") : t("noSauce"),
      modifiers: custom.modifiers.map((key) => labels[key]), category: activeProduct.category,
    };
    setCart((current) => [...current, line]);
    setActiveProduct(null);
  };
  const addUpsell = (item: MenuItem) => {
    setCart((current) => {
      const match = current.find((line) => line.menuItemId === item.id && line.category !== "kebab");
      if (match) return current.map((line) => line.id === match.id ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, { id: crypto.randomUUID(), menuItemId: item.id, name: itemText(item).name, quantity: 1, unitPrice: item.price, modifiers: [], category: item.category }];
    });
  };
  const changeQuantity = (id: string, delta: number) => setCart((current) => current.map((line) => line.id === id ? { ...line, quantity: line.quantity + delta } : line).filter((line) => line.quantity > 0));
  const placeOrder = async () => {
    if (!cart.length || submitting) return;
    setSubmitting(true);
    try {
      const newOrder = await saveOrder(buildOrder(table, takeaway, cart));
      setSelectedOrderId(newOrder.id);
      setCart([]);
      const params = new URLSearchParams(window.location.search);
      params.set("order", newOrder.id);
      window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Could not place order.", error);
      setMessage(error instanceof Error ? error.message : t("placeOrderError"));
    } finally {
      setSubmitting(false);
    }
  };
  const orderId = selectedOrderId || searchParams.get("order");
  const currentOrder = data.orders.find((item) => item.id === orderId) || null;
  const hasReviewed = Boolean(currentOrder && (currentOrder.reviewSubmitted || reviewSubmittedFor === currentOrder.id));
  const statusKey = currentOrder?.status === "cooking" ? "preparing" : currentOrder?.status === "ready" ? "ready" : currentOrder?.status === "completed" ? "completed" : currentOrder?.status === "cancelled" ? "cancelledStatus" : "awaiting";
  const formatter = new Intl.NumberFormat(language === "PL" ? "pl-PL" : language === "UK" ? "uk-UA" : language === "RU" ? "ru-RU" : "en-GB", { style: "currency", currency: "PLN", maximumFractionDigits: 0 });

  useEffect(() => {
    if (!reviewOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !reviewSubmitting) setReviewOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [reviewOpen, reviewSubmitting]);

  const openReview = () => {
    setReviewRating(0);
    setReviewError("");
    setReviewPromoCode("");
    setReviewStep("rating");
    setReviewOpen(true);
  };
  const continueReview = async () => {
    if (!currentOrder || reviewRating < 1 || reviewSubmitting) return;
    setReviewError("");
    if (reviewRating <= 3) {
      setReviewStep("complaint");
      return;
    }
    setReviewSubmitting(true);
    try {
      const saved = await saveReview({
        orderId: currentOrder.id,
        kind: "review",
        rating: reviewRating,
        comment: "",
      });
      setReviewPromoCode(saved.promoCode || "");
      setReviewSubmittedFor(currentOrder.id);
      setReviewStep("thanks");
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : t("feedbackSubmitError"));
    } finally {
      setReviewSubmitting(false);
    }
  };
  const submitComplaint = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentOrder || reviewSubmitting) return;
    const formData = new FormData(event.currentTarget);
    const comment = String(formData.get("comment") || "").trim();
    if (!comment) {
      setReviewError(t("feedbackRequired"));
      return;
    }
    setReviewSubmitting(true);
    setReviewError("");
    try {
      await saveReview({
        orderId: currentOrder.id,
        kind: "complaint",
        rating: reviewRating,
        comment,
      });
      setReviewSubmittedFor(currentOrder.id);
      setReviewOpen(false);
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : t("feedbackSubmitError"));
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (!loaded) return <main className="client-luxury min-h-screen px-4 py-6">
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="luxury-skeleton h-12 w-52 rounded-full" />
      <div className="luxury-skeleton h-[260px] rounded-[30px] sm:h-[360px]" />
      <div className="grid grid-cols-2 gap-3">{[0,1,2,3].map((item) => <div key={item} className="luxury-skeleton h-44 rounded-[22px]" />)}</div>
    </div>
  </main>;
  return (
    <main className="client-luxury mx-auto min-h-screen max-w-7xl px-4 pb-28 pt-5 sm:px-7 lg:pb-12">
      <div className="mb-5 flex items-start gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.035] px-3 py-3 text-[11px] leading-relaxed text-white/55 backdrop-blur-xl sm:items-center sm:px-4 sm:text-xs">
        <ShieldCheck className="mt-0.5 shrink-0 text-amber-400 sm:mt-0" size={16} /><span>{t("security")}</span>
      </div>
      {message && !currentOrder && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{message}</p>}
      {(table || !currentOrder) && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {table ? <span className="luxury-pill"><span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(245,158,11,.8)]" />{t("table")} №{table}</span> : <span className="luxury-pill">{t("counter")}</span>}
          <span className="luxury-pill !bg-amber-500/[0.12] !text-amber-200">{table || !takeaway ? t("dineIn") : t("takeaway")}</span>
        </div>
        {!table && !currentOrder && <div className="relative flex rounded-full border border-stone-200 bg-white p-1 shadow-sm">
          <button onClick={() => setTakeaway(false)} className="relative rounded-full px-3 py-1.5 text-[11px] font-bold">
            {!takeaway && <motion.span layoutId="activeOrderType" className="absolute inset-0 rounded-full bg-[#1A241E]" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
            <span className={`relative ${!takeaway ? "text-white" : "text-stone-500"}`}>{t("dineIn")}</span>
          </button>
          <button onClick={() => setTakeaway(true)} className="relative rounded-full px-3 py-1.5 text-[11px] font-bold">
            {takeaway && <motion.span layoutId="activeOrderType" className="absolute inset-0 rounded-full bg-[#1A241E]" transition={{ type: "spring", stiffness: 350, damping: 28 }} />}
            <span className={`relative ${takeaway ? "text-white" : "text-stone-500"}`}>{t("takeaway")}</span>
          </button>
        </div>}
      </div>}

      {currentOrder ? <section className="mx-auto max-w-2xl pt-7">
        <div className="panel overflow-hidden">
          <div className="bg-ink px-6 py-8 text-center text-white sm:px-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/10"><Check size={28} className="text-gold" /></div>
            <p className="mb-2 text-sm font-bold text-white/65">{t("orderPlaced")}</p>
            <p className="text-sm font-bold uppercase tracking-[.15em] text-white/55">{t("orderNumber")}</p>
            <p className="mt-1 text-6xl font-black tracking-tight">#{currentOrder.number}</p>
          </div>
          <div className="p-5 sm:p-8">
            <div className="mb-7 rounded-2xl bg-[#fff8e9] p-4 text-center">
              <p className="text-lg font-extrabold">{t(statusKey)}</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                {["pending", "cooking", "ready"].map((status, index) => {
                  const activeIndex = currentOrder.status === "pending" ? 0 : currentOrder.status === "cooking" ? 1 : 2;
                  return <span key={status} className={`h-2 flex-1 rounded-full ${index <= activeIndex ? "bg-tomato" : "bg-black/10"}`} />;
                })}
              </div>
            </div>
            <h2 className="mb-3 text-sm font-extrabold">{t("cart")}</h2>
            <div className="divide-y divide-black/5">{currentOrder.items.map((item) => <div key={item.id} className="flex justify-between gap-4 py-3 text-sm">
              <div><p className="font-bold">{item.quantity}× {item.name}</p><p className="mt-1 text-xs text-ink/55">{[item.size, item.meat, item.sauce, ...item.modifiers].filter(Boolean).join(" · ")}</p></div><b className="whitespace-nowrap">{formatter.format(item.unitPrice * item.quantity)}</b>
            </div>)}</div>
            <div className="mt-3 flex justify-between border-t border-black/10 pt-4 text-base font-black"><span>{t("total")}</span><span>{formatter.format(currentOrder.total)}</span></div>
            <p className="mt-2 text-xs text-ink/55"><Info size={13} className="mr-1 inline" />{t("paymentNote")}</p>
            {currentOrder.source === "table" && <div className="mt-5">
              <button onClick={() => setMessage(t("staffCalled"))} className="soft-btn w-full">{t("callStaff")}</button>
            </div>}
            {(currentOrder.source === "table" || currentOrder.status === "ready" || currentOrder.status === "completed") && !hasReviewed && <button onClick={openReview} className="primary-btn mt-5 w-full"><Star size={16} />{t("review")}</button>}
            {hasReviewed && <p role="status" className="mt-5 rounded-xl bg-[#f2f7ed] px-4 py-3 text-center text-sm font-bold text-olive">{t("feedbackReceived")}</p>}
            {message && <p role="status" className="mt-3 text-center text-xs font-bold text-olive">{message}</p>}
            <button onClick={() => { setSelectedOrderId(null); setMessage(""); const params = new URLSearchParams(window.location.search); params.delete("order"); window.history.replaceState({}, "", `${window.location.pathname}${params.size ? `?${params.toString()}` : ""}`); }} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-black/10 py-3 text-sm font-bold">{t("orderAgain")} <ArrowRight size={16} /></button>
          </div>
        </div>
      </section> : <div className="grid gap-8 lg:grid-cols-[1fr_350px]">
        <section>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} className="luxury-hero relative mb-7 overflow-hidden rounded-[30px] px-6 py-8 text-white sm:px-10 sm:py-10">
            <div className="relative z-10 max-w-[52%] sm:max-w-md">
              <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300/15 bg-amber-400/[0.08] px-3 py-1.5 text-[10px] font-black tracking-[.18em] text-amber-300"><Sparkles size={13} />{t("popular")}</span>
              <h1 className="text-4xl font-black leading-[1.01] tracking-[-0.045em] sm:text-6xl">{t("heading")}</h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">{t("subtitle")}</p>
              <div className="mt-5 flex items-center gap-2 text-xs font-bold text-stone-500"><span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,.45)]" />{t("heroTime")}</div>
            </div>
            <HeroVisual />
          </motion.div>
          <div className="mb-4 flex items-end justify-between">
            <div><p className="text-[10px] font-black uppercase tracking-[.16em] text-amber-400">{t("menu")}</p><h2 className="mt-1 text-2xl font-black text-white">{t("menuTitle")}</h2></div>
            <span className="luxury-pill"><Clock3 size={13} /> {t("prepEta")}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {kebabs.map((item, index) => <motion.article key={item.id} className="luxury-dish-card group overflow-hidden p-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06, type: "spring", stiffness: 180, damping: 20 }} whileHover={{ y: -5, rotateX: 1.5, rotateY: index % 2 ? -1.5 : 1.5 }} whileTap={{ scale: 0.97 }}>
              <div className="flex items-start gap-3">
                <div className="luxury-food-thumb relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-2xl">
                  <Image src={dishImages[item.id] || "/images/lawasz.png"} alt={itemText(item).name} fill sizes="74px" className="object-cover transition-transform duration-500 group-hover:scale-[1.12]" />
                </div>
                <div className="min-w-0 flex-1 pt-1">
                  <h3 className="text-[15px] font-extrabold text-white">{itemText(item).name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/45">{itemText(item).description}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="luxury-price text-sm font-black">{t("from")} {formatter.format(item.price)}</span>
                    <motion.button whileTap={{ scale: 0.9 }} onClick={() => openProduct(item)} className="flex h-8 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 px-3 text-[11px] font-bold text-white">{t("add")} <Plus size={13} /></motion.button>
                  </div>
                </div>
              </div>
            </motion.article>)}
          </div>
          {extras.length > 0 && <div className="mt-8">
            <h2 className="mb-3 text-lg font-black text-white">{t("upsell")}</h2>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {extras.map((item) => <motion.button key={item.id} whileTap={{ scale: 0.97 }} onClick={() => addUpsell(item)} className="luxury-upsell flex flex-col items-center p-3 text-center">
                <span className="text-3xl">{item.emoji}</span><span className="mt-2 text-xs font-extrabold">{itemText(item).name}</span><span className="mt-1 text-xs text-ink/55">{formatter.format(item.price)}</span>
                <span className="mt-2 rounded-full border border-amber-400/20 bg-amber-400/[0.08] px-3 py-1.5 text-[10px] font-extrabold text-amber-300">{t("addOne")}</span>
              </motion.button>)}
            </div>
          </div>}
        </section>

        <aside className="h-fit lg:sticky lg:top-[88px]">
          <motion.div layout className="luxury-cart p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-black text-white"><ShoppingBag size={18} />{t("cart")}</h2><motion.span key={cart.reduce((sum, item) => sum + item.quantity, 0)} initial={{ scale: 0.7 }} animate={{ scale: [1, 1.24, 1] }} transition={{ type: "spring", stiffness: 260, damping: 12 }} className="cart-count">{cart.reduce((sum, item) => sum + item.quantity, 0)}</motion.span></div>
            {!cart.length ? <div className="rounded-2xl bg-[#f7f6f1] py-8 text-center">
              <span className="text-3xl">🛍️</span><p className="mt-2 text-sm font-bold text-ink/50">{t("emptyCart")}</p>
            </div> : <div className="divide-y divide-black/5">
              {cart.map((line) => <div key={line.id} className="flex items-center gap-2 py-3">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{line.name}</p><p className="mt-1 text-[10px] text-ink/50">{[line.size, line.meat, line.sauce, ...line.modifiers].filter(Boolean).join(" · ")}</p><p className="mt-1 text-xs font-extrabold">{formatter.format(line.unitPrice)}</p></div>
                <div className="flex items-center gap-2"><button aria-label={t("decrease")} onClick={() => changeQuantity(line.id, -1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f2f1eb]"><Minus size={13} /></button><span className="text-xs font-bold">{line.quantity}</span><button aria-label={t("increase")} onClick={() => changeQuantity(line.id, 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f2f1eb]"><Plus size={13} /></button></div>
              </div>)}
              <div className="flex justify-between pt-4 text-base font-black"><span>{t("total")}</span><span>{formatter.format(total)}</span></div>
              {!table && <div className="mt-4">
                <p className="mb-2 text-[11px] font-extrabold text-ink/60">{t("chooseType")}</p>
                <div className="grid grid-cols-2 gap-2"><button onClick={() => setTakeaway(false)} className={`choice ${!takeaway ? "choice-active" : ""}`}>{t("dineIn")}</button><button onClick={() => setTakeaway(true)} className={`choice ${takeaway ? "choice-active" : ""}`}>{t("takeaway")}</button></div>
              </div>}
              <button onClick={placeOrder} disabled={submitting} className="primary-btn mt-4 w-full">{submitting ? "…" : t("checkout")} <ArrowRight size={16} /></button>
              <p className="mt-2 text-center text-[10px] leading-relaxed text-ink/50">{t("paymentNote")}</p>
            </div>}
          </motion.div>
        </aside>
      </div>}

      {cart.length > 0 && !currentOrder && <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mobile-checkout">
        <button onClick={placeOrder} disabled={submitting} className="mobile-checkout-button">
          <span><small>{cart.reduce((sum, item) => sum + item.quantity, 0)} × {t("cart")}</small><strong>{formatter.format(total)}</strong></span>
          <span>{submitting ? "…" : t("openCart")} <ArrowRight size={17} /></span>
        </button>
      </motion.div>}

      <AnimatePresence>
      {activeProduct && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveProduct(null); }}>
        <motion.div initial={{ y: 80, scale: 0.96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 80, scale: 0.96, opacity: 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }} role="dialog" aria-modal="true" aria-label={t("customize")} className="luxury-modal max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[24px] p-5 sm:rounded-[24px] sm:p-7">
          <div className="mb-5 flex items-start justify-between"><div className="flex items-center gap-3"><span className="text-4xl">{activeProduct.emoji}</span><div><h2 className="text-xl font-black text-white">{t("customize")}</h2><p className="text-xs text-white/45">{itemText(activeProduct).name}</p></div></div><button onClick={() => setActiveProduct(null)} aria-label={t("close")} className="rounded-full border border-white/10 bg-white/[0.07] p-2 text-white"><X size={17} /></button></div>
          <ConfigPreview size={custom.size as "small" | "large" | "mega"} meat={custom.meat as "chicken" | "beef" | "mixed" | "falafel"} sauce={custom.sauce as "mild" | "spicy" | "mixed" | "none"} modifiers={custom.modifiers} imageSrc={dishImages[activeProduct.id] || "/images/lawasz.png"} />
          <fieldset className="mb-5"><legend className="mb-2 text-xs font-black uppercase tracking-wider">{t("size")}</legend><div className="grid grid-cols-3 gap-2">
            {[["small", t("small"), 0], ["large", t("large"), 5], ["mega", t("mega"), 9]].map(([key, label, amount]) => <button key={key} onClick={() => setCustom({ ...custom, size: String(key) })} className={`choice ${custom.size === key ? "choice-active" : ""}`}><span className="block">{label}</span><span className="mt-1 block text-[10px] opacity-60">{Number(amount) ? `+${amount} zł` : "0 zł"}</span></button>)}
          </div></fieldset>
          <fieldset className="mb-5"><legend className="mb-2 text-xs font-black uppercase tracking-wider">{t("meat")}</legend><div className="grid grid-cols-3 gap-2">
            {[["chicken", t("chicken")], ["beef", t("beef")], ["mixed", t("mixed")]].map(([key, label]) => <button key={key} onClick={() => setCustom({ ...custom, meat: String(key) })} className={`choice ${custom.meat === key ? "choice-active" : ""}`}>{label}</button>)}
          </div></fieldset>
          <fieldset className="mb-5"><legend className="mb-2 text-xs font-black uppercase tracking-wider">{t("sauce")}</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[["mild", t("mild")], ["spicy", t("spicy")], ["mixed", t("mixed")], ["none", t("noSauce")]].map(([key, label]) => <button key={key} onClick={() => setCustom({ ...custom, sauce: String(key) })} className={`choice ${custom.sauce === key ? "choice-active" : ""}`}>{label}</button>)}
          </div></fieldset>
          <fieldset><legend className="mb-2 text-xs font-black uppercase tracking-wider">{t("extras")}</legend><div className="grid gap-2 sm:grid-cols-2">
            {[[ "noOnion", t("noOnion"), 0], ["noTomato", t("noTomato"), 0], ["double", t("doubleMeat"), 6], ["feta", t("feta"), 3], ["jalapeno", t("jalapeno"), 2]].map(([key, label, price]) => <label key={String(key)} className="flex cursor-pointer items-center justify-between rounded-xl bg-[#f7f6f1] px-3 py-2.5 text-xs font-bold"><span><input type="checkbox" className="mr-2 accent-tomato" checked={custom.modifiers.includes(String(key))} onChange={(event) => setCustom({ ...custom, modifiers: event.target.checked ? [...custom.modifiers, String(key)] : custom.modifiers.filter((mod) => mod !== key) })} />{label}</span><span className="text-ink/50">{Number(price) ? `+${price} zł` : ""}</span></label>)}
          </div></fieldset>
          <button onClick={addConfigured} className="primary-btn mt-6 w-full">{t("addToCart")} · {formatter.format(configurePrice(activeProduct, custom))}</button>
        </motion.div>
      </motion.div>}
      </AnimatePresence>
      <AnimatePresence>
      {reviewOpen && currentOrder && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md" onMouseDown={(event) => { if (event.target === event.currentTarget && !reviewSubmitting) setReviewOpen(false); }}>
        <motion.section initial={{ y: 40, scale: 0.96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 40, scale: 0.96, opacity: 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }} role="dialog" aria-modal="true" aria-labelledby="review-modal-title" className="luxury-modal w-full max-w-md rounded-[24px] p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[.16em] text-tomato">{t("reviewOrderNo")} #{currentOrder.number}</p>
              <h2 id="review-modal-title" className="mt-1 text-xl font-black">{reviewStep === "rating" ? t("ratingTitle") : reviewStep === "complaint" ? t("complaintTitle") : t("thankYouTitle")}</h2>
            </div>
            <button type="button" aria-label={t("close")} disabled={reviewSubmitting} onClick={() => setReviewOpen(false)} className="rounded-full bg-[#f2f1eb] p-2 disabled:opacity-40"><X size={17} /></button>
          </div>
          {reviewStep === "rating" && <div>
            <p className="text-sm text-ink/60">{t("ratingPrompt")}</p>
            <div className="mt-5 flex justify-center gap-2" role="group" aria-label={t("rating")}>
              {[1, 2, 3, 4, 5].map((rating) => <button key={rating} type="button" aria-label={`${rating} / 5`} aria-pressed={reviewRating === rating} onClick={() => setReviewRating(rating)} className="rounded-lg p-1 text-gold transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tomato">
                <Star size={34} fill={reviewRating >= rating ? "currentColor" : "transparent"} />
              </button>)}
            </div>
            {reviewRating > 0 && <p className="mt-2 text-center text-sm font-bold">{reviewRating} / 5</p>}
            {reviewError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{reviewError}</p>}
            <button type="button" disabled={reviewRating === 0 || reviewSubmitting} onClick={() => void continueReview()} className="primary-btn mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{reviewSubmitting ? "…" : t("continueReview")}</button>
          </div>}
          {reviewStep === "complaint" && <form onSubmit={submitComplaint}>
            <p className="text-sm leading-relaxed text-ink/60">{t("complaintPrompt")}</p>
            <div className="mt-3 rounded-xl bg-[#f7f6f1] px-3 py-2 text-xs font-bold text-ink/60">
              <span>{t("reviewOrderNo")} #{currentOrder.number}</span>
              {currentOrder.table && <span className="ml-3">{t("reviewTableNo")} №{currentOrder.table}</span>}
            </div>
            <label htmlFor="review-comment" className="mb-1 mt-4 block text-xs font-bold">{t("feedback")}</label>
            <textarea id="review-comment" name="comment" required maxLength={1000} rows={4} className="input resize-y" />
            {reviewError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{reviewError}</p>}
            <button disabled={reviewSubmitting} className="primary-btn mt-4 w-full disabled:opacity-50">{reviewSubmitting ? "…" : t("sendFeedback")}</button>
          </form>}
          {reviewStep === "thanks" && <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f2f7ed] text-olive"><Check size={28} /></span>
            <p className="mt-3 text-sm text-ink/60">{t("thankYouPrompt")}</p>
            {data.settings.googleMapsUrl
              ? <a href={data.settings.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="soft-btn mt-4 w-full">{t("googleMapsButton")} <ExternalLink size={15} /></a>
              : <p className="mt-4 rounded-lg bg-[#f7f6f1] px-3 py-2 text-xs text-ink/55">{t("noGoogleLink")}</p>}
            <div className="mt-5 rounded-2xl border border-[#e7d28f] bg-[#fff9e8] p-4">
              <p className="text-xs font-bold text-ink/65">{t("promoCodeMessage")}</p>
              <p className="mt-2 select-all rounded-lg bg-white px-3 py-2 font-mono text-lg font-black tracking-wider text-tomato">{reviewPromoCode}</p>
              <p className="mt-2 text-[10px] leading-relaxed text-ink/50">{t("promoUseNote")}</p>
            </div>
            <button type="button" onClick={() => setReviewOpen(false)} className="primary-btn mt-5 w-full">{t("close")}</button>
          </div>}
        </motion.section>
      </motion.div>}
      </AnimatePresence>
    </main>
  );
}
