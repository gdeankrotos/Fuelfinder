import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { withRateLimit, jsonResponse, errorResponse, parseCoords, parseFuelType, parseLimit, parseRadius } from "@/lib/api-utils";

/**
 * GET /api/v1/stations/nearby?lat=&lng=&radius=&fuel=&limit=
 *
 * Find stations near a location, sorted by price for the given fuel type.
 */
export async function GET(req: NextRequest) {
  return withRateLimit(req, async () => {
    const params = req.nextUrl.searchParams;
    const coords = parseCoords(params);
    if (!coords) {
      return errorResponse("invalid_params", "Valid lat and lng parameters are required", 400);
    }

    const fuel = parseFuelType(params);
    const limit = parseLimit(params);
    const radiusMiles = parseRadius(params);
    const radiusMetres = radiusMiles * 1609.34;

    const { data, error } = await supabase.rpc("nearby_stations", {
      user_lat: coords.lat,
      user_lng: coords.lng,
      radius_metres: radiusMetres,
      fuel_type: fuel,
      max_results: limit,
    });

    if (error) {
      console.error("nearby_stations RPC error:", error);
      return errorResponse("db_error", "Failed to query stations", 500);
    }

    const stations = (data ?? []).map(formatStationRow);

    return jsonResponse({
      stations,
      meta: {
        total: stations.length,
        returned: stations.length,
        radius_miles: radiusMiles,
        fuel_sorted_by: fuel,
        cached_at: new Date().toISOString(),
      },
    });
  });
}

function formatStationRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    brand: row.brand,
    name: row.name,
    address: row.address,
    postcode: row.postcode,
    lat: row.lat,
    lng: row.lng,
    distance_miles: Number(Number(row.distance_miles).toFixed(1)),
    prices: {
      E10: row.e10_ppl ? { ppl: Number(row.e10_ppl), updated: row.e10_updated } : null,
      E5: row.e5_ppl ? { ppl: Number(row.e5_ppl), updated: row.e5_updated } : null,
      B7: row.b7_ppl ? { ppl: Number(row.b7_ppl), updated: row.b7_updated } : null,
      SDV: row.sdv_ppl ? { ppl: Number(row.sdv_ppl), updated: row.sdv_updated } : null,
    },
    opening_hours: row.opening_hours,
  };
}
