"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { initialMenu } from "./menu";
import type { AppData, AppSettings, Language, MenuItem, Order, Review } from "./types";
import { translate } from "./translations";

const LANG_KEY = "kebab-club-language";
const LANGUAGE_EVENT = "kebab-language-change";
function getSavedLanguage(): Language {
  try {
    const savedLanguage = localStorage.getItem(LANG_KEY);
    if (savedLanguage && ["PL", "EN", "UK", "RU"].includes(savedLanguage)) return savedLanguage as Language;
  } catch (error) {
    console.error("Could not load the saved language preference.", error);
  }
  return "PL";
}
function subscribeToLanguage(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(LANGUAGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(LANGUAGE_EVENT, listener);
  };
}
const AppContext = createContext<{
  data: AppData;
  language: Language;
  setLanguage: (language: Language) => void;
  saveOrder: (order: Omit<Order, "id" | "number" | "createdAt" | "status">) => Promise<Order>;
  updateOrder: (id: string, status: Order["status"], kitchenPin: string) => Promise<void>;
  updateMenu: (menu: MenuItem[], adminPin: string) => Promise<void>;
  updateSettings: (settings: AppSettings, adminPin: string) => Promise<void>;
  loadReviews: (adminPin: string) => Promise<Review[]>;
  saveReview: (review: Omit<Review, "id" | "createdAt">) => Promise<Review>;
  loaded: boolean;
  apiError: string;
} | null>(null);

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", headers: { "Content-Type": "application/json", ...init?.headers } });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `Request failed (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>({ orders: [], menu: initialMenu, reviews: [], settings: { googleMapsUrl: "" } });
  const language = useSyncExternalStore(subscribeToLanguage, getSavedLanguage, (): Language => "PL");
  const [loaded, setLoaded] = useState(false);
  const [apiError, setApiError] = useState("");

  const refresh = useCallback(async () => {
    const [orders, menu, settings] = await Promise.all([
      requestJson<Order[]>("/api/orders"),
      requestJson<MenuItem[]>("/api/menu"),
      requestJson<AppSettings>("/api/settings"),
    ]);
    setData((current) => ({ ...current, orders, menu, settings }));
    setApiError("");
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        await refresh();
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : translate(language, "syncError");
          setApiError(message);
          console.error("Could not synchronize app data.", error);
        }
      } finally {
        if (active) setLoaded(true);
      }
      if (active) timer = setTimeout(poll, 2_000);
    };
    void poll();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [refresh, language]);

  const saveOrder = useCallback(async (order: Omit<Order, "id" | "number" | "createdAt" | "status">) => {
    try {
      const created = await requestJson<Order>("/api/orders", { method: "POST", body: JSON.stringify(order) });
      setData((current) => ({ ...current, orders: [created, ...current.orders] }));
      setApiError("");
      return created;
    } catch (error) {
      const message = error instanceof Error ? error.message : translate(language, "createOrderError");
      setApiError(message);
      throw error;
    }
  }, [language]);

  const updateOrder = useCallback(async (id: string, status: Order["status"], kitchenPin: string) => {
    try {
      if (status === "cancelled") {
        await requestJson<void>(`/api/orders/${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: { "x-kitchen-pin": kitchenPin },
        });
        setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? { ...order, status: "cancelled" } : order) }));
      } else {
        const updated = await requestJson<Order>(`/api/orders/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "x-kitchen-pin": kitchenPin },
          body: JSON.stringify({ status }),
        });
        setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? updated : order) }));
      }
      setApiError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : translate(language, "updateOrderError");
      setApiError(message);
      throw error;
    }
  }, [language]);

  const updateMenu = useCallback(async (menu: MenuItem[], adminPin: string) => {
    try {
      const saved = await requestJson<MenuItem[]>("/api/menu", {
        method: "POST",
        headers: { "x-admin-pin": adminPin },
        body: JSON.stringify({ menu }),
      });
      setData((current) => ({ ...current, menu: saved }));
      setApiError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : translate(language, "saveMenuError");
      setApiError(message);
      throw error;
    }
  }, [language]);

  const updateSettings = useCallback(async (settings: AppSettings, adminPin: string) => {
    try {
      const saved = await requestJson<AppSettings>("/api/settings", {
        method: "POST",
        headers: { "x-admin-pin": adminPin },
        body: JSON.stringify(settings),
      });
      setData((current) => ({ ...current, settings: saved }));
      setApiError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : translate(language, "saveSettingsError");
      setApiError(message);
      throw error;
    }
  }, [language]);

  const loadReviews = useCallback((adminPin: string) => requestJson<Review[]>("/api/reviews", {
    headers: { "x-admin-pin": adminPin },
  }), []);
  const saveReview = useCallback(async (review: Omit<Review, "id" | "createdAt">) => {
    try {
      const saved = await requestJson<Review>("/api/reviews", { method: "POST", body: JSON.stringify(review) });
      setApiError("");
      return saved;
    } catch (error) {
      const message = error instanceof Error ? error.message : translate(language, "saveReviewError");
      setApiError(message);
      throw error;
    }
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch (error) {
      console.error("Could not save the language preference.", error);
    }
    window.dispatchEvent(new Event(LANGUAGE_EVENT));
  }, []);

  const value = useMemo(() => ({
    data, language, setLanguage, saveOrder, updateOrder, updateMenu, updateSettings, loadReviews, saveReview, loaded, apiError,
  }), [data, language, setLanguage, saveOrder, updateOrder, updateMenu, updateSettings, loadReviews, saveReview, loaded, apiError]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider.");
  return value;
}
