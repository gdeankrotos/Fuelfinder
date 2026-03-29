import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { runIngestion } from "@fuelfinder/ingestion";

/**
 * POST /api/internal/ingest
 *
 * Called by Vercel Cron every 5 minutes to fetch and store fuel prices.
 * Protected by CRON_SECRET to prevent unauthorized access.
 */
export async function POST(req: NextRequest) {
  // Verify cron secret (Vercel sets this automatically for cron jobs)
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runIngestion(supabase as never, {
      fuelFinderClientId: process.env.FUEL_FINDER_CLIENT_ID ?? "",
      fuelFinderClientSecret: process.env.FUEL_FINDER_CLIENT_SECRET ?? "",
    });

    console.log("Ingestion complete:", {
      source: result.source,
      stations: result.stations_upserted,
      prices: result.prices_upserted,
      history: result.history_recorded,
      errors: result.errors.length,
    });

    return Response.json(result, {
      status: result.errors.length > 0 && result.prices_upserted === 0 ? 500 : 200,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Ingestion failed:", message);
    return Response.json({ error: "ingestion_failed", message }, { status: 500 });
  }
}

// Also support GET for manual testing in development
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "Use POST" }, { status: 405 });
  }
  return POST(req);
}
