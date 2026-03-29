import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { withRateLimit, jsonResponse, errorResponse, parseCoords, parseFuelType, parseLimit, parseRadius } from "@/lib/api-utils";

/**
 * GET /api/v1/prices/cheapest?lat=&lng=&fuel=E10&limit=5&radius=10
 *
 * Returns the N cheapest stations for a fuel type near a location.
 */
export async function GET(req: NextRequest) {
  return withRateLimit(req, async () => {
    const params = req.nextUrl.searchParams;
    const coords = parseCoords(params);
    if (!coords) {
      return errorResponse("invalid_params", "Valid lat and lng parameters are required", 400);
    }

    const fuel = parseFuelType(params);
    const limit = parseLimit(params, 5, 50);
    const radiusMiles = parseRadius(params, 10);
    const radiusMetres = radiusMiles * 1609.34;

    const { data, error } = await supabase.rpc("nearby_stations", {
      user_lat: coords.lat,
      user_lng: coords.lng,
      radius_metres: radiusMetres,
      fuel_type: fuel,
      max_results: limit,
    });

    if (error) {
      console.error("cheapest query error:", error);
      return errorResponse("db_error", "Failed to query prices", 500);
    }

    const stations = (data ?? []).map((row: Record<string, unknown>) => ({
      id: row.id,
      brand: row.brand,
      name: row.name,
      postcode: row.postcode,
      distance_miles: Number(Number(row.distance_miles).toFixed(1)),
      price_ppl: Number(row[`${fuel.toLowerCase()}_ppl`]),
      updated: row[`${fuel.toLowerCase()}_updated`],
    }));

    return jsonResponse({
      fuel_type: fuel,
      cheapest: stations,
      meta: {
        total: stations.length,
        radius_miles: radiusMiles,
        cached_at: new Date().toISOString(),
      },
    });
  });
}
