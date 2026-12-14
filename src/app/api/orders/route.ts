import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mutateDatabase, readDatabase, validateOrderInput } from "@/lib/server/database";
import type { Order } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { orders } = await readDatabase();
    return NextResponse.json(orders, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET /api/orders failed.", error);
    return NextResponse.json({ error: "Could not load orders." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  try {
    const order = await mutateDatabase((data) => {
      const input = validateOrderInput(payload, data.menu);
      if (!input) return null;
      const number = Math.max(100, ...data.orders.map((item) => item.number)) + 1;
      const created: Order = {
        ...input,
        id: randomUUID(),
        number,
        createdAt: Date.now(),
        status: "pending",
      };
      data.orders.unshift(created);
      return created;
    });
    if (!order) return NextResponse.json({ error: "Invalid order details or an item is unavailable." }, { status: 400 });
    return NextResponse.json(order, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("POST /api/orders failed.", error);
    return NextResponse.json({ error: "Could not create order." }, { status: 500 });
  }
}
