import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { withRateLimit, jsonResponse, errorResponse, parseFuelType } from "@/lib/api-utils";

/**
 * GET /api/v1/prices/history?station_id=abc123&fuel=E10&days=7
 *
 * Returns price history for a station and fuel type.
 */
export async function GET(req: NextRequest) {
  return withRateLimit(req, async () => {
    const params = req.nextUrl.searchParams;
    const stationId = params.get("station_id");

    if (!stationId) {
      return errorResponse("invalid_params", "station_id parameter is required", 400);
    }

    const fuel = parseFuelType(params);
    const days = Math.min(Math.max(1, Number(params.get("days") ?? 7)), 90);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from("price_history")
      .select("price_ppl, recorded_at")
      .eq("station_id", stationId)
      .eq("fuel_type", fuel)
      .gte("recorded_at", since)
      .order("recorded_at", { ascending: true });

    if (error) {
      console.error("price_history query error:", error);
      return errorResponse("db_error", "Failed to query price history", 500);
    }

    return jsonResponse({
      station_id: stationId,
      fuel_type: fuel,
      days,
      history: (data ?? []).map((h) => ({
        price_ppl: Number(h.price_ppl),
        recorded_at: h.recorded_at,
      })),
    });
  });
}
