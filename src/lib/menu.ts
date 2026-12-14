import type { MenuItem, Order } from "./types";

export const initialMenu: MenuItem[] = [
  { id: "lawasz", name: "Kebab w Lawaszu", description: "Grillowane mięso, świeże warzywa, domowy sos", price: 22, category: "kebab", emoji: "🌯", available: true },
  { id: "bulka", name: "Kebab w Bułce", description: "Chrupiąca bułka, soczyste mięso i dodatki", price: 23, category: "kebab", emoji: "🥙", available: true },
  { id: "box", name: "Kebab Box", description: "Mięso, złociste frytki i świeże dodatki", price: 25, category: "kebab", emoji: "🍟", available: true },
  { id: "falafel", name: "Falafel", description: "Chrupiący falafel, warzywa i kremowy sos", price: 20, category: "kebab", emoji: "🧆", available: true },
  { id: "ayran", name: "Ayran", description: "Chłodny, orzeźwiający napój jogurtowy", price: 6, category: "drink", emoji: "🥛", available: true },
  { id: "fries", name: "Frytki", description: "Złociste, chrupiące frytki", price: 9, category: "side", emoji: "🍟", available: true },
  { id: "cola", name: "Cola 0.33", description: "Klasyczna cola, 330 ml", price: 7, category: "drink", emoji: "🥤", available: true },
];

export function demoOrders(): Order[] {
  const now = Date.now();
  return [
    {
      id: "demo-104",
      number: 104,
      createdAt: now - 4 * 60_000,
      status: "pending",
      source: "table",
      table: "2",
      type: "dine-in",
      items: [{
        id: "demo-line-1", menuItemId: "lawasz", name: "Kebab w Lawaszu", quantity: 1,
        unitPrice: 27, size: "Duży", meat: "Kurczak", sauce: "Ostry", modifiers: ["Bez cebuli", "Feta"],
      }],
      total: 27,
    },
    {
      id: "demo-105",
      number: 105,
      createdAt: now - 9 * 60_000,
      status: "cooking",
      source: "counter",
      type: "takeaway",
      items: [
        { id: "demo-line-2", menuItemId: "box", name: "Kebab Box", quantity: 1, unitPrice: 25, size: "Mały", meat: "Mieszane", sauce: "Mieszany", modifiers: [] },
        { id: "demo-line-3", menuItemId: "ayran", name: "Ayran", quantity: 1, unitPrice: 6, modifiers: [] },
      ],
      total: 31,
    },
    {
      id: "demo-106",
      number: 106,
      createdAt: now - 15 * 60_000,
      status: "ready",
      source: "table",
      table: "5",
      type: "dine-in",
      items: [{ id: "demo-line-4", menuItemId: "falafel", name: "Falafel", quantity: 1, unitPrice: 20, size: "Duży", meat: "Falafel", sauce: "Łagodny", modifiers: ["Bez pomidorów"] }],
      total: 25,
    },
  ];
}
