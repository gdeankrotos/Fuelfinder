/**
 * Main ingestion orchestrator.
 *
 * Called by the Vercel cron endpoint every 5 minutes.
 * Fetches data from the Fuel Finder API (primary) or retailer feeds (fallback),
 * normalises it, and upserts into Supabase.
 */

import { getAccessToken, fetchStations, fetchPrices } from "./fuel-finder-client";
import { fetchAllRetailerFeeds } from "./retailer-feeds";
import {
  transformFuelFinderStations,
  transformFuelFinderPrices,
  transformRetailerFeed,
  type NormalisedStation,
  type NormalisedPrice,
} from "./transform";

export interface SupabaseClient {
  from(table: string): {
    upsert(data: Record<string, unknown>[], options?: { onConflict: string }): Promise<{ error: unknown }>;
    select(columns: string): {
      in(column: string, values: string[]): Promise<{ data: Record<string, unknown>[] | null; error: unknown }>;
    };
    insert(data: Record<string, unknown>[]): Promise<{ error: unknown }>;
  };
  rpc(name: string, params: Record<string, unknown>): Promise<{ error: unknown }>;
}

interface IngestResult {
  source: "fuel_finder" | "retailer_feeds";
  stations_upserted: number;
  prices_upserted: number;
  history_recorded: number;
  errors: string[];
}

export async function runIngestion(
  supabase: SupabaseClient,
  config: {
    fuelFinderClientId: string;
    fuelFinderClientSecret: string;
  },
): Promise<IngestResult> {
  const errors: string[] = [];
  let stations: NormalisedStation[] = [];
  let prices: NormalisedPrice[] = [];
  let source: "fuel_finder" | "retailer_feeds" = "fuel_finder";

  // Try Fuel Finder API first
  try {
    const token = await getAccessToken(config.fuelFinderClientId, config.fuelFinderClientSecret);
    const [rawStations, rawPrices] = await Promise.all([
      fetchStations(token),
      fetchPrices(token),
    ]);
    stations = transformFuelFinderStations(rawStations);
    prices = transformFuelFinderPrices(rawPrices);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(`Fuel Finder API failed: ${message}`);

    // Fallback to retailer feeds
    try {
      source = "retailer_feeds";
      const feeds = await fetchAllRetailerFeeds();
      for (const feed of feeds) {
        const transformed = transformRetailerFeed(feed.retailer, feed.data);
        stations.push(...transformed.stations);
        prices.push(...transformed.prices);
      }
    } catch (fallbackErr) {
      const msg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
      errors.push(`Retailer feeds also failed: ${msg}`);
      return { source, stations_upserted: 0, prices_upserted: 0, history_recorded: 0, errors };
    }
  }

  // Upsert stations
  let stationsUpserted = 0;
  if (stations.length > 0) {
    // Batch in chunks of 500
    for (let i = 0; i < stations.length; i += 500) {
      const batch = stations.slice(i, i + 500);
      const { error } = await supabase.rpc("upsert_stations", {
        stations_data: batch.map((s) => ({
          id: s.id,
          brand: s.brand,
          name: s.name,
          address: s.address,
          postcode: s.postcode,
          lng: s.longitude,
          lat: s.latitude,
          opening_hours: s.opening_hours,
          amenities: s.amenities,
          source: s.source,
        })),
      });
      if (error) {
        errors.push(`Station upsert batch error: ${JSON.stringify(error)}`);
      } else {
        stationsUpserted += batch.length;
      }
    }
  }

  // Fetch existing prices to detect changes (for price history)
  let historyRecorded = 0;
  const priceStationIds = [...new Set(prices.map((p) => p.station_id))];

  // Get existing prices for comparison
  const { data: existingPrices } = await supabase
    .from("fuel_prices")
    .select("station_id,fuel_type,price_ppl")
    .in("station_id", priceStationIds.slice(0, 1000)); // Limit for query size

  const existingMap = new Map<string, number>();
  if (existingPrices) {
    for (const ep of existingPrices) {
      existingMap.set(`${ep.station_id}:${ep.fuel_type}`, ep.price_ppl as number);
    }
  }

  // Detect price changes for history
  const historyEntries: { station_id: string; fuel_type: string; price_ppl: number }[] = [];
  for (const p of prices) {
    const key = `${p.station_id}:${p.fuel_type}`;
    const existing = existingMap.get(key);
    if (existing !== undefined && existing !== p.price_ppl) {
      historyEntries.push({
        station_id: p.station_id,
        fuel_type: p.fuel_type,
        price_ppl: p.price_ppl,
      });
    }
  }

  // Insert price history
  if (historyEntries.length > 0) {
    for (let i = 0; i < historyEntries.length; i += 500) {
      const batch = historyEntries.slice(i, i + 500);
      const { error } = await supabase.from("price_history").insert(batch);
      if (error) {
        errors.push(`History insert error: ${JSON.stringify(error)}`);
      } else {
        historyRecorded += batch.length;
      }
    }
  }

  // Upsert current prices
  let pricesUpserted = 0;
  if (prices.length > 0) {
    for (let i = 0; i < prices.length; i += 500) {
      const batch = prices.slice(i, i + 500);
      const { error } = await supabase
        .from("fuel_prices")
        .upsert(
          batch.map((p) => ({
            station_id: p.station_id,
            fuel_type: p.fuel_type,
            price_ppl: p.price_ppl,
            reported_at: p.reported_at,
            fetched_at: new Date().toISOString(),
          })),
          { onConflict: "station_id,fuel_type" },
        );
      if (error) {
        errors.push(`Price upsert batch error: ${JSON.stringify(error)}`);
      } else {
        pricesUpserted += batch.length;
      }
    }
  }

  return {
    source,
    stations_upserted: stationsUpserted,
    prices_upserted: pricesUpserted,
    history_recorded: historyRecorded,
    errors,
  };
}
