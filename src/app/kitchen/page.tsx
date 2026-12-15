"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Check, ChefHat, CircleDollarSign, Clock3, LockKeyhole, PackageCheck, Volume2, VolumeX, X } from "lucide-react";
import type { FormEvent } from "react";
import { motion } from "framer-motion";
import { useApp } from "@/lib/app-context";
import { translate } from "@/lib/translations";
import type { Order, OrderStatus } from "@/lib/types";

const columns: { status: OrderStatus; title: "unpaid" | "cooking" | "readyColumn"; color: string; icon: typeof Bell }[] = [
  { status: "pending", title: "unpaid", color: "bg-[#f5c34d]", icon: Bell },
  { status: "cooking", title: "cooking", color: "bg-[#4b9de2]", icon: ChefHat },
  { status: "ready", title: "readyColumn", color: "bg-[#68ad78]", icon: PackageCheck },
];

function playBeep(audio: AudioContext) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.35);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + 0.36);
}

export default function KitchenPage() {
  const { data, language, loaded, updateOrder } = useApp();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const [now, setNow] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [kitchenPin, setKitchenPin] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [actionError, setActionError] = useState("");
  const seen = useRef<Set<string> | null>(null);
  const audioContext = useRef<AudioContext | null>(null);

  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => () => {
    if (audioContext.current && audioContext.current.state !== "closed") void audioContext.current.close();
  }, []);

  const toggleSound = async () => {
    try {
      if (soundOn) {
        await audioContext.current?.suspend();
        setSoundOn(false);
        return;
      }
      if (!audioContext.current || audioContext.current.state === "closed") audioContext.current = new AudioContext();
      await audioContext.current.resume();
      playBeep(audioContext.current);
      setSoundOn(true);
    } catch (error) {
      console.error("Could not enable the new-order notification sound.", error);
    }
  };

  useEffect(() => {
    if (!loaded) return;
    if (!seen.current) {
      seen.current = new Set(data.orders.map((order) => order.id));
      return;
    }
    const incoming = data.orders.filter((order) => order.status === "pending" && !seen.current?.has(order.id));
    if (incoming.length) {
      incoming.forEach((order) => seen.current?.add(order.id));
      if (soundOn && audioContext.current?.state === "running") playBeep(audioContext.current);
    }
    data.orders.forEach((order) => seen.current?.add(order.id));
  }, [data.orders, loaded, soundOn]);

  if (!loaded) return <main className="min-h-screen bg-[#F7F5F0]" />;
  const today = now ? new Date(now).toDateString() : "";
  const shiftOrders = data.orders.filter((order) => new Date(order.createdAt).toDateString() === today && order.status !== "cancelled");
  const revenue = shiftOrders.filter((order) => order.status !== "pending").reduce((sum, order) => sum + order.total, 0);
  const paidOrders = shiftOrders.filter((order) => order.status !== "pending");
  const average = paidOrders.length ? revenue / paidOrders.length : 0;
  const money = new Intl.NumberFormat(language === "PL" ? "pl-PL" : language === "UK" ? "uk-UA" : language === "RU" ? "ru-RU" : "en-GB", { style: "currency", currency: "PLN", maximumFractionDigits: 0 });

  const move = async (order: Order, status: OrderStatus) => {
    try {
      await updateOrder(order.id, status, kitchenPin);
      setActionError("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update order.");
      console.error("Could not move order on the kitchen board.", error);
    }
  };
  const formatAge = (createdAt: number) => {
    const mins = Math.max(0, Math.floor((now - createdAt) / 60_000));
    return `${mins} ${t("elapsed")}`;
  };
  const formatPrepTime = (createdAt: number) => Math.max(1, Math.floor((now - createdAt) / 60_000));
  const unlockKitchen = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput, scope: "kitchen" }),
      });
      if (!response.ok) throw new Error("Kitchen authentication failed.");
      setKitchenPin(pinInput);
      setPinError(false);
    } catch (error) {
      setPinError(true);
      console.error("Could not authenticate the kitchen screen.", error);
    }
  };

  if (!kitchenPin) return <main className="flex min-h-[calc(100vh-68px)] items-center justify-center px-4 py-10">
    <form onSubmit={unlockKitchen} className="panel w-full max-w-md p-7 sm:p-9">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0e9] text-tomato"><LockKeyhole size={25} /></div>
      <p className="mt-5 text-center text-[10px] font-black uppercase tracking-[.18em] text-tomato">{t("kitchen")}</p>
      <h1 className="mt-1 text-center text-2xl font-black">{t("pinTitle")}</h1>
      <label htmlFor="kitchen-pin" className="mb-2 mt-6 block text-xs font-extrabold">{t("pin")}</label>
      <input id="kitchen-pin" inputMode="numeric" autoComplete="current-password" maxLength={8} value={pinInput} onChange={(event) => setPinInput(event.target.value)} className="input text-center text-xl font-black tracking-[.45em]" placeholder="••••" />
      {pinError && <p role="alert" className="mt-2 text-center text-xs font-bold text-red-600">{t("wrongPin")}</p>}
      <button className="primary-btn mt-4 w-full">{t("login")}</button>
      <p className="mt-4 text-center text-[10px] text-ink/40">{t("demoPin")}</p>
    </form>
  </main>;

  return <motion.main initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="min-h-[calc(100vh-68px)] bg-[#F7F5F0] px-4 py-6 sm:px-7">
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[10px] font-black uppercase tracking-[.18em] text-tomato">{t("shift")}</p><h1 className="mt-1 flex items-center gap-2 text-3xl font-black"><ChefHat size={27} />{t("kitchen")}</h1></div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-3 py-2 text-xs font-bold text-ink/60 shadow-sm">{t("live")} · {now ? new Date(now).toLocaleTimeString(language === "PL" ? "pl-PL" : language === "UK" ? "uk-UA" : language === "RU" ? "ru-RU" : "en-GB", { hour: "2-digit", minute: "2-digit" }) : t("timePlaceholder")}</span>
          <button onClick={toggleSound} className="soft-btn !py-2 text-xs" aria-pressed={soundOn}>{soundOn ? <Volume2 size={15} className="text-olive" /> : <VolumeX size={15} className="text-ink/45" />}{soundOn ? t("audioOn") : t("enableAudio")}</button>
        </div>
        {actionError && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{actionError}</p>}
      </div>
      <section className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { icon: PackageCheck, label: t("orders"), value: shiftOrders.length },
          { icon: CircleDollarSign, label: t("revenue"), value: money.format(revenue) },
          { icon: Clock3, label: t("average"), value: money.format(average) },
        ].map((stat) => <div key={stat.label} className="rounded-2xl bg-white p-3 shadow-sm sm:p-4"><div className="flex items-center gap-2 text-[10px] font-bold text-ink/50 sm:text-xs"><stat.icon size={15} className="text-olive" />{stat.label}</div><p className="mt-2 text-lg font-black sm:text-2xl">{stat.value}</p></div>)}
      </section>
      {data.orders.some((order) => order.id.startsWith("demo-")) && <p className="mb-4 rounded-xl bg-[#fff8e4] px-4 py-2 text-xs font-bold text-ink/60">{t("demoSeeded")}</p>}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {columns.map((column) => {
          const Icon = column.icon;
          const orders = data.orders.filter((order) => order.status === column.status).sort((a, b) => a.createdAt - b.createdAt);
          return <section key={column.status} className="min-w-0">
            <header className="mb-3 flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
              <span className="flex items-center gap-2 text-sm font-black"><span className={`flex h-8 w-8 items-center justify-center rounded-xl ${column.color} text-white`}><Icon size={16} /></span>{t(column.title)}</span>
              <span className="rounded-full bg-[#f2f1eb] px-2.5 py-1 text-xs font-black">{orders.length}</span>
            </header>
            <div className="grid gap-3">
              {!orders.length && <div className="rounded-2xl border border-dashed border-ink/15 bg-white/50 px-4 py-9 text-center"><p className="text-sm font-bold text-ink/45">{t("emptyKitchen")}</p><p className="mt-1 text-xs text-ink/35">{t("clearDemo")}</p></div>}
              {orders.map((order) => <motion.article layout key={order.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className={`overflow-hidden rounded-[20px] border border-stone-200 bg-white shadow-[0_10px_30px_rgba(20,20,20,.06)] ${column.status === "pending" ? "ring-1 ring-amber-200" : ""}`}>
                <div className={`flex items-center justify-between px-4 py-3 ${column.status === "pending" ? "bg-[#fff8e4]" : column.status === "cooking" ? "bg-[#edf6fc]" : "bg-[#edf8ee]"}`}>
                  <span className="text-3xl font-black tracking-tight">#{order.number}</span>
                  <span className="text-right"><span className="block rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-extrabold">{order.source === "table" ? `${t("sourceTable")} №${order.table}` : t("sourceCounter")}</span><span className="mt-1 block text-[10px] font-bold text-ink/50">{formatAge(order.createdAt)}</span></span>
                </div>
                <div className="p-4">
                  <div className="mb-3 flex gap-2">
                    <span className="pill">{order.type === "dine-in" ? t("dineTag") : t("takeTag")}</span>
                    {column.status === "cooking" && <span className="pill bg-[#e8f4fd] text-[#327db4]"><Clock3 size={12} />{t("cookingTimer")}: {formatPrepTime(order.createdAt)} {t("minutesShort")}</span>}
                  </div>
                  <ul className="space-y-3">
                    {order.items.map((item) => {
                      const exclusions = item.modifiers.filter((mod) => /bez |no |без /i.test(mod));
                      const regular = item.modifiers.filter((mod) => !exclusions.includes(mod));
                      return <li key={item.id} className="border-b border-black/5 pb-2.5 last:border-0 last:pb-0">
                        <div className="flex justify-between gap-2 text-sm"><span className="font-extrabold">{item.quantity}× {item.name}</span><span className="whitespace-nowrap text-xs font-bold">{money.format(item.unitPrice * item.quantity)}</span></div>
                        {[item.size, item.meat, item.sauce].filter(Boolean).length > 0 && <p className="mt-1 text-[11px] leading-relaxed text-ink/55">{[item.size, item.meat, item.sauce].filter(Boolean).join(" · ")}</p>}
                        {exclusions.length > 0 && <p className="mt-1 text-[11px] font-black uppercase text-red-600">{exclusions.join(" · ")}</p>}
                        {regular.length > 0 && <p className="mt-1 text-[11px] font-bold text-olive">{regular.join(" · ")}</p>}
                      </li>;
                    })}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-black/10 pt-3 text-sm font-black"><span>{t("total")}</span><span>{money.format(order.total)}</span></div>
                  {column.status === "pending" && <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                    <button onClick={() => void move(order, "cooking")} className="rounded-xl bg-olive px-3 py-3 text-xs font-extrabold text-white transition hover:bg-[#52663a]"><Check size={14} className="mr-1 inline" />{t("paid")}</button>
                    <button onClick={() => void move(order, "cancelled")} aria-label={t("cancel")} title={t("cancel")} className="rounded-xl bg-red-50 px-3 text-red-600 hover:bg-red-100"><X size={17} /></button>
                  </div>}
                  {column.status === "cooking" && <button onClick={() => void move(order, "ready")} className="mt-3 w-full rounded-xl bg-[#317fb6] px-3 py-3 text-xs font-extrabold text-white hover:bg-[#286b9b]"><PackageCheck size={15} className="mr-1 inline" />{t("readyButton")}</button>}
                  {column.status === "ready" && <button onClick={() => void move(order, "completed")} className="mt-3 w-full rounded-xl bg-olive px-3 py-3 text-xs font-extrabold text-white hover:bg-[#52663a]"><Check size={15} className="mr-1 inline" />{t("complete")}</button>}
                </div>
              </motion.article>)}
            </div>
          </section>;
        })}
      </div>
      {data.orders.some((order) => order.status === "completed") && <details className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-extrabold">{t("completedColumn")} ({data.orders.filter((order) => order.status === "completed").length})</summary>
        <div className="mt-3 flex flex-wrap gap-2">{data.orders.filter((order) => order.status === "completed").slice(0, 12).map((order) => <span key={order.id} className="pill">#{order.number} · {money.format(order.total)}</span>)}</div>
      </details>}
    </div>
  </motion.main>;
}
