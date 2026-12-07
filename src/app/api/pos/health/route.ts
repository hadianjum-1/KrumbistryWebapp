import { NextResponse } from "next/server";
import { db } from "@/lib/db";

let lastHealthyAt = 0;
const HEALTH_CACHE_MS = 15_000; // Cache positive DB probe for 15s to prevent pool saturation

export async function GET() {
  const now = Date.now();
  if (now - lastHealthyAt < HEALTH_CACHE_MS) {
    return NextResponse.json(
      {
        status: "ok",
        serverTime: new Date().toISOString(),
        service: "KRUMBISTRY Central POS API",
        cached: true,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }

  try {
    // Bound the DB probe to 3.5s so it never stalls the connection pool for 60s
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("DB probe timeout")), 3500)
      ),
    ]);

    lastHealthyAt = Date.now();

    return NextResponse.json(
      {
        status: "ok",
        serverTime: new Date().toISOString(),
        service: "KRUMBISTRY Central POS API",
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        error: "Database unreachable",
        serverTime: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
