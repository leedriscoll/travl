import { NextRequest, NextResponse } from "next/server";
import { searchPlaces } from "@/lib/server/places";

export async function GET(req: NextRequest) {
  const destination = (req.nextUrl.searchParams.get("destination") ?? "").trim().slice(0, 80);
  const category = req.nextUrl.searchParams.get("category") === "car" ? "car" : "activities";
  if (!destination) return NextResponse.json({ error: "Destination needed." }, { status: 400 });
  try {
    return NextResponse.json(await searchPlaces(destination, category));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
