import { NextRequest, NextResponse } from "next/server";
import { listTrips, saveTrip } from "@/lib/server/trips";
import type { Trip } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await listTrips());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const trip = (await req.json()) as Trip;
  if (!trip?.id || typeof trip.id !== "string" || !Array.isArray(trip.options)) {
    return NextResponse.json({ error: "Not a trip." }, { status: 400 });
  }
  if (JSON.stringify(trip).length > 500_000) return NextResponse.json({ error: "Trip too large." }, { status: 413 });
  try {
    await saveTrip(trip);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
