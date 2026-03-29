import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { withRateLimit, jsonResponse, errorResponse, parseFuelType, parseLimit, parseRadius } from "@/lib/api-utils";

/**
 * GET /api/v1/stations/search?postcode=SW1A&fuel=E10&limit=20&radius=5
 *
 * Search for stations by postcode. Geocodes the postcode first using postcodes.io
 * (free, no API key), then queries nearby stations.
 */
export async function GET(req: NextRequest) {
  return withRateLimit(req, async () => {
    const params = req.nextUrl.searchParams;
    const postcode = params.get("postcode")?.trim();

    if (!postcode) {
      return errorResponse("invalid_params", "postcode parameter is required", 400);
    }

    // Geocode postcode using postcodes.io (free, no key)
    const geocodeRes = await fetch(
      `https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`,
    );

    if (!geocodeRes.ok) {
      return errorResponse("geocode_failed", `Could not geocode postcode: ${postcode}`, 400);
    }

    const geocode = await geocodeRes.json();
    if (geocode.status !== 200 || !geocode.result) {
      return errorResponse("invalid_postcode", `Invalid postcode: ${postcode}`, 400);
    }

    const { latitude: lat, longitude: lng } = geocode.result;
    const fuel = parseFuelType(params);
    const limit = parseLimit(params);
    const radiusMiles = parseRadius(params);
    const radiusMetres = radiusMiles * 1609.34;

    const { data, error } = await supabase.rpc("nearby_stations", {
      user_lat: lat,
      user_lng: lng,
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
        postcode: postcode.toUpperCase(),
        centre: { lat, lng },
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
