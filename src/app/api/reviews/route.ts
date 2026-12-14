import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createPromoCode, isValidReview, mutateDatabase, readDatabase } from "@/lib/server/database";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (request.headers.get("x-admin-pin") !== (process.env.ADMIN_PIN || "1234")) {
    return NextResponse.json({ error: "Admin PIN is required to view reviews." }, { status: 401 });
  }
  try {
    const { reviews } = await readDatabase();
    return NextResponse.json(reviews, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET /api/reviews failed.", error);
    return NextResponse.json({ error: "Could not load reviews." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isValidReview(payload)) return NextResponse.json({ error: "Invalid review details." }, { status: 400 });
  try {
    const result = await mutateDatabase((data) => {
      const order = data.orders.find((entry) => entry.id === payload.orderId);
      if (!order) return { error: "missing" as const };
      if (order.reviewSubmitted || data.reviews.some((entry) => entry.orderId === order.id)) return { error: "duplicate" as const };
      const promoCode = payload.rating >= 4 ? createPromoCode(data.reviews) : undefined;
      const entry = {
        ...payload,
        id: randomUUID(),
        orderNumber: order.number,
        tableNumber: order.source === "table" ? order.table : undefined,
        promoCode,
        createdAt: Date.now(),
      };
      data.reviews.unshift(entry);
      order.reviewSubmitted = true;
      return { review: entry };
    });
    if ("error" in result && result.error === "missing") return NextResponse.json({ error: "The order for this review was not found." }, { status: 404 });
    if ("error" in result && result.error === "duplicate") return NextResponse.json({ error: "Feedback has already been submitted for this order." }, { status: 409 });
    return NextResponse.json(result.review, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("POST /api/reviews failed.", error);
    return NextResponse.json({ error: "Could not save review." }, { status: 500 });
  }
}
