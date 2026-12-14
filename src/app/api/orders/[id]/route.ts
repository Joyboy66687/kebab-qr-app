import { NextResponse } from "next/server";
import { isOrderStatus, mutateDatabase } from "@/lib/server/database";

export const runtime = "nodejs";

function hasValidKitchenPin(request: Request) {
  const expectedPin = process.env.KITCHEN_PIN || process.env.ADMIN_PIN || "1234";
  return request.headers.get("x-kitchen-pin") === expectedPin;
}

export async function PATCH(request: Request, context: RouteContext<"/api/orders/[id]">) {
  if (!hasValidKitchenPin(request)) {
    return NextResponse.json({ error: "Kitchen PIN is required to update orders." }, { status: 401 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const status = payload && typeof payload === "object" ? (payload as { status?: unknown }).status : undefined;
  if (!isOrderStatus(status)) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });

  try {
    const { id } = await context.params;
    const result = await mutateDatabase((data) => {
      const order = data.orders.find((item) => item.id === id);
      if (!order) return null;
      const allowed: Record<string, string[]> = {
        pending: ["cooking", "cancelled"],
        cooking: ["ready", "cancelled"],
        ready: ["completed"],
        completed: [],
        cancelled: [],
      };
      if (!allowed[order.status].includes(status)) return { invalidTransition: true as const };
      order.status = status;
      return { order };
    });
    if (!result) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if ("invalidTransition" in result) return NextResponse.json({ error: "Order cannot move to that status." }, { status: 409 });
    return NextResponse.json(result.order, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("PATCH /api/orders/[id] failed.", error);
    return NextResponse.json({ error: "Could not update order." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext<"/api/orders/[id]">) {
  if (!hasValidKitchenPin(request)) {
    return NextResponse.json({ error: "Kitchen PIN is required to cancel orders." }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const result = await mutateDatabase((data) => {
      const order = data.orders.find((item) => item.id === id);
      if (!order) return "missing";
      if (order.status !== "pending") return "invalid";
      order.status = "cancelled";
      return "cancelled";
    });
    if (result === "missing") return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (result === "invalid") return NextResponse.json({ error: "Only unpaid orders can be cancelled." }, { status: 409 });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("DELETE /api/orders/[id] failed.", error);
    return NextResponse.json({ error: "Could not delete order." }, { status: 500 });
  }
}
