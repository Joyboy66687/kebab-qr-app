import { NextResponse } from "next/server";
import { mutateDatabase, readDatabase, validateMenu } from "@/lib/server/database";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { menu } = await readDatabase();
    return NextResponse.json(menu, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET /api/menu failed.", error);
    return NextResponse.json({ error: "Could not load menu." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (request.headers.get("x-admin-pin") !== (process.env.ADMIN_PIN || "1234")) {
    return NextResponse.json({ error: "Admin PIN is required to update the menu." }, { status: 401 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const menu = validateMenu(payload && typeof payload === "object" ? (payload as { menu?: unknown }).menu : null);
  if (!menu) return NextResponse.json({ error: "Invalid menu data." }, { status: 400 });
  try {
    await mutateDatabase((data) => { data.menu = menu; });
    return NextResponse.json(menu, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("POST /api/menu failed.", error);
    return NextResponse.json({ error: "Could not save menu." }, { status: 500 });
  }
}
