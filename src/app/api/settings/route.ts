import { NextResponse } from "next/server";
import { mutateDatabase, readDatabase } from "@/lib/server/database";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { settings } = await readDatabase();
    return NextResponse.json(settings, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET /api/settings failed.", error);
    return NextResponse.json({ error: "Could not load settings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (request.headers.get("x-admin-pin") !== (process.env.ADMIN_PIN || "1234")) {
    return NextResponse.json({ error: "Admin PIN is required to update settings." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const googleMapsUrl = payload && typeof payload === "object"
    ? (payload as { googleMapsUrl?: unknown }).googleMapsUrl
    : undefined;
  if (typeof googleMapsUrl !== "string" || googleMapsUrl.length > 2000) {
    return NextResponse.json({ error: "Enter a valid Google Maps URL." }, { status: 400 });
  }
  if (googleMapsUrl) {
    try {
      if (new URL(googleMapsUrl).protocol !== "https:") throw new Error("URL must use HTTPS.");
    } catch {
      return NextResponse.json({ error: "Google Maps URL must be a valid HTTPS link." }, { status: 400 });
    }
  }

  try {
    const settings = { googleMapsUrl };
    await mutateDatabase((data) => { data.settings = settings; });
    return NextResponse.json(settings, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("POST /api/settings failed.", error);
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
