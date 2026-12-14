export type Language = "PL" | "EN" | "UK" | "RU";
export type OrderStatus = "pending" | "cooking" | "ready" | "completed" | "cancelled";
export type OrderType = "dine-in" | "takeaway";

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "kebab" | "side" | "drink";
  emoji: string;
  available: boolean;
};

export type OrderLine = {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  size?: string;
  meat?: string;
  sauce?: string;
  modifiers: string[];
};

export type Order = {
  id: string;
  number: number;
  createdAt: number;
  status: OrderStatus;
  source: "table" | "counter";
  table?: string;
  type: OrderType;
  items: OrderLine[];
  total: number;
  reviewSubmitted?: boolean;
};

export type Review = {
  id: string;
  orderId: string;
  orderNumber?: number;
  tableNumber?: string;
  kind: "review" | "complaint";
  rating: number;
  comment: string;
  promoCode?: string;
  createdAt: number;
};

export type AppSettings = {
  googleMapsUrl: string;
};

export type AppData = {
  orders: Order[];
  menu: MenuItem[];
  reviews: Review[];
  settings: AppSettings;
};
