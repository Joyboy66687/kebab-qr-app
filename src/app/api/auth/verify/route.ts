import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Invalid authentication details." }, { status: 400 });
  }
  const { pin, scope } = payload as { pin?: unknown; scope?: unknown };
  if (typeof pin !== "string" || !["admin", "kitchen"].includes(String(scope))) {
    return NextResponse.json({ error: "Invalid authentication details." }, { status: 400 });
  }

  const expectedPin = scope === "admin"
    ? process.env.ADMIN_PIN || "1234"
    : process.env.KITCHEN_PIN || process.env.ADMIN_PIN || "1234";
  if (pin !== expectedPin) return NextResponse.json({ error: "Incorrect PIN." }, { status: 401 });
  return NextResponse.json({ authenticated: true }, { headers: { "Cache-Control": "no-store" } });
}
