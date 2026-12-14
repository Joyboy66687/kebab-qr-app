import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { demoOrders, initialMenu } from "@/lib/menu";
import type { AppData, MenuItem, Order, OrderLine, OrderStatus, Review } from "@/lib/types";

const databasePath = process.env.KEBAB_DB_PATH
  ? path.resolve(process.env.KEBAB_DB_PATH)
  : path.join(process.cwd(), "data", "db.json");
let initialization: Promise<void> | null = null;
let mutationQueue: Promise<void> = Promise.resolve();

function createInitialData(): AppData {
  const now = Date.now();
  const [unpaid, cooking] = demoOrders();
  return {
    menu: initialMenu,
    reviews: [],
    settings: { googleMapsUrl: "" },
    orders: [
      { ...unpaid, id: randomUUID(), number: 101, createdAt: now - 4 * 60_000, status: "pending" },
      { ...cooking, id: randomUUID(), number: 102, createdAt: now - 9 * 60_000, status: "cooking" },
    ],
  };
}

async function ensureDatabase(): Promise<void> {
  if (!initialization) {
    initialization = (async () => {
      await mkdir(path.dirname(databasePath), { recursive: true });
      try {
        await readFile(databasePath, "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        await writeFile(databasePath, `${JSON.stringify(createInitialData(), null, 2)}\n`, { flag: "wx" }).catch(async (writeError: NodeJS.ErrnoException) => {
          if (writeError.code !== "EEXIST") throw writeError;
        });
      }
    })().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
}

async function readDatabaseFile(): Promise<AppData> {
  await ensureDatabase();
  const parsed = JSON.parse(await readFile(databasePath, "utf8")) as Partial<AppData>;
  if (!Array.isArray(parsed.orders) || !Array.isArray(parsed.menu)) {
    throw new Error("The server database has an invalid shape.");
  }
  return {
    orders: parsed.orders,
    menu: parsed.menu,
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    settings: {
      googleMapsUrl: typeof parsed.settings?.googleMapsUrl === "string" ? parsed.settings.googleMapsUrl : "",
    },
  };
}

async function writeDatabaseFile(data: AppData): Promise<void> {
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temporaryPath, databasePath);
}

export async function readDatabase(): Promise<AppData> {
  await mutationQueue;
  return readDatabaseFile();
}

export async function mutateDatabase<T>(mutator: (data: AppData) => T | Promise<T>): Promise<T> {
  const operation = mutationQueue.then(async () => {
    const data = await readDatabaseFile();
    const result = await mutator(data);
    await writeDatabaseFile(data);
    return result;
  });
  mutationQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export function validateMenu(value: unknown): MenuItem[] | null {
  if (!Array.isArray(value) || value.length > 200) return null;
  const result: MenuItem[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") return null;
    const item = candidate as Partial<MenuItem>;
    if (
      typeof item.id !== "string" || !item.id.trim() || item.id.length > 100 ||
      typeof item.name !== "string" || !item.name.trim() || item.name.length > 120 ||
      typeof item.description !== "string" || item.description.length > 500 ||
      typeof item.price !== "number" || !Number.isFinite(item.price) || item.price < 0 ||
      !["kebab", "side", "drink"].includes(item.category ?? "") ||
      typeof item.emoji !== "string" || item.emoji.length > 20 ||
      typeof item.available !== "boolean"
    ) return null;
    result.push(item as MenuItem);
  }
  return result;
}

export function validateOrderInput(value: unknown, menu: MenuItem[]): Omit<Order, "id" | "number" | "createdAt" | "status"> | null {
  if (!value || typeof value !== "object") return null;
  const order = value as Partial<Order>;
  if (
    !["table", "counter"].includes(order.source ?? "") ||
    !["dine-in", "takeaway"].includes(order.type ?? "") ||
    (order.source === "table" && (typeof order.table !== "string" || !/^[A-Za-z0-9-]{1,20}$/.test(order.table))) ||
    !Array.isArray(order.items) || order.items.length === 0 || order.items.length > 50
  ) return null;

  const items: OrderLine[] = [];
  for (const candidate of order.items) {
    if (!candidate || typeof candidate !== "object") return null;
    const item = candidate as Partial<OrderLine>;
    if (
      typeof item.menuItemId !== "string" || !item.menuItemId ||
      typeof item.name !== "string" || !item.name.trim() || item.name.length > 120 ||
      !Number.isInteger(item.quantity) || (item.quantity ?? 0) < 1 || (item.quantity ?? 0) > 50 ||
      typeof item.unitPrice !== "number" || !Number.isFinite(item.unitPrice) || item.unitPrice < 0 || item.unitPrice > 1000 ||
      !Array.isArray(item.modifiers) || item.modifiers.length > 20 ||
      item.modifiers.some((modifier) => typeof modifier !== "string" || modifier.length > 80)
    ) return null;
    const menuItem = menu.find((entry) => entry.id === item.menuItemId && entry.available);
    if (!menuItem) return null;
    const labels = item.modifiers.map((modifier) => modifier.toLowerCase());
    const has = (values: string[]) => labels.some((label) => values.includes(label));
    const size = (item.size ?? "").toLowerCase();
    const sizePrice = menuItem.category !== "kebab" ? 0 :
      ["duży", "duzy", "large", "великий", "большой"].includes(size) ? 5 :
      ["mega", "мега"].includes(size) ? 9 :
      ["mały", "maly", "small", "малий", "маленький"].includes(size) ? 0 : null;
    if (sizePrice === null || (menuItem.category !== "kebab" && (item.size || item.modifiers.length > 0))) return null;
    const modifierPrice =
      (has(["podwójne mięso", "podwojne mieso", "double meat", "подвійне м'ясо", "двойное мясо"]) ? 6 : 0) +
      (has(["ser feta", "feta cheese", "сир фета", "сыр фета"]) ? 3 : 0) +
      (has(["jalapeño", "jalapeno", "халапеньйо", "халапеньо"]) ? 2 : 0);
    const expectedPrice = menuItem.price + sizePrice + modifierPrice;
    if (Math.abs(item.unitPrice! - expectedPrice) > 0.001) return null;
    items.push({
      id: randomUUID(),
      menuItemId: item.menuItemId,
      name: item.name.trim(),
      quantity: item.quantity as number,
      unitPrice: item.unitPrice,
      size: typeof item.size === "string" ? item.size.slice(0, 40) : undefined,
      meat: typeof item.meat === "string" ? item.meat.slice(0, 40) : undefined,
      sauce: typeof item.sauce === "string" ? item.sauce.slice(0, 40) : undefined,
      modifiers: item.modifiers as string[],
    });
  }

  return {
    source: order.source as Order["source"],
    table: order.source === "table" ? order.table : undefined,
    type: order.type as Order["type"],
    items,
    total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  };
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return ["pending", "cooking", "ready", "completed", "cancelled"].includes(String(value));
}

export function isValidReview(value: unknown): value is Omit<Review, "id" | "createdAt"> {
  if (!value || typeof value !== "object") return false;
  const review = value as Partial<Review>;
  return typeof review.orderId === "string" && review.orderId.length <= 100 &&
    Number.isInteger(review.rating) && (review.rating ?? 0) >= 1 && (review.rating ?? 0) <= 5 &&
    review.kind === ((review.rating ?? 0) <= 3 ? "complaint" : "review") &&
    typeof review.comment === "string" && review.comment.length <= 1000 &&
    ((review.rating ?? 0) > 3 || Boolean(review.comment.trim()));
}

export function createPromoCode(existing: Review[]): string {
  let code: string;
  do {
    code = `KEBAB-${randomBytes(4).toString("hex").toUpperCase()}`;
  } while (existing.some((review) => review.promoCode === code));
  return code;
}
