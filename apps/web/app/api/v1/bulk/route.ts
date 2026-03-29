import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { withRateLimit, jsonResponse, errorResponse } from "@/lib/api-utils";

/**
 * GET /api/v1/bulk?type=stations&page=1&per_page=100
 * GET /api/v1/bulk?type=prices&page=1&per_page=100
 *
 * Bulk data access for developers. Requires API key.
 */
export async function GET(req: NextRequest) {
  return withRateLimit(req, async () => {
    const params = req.nextUrl.searchParams;
    const apiKey = req.headers.get("x-api-key");

    if (!apiKey) {
      return errorResponse(
        "auth_required",
        "Bulk endpoints require an API key. Pass it via the X-API-Key header.",
        401,
      );
    }

    // Verify API key exists
    const { data: keyData } = await supabase
      .from("api_keys")
      .select("tier")
      .eq("key", apiKey)
      .single();

    if (!keyData) {
      return errorResponse("invalid_key", "Invalid API key", 403);
    }

    const type = params.get("type") ?? "stations";
    const page = Math.max(1, Number(params.get("page") ?? 1));
    const perPage = Math.min(Math.max(1, Number(params.get("per_page") ?? 100)), 500);
    const offset = (page - 1) * perPage;

    if (type === "stations") {
      const { data, error, count } = await supabase
        .from("stations")
        .select("id, brand, name, address, postcode, opening_hours, amenities, source, updated_at", { count: "exact" })
        .range(offset, offset + perPage - 1)
        .order("id");

      if (error) {
        return errorResponse("db_error", "Failed to query stations", 500);
      }

      return jsonResponse({
        stations: data,
        meta: {
          total: count ?? 0,
          page,
          per_page: perPage,
          total_pages: Math.ceil((count ?? 0) / perPage),
        },
      });
    }

    if (type === "prices") {
      const { data, error, count } = await supabase
        .from("fuel_prices")
        .select("station_id, fuel_type, price_ppl, reported_at, fetched_at", { count: "exact" })
        .range(offset, offset + perPage - 1)
        .order("station_id");

      if (error) {
        return errorResponse("db_error", "Failed to query prices", 500);
      }

      return jsonResponse({
        prices: data,
        meta: {
          total: count ?? 0,
          page,
          per_page: perPage,
          total_pages: Math.ceil((count ?? 0) / perPage),
        },
      });
    }

    return errorResponse("invalid_type", "type must be 'stations' or 'prices'", 400);
  });
}
