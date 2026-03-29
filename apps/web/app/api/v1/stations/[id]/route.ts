import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { withRateLimit, jsonResponse, errorResponse } from "@/lib/api-utils";

/**
 * GET /api/v1/stations/:id
 *
 * Get full station details including all current prices and recent price history.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  return withRateLimit(req, async () => {
    const { id } = params;

    // Fetch station
    const { data: station, error: stationError } = await supabase
      .from("stations")
      .select("*, location")
      .eq("id", id)
      .single();

    if (stationError || !station) {
      return errorResponse("not_found", `Station ${id} not found`, 404);
    }

    // Fetch current prices
    const { data: prices } = await supabase
      .from("fuel_prices")
      .select("fuel_type, price_ppl, reported_at")
      .eq("station_id", id);

    // Fetch 7 days of price history
    const { data: history } = await supabase
      .from("price_history")
      .select("fuel_type, price_ppl, recorded_at")
      .eq("station_id", id)
      .gte("recorded_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order("recorded_at", { ascending: true });

    // Format prices into the expected shape
    const priceMap: Record<string, { ppl: number; updated: string } | null> = {
      E10: null, E5: null, B7: null, SDV: null,
    };
    for (const p of prices ?? []) {
      priceMap[p.fuel_type] = { ppl: Number(p.price_ppl), updated: p.reported_at };
    }

    // Group history by fuel type
    const historyMap: Record<string, Array<{ price_ppl: number; recorded_at: string }>> = {
      E10: [], E5: [], B7: [], SDV: [],
    };
    for (const h of history ?? []) {
      if (historyMap[h.fuel_type]) {
        historyMap[h.fuel_type].push({
          price_ppl: Number(h.price_ppl),
          recorded_at: h.recorded_at,
        });
      }
    }

    // Extract lat/lng from PostGIS geography
    const lat = station.lat ?? station.latitude;
    const lng = station.lng ?? station.longitude;

    return jsonResponse({
      station: {
        id: station.id,
        brand: station.brand,
        name: station.name,
        address: station.address,
        postcode: station.postcode,
        lat,
        lng,
        prices: priceMap,
        opening_hours: station.opening_hours,
        amenities: station.amenities,
        source: station.source,
        distance_miles: null,
        created_at: station.created_at,
        updated_at: station.updated_at,
      },
      price_history: historyMap,
    });
  });
}
