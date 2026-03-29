/**
 * Normalise data from different sources (Fuel Finder API, retailer JSON feeds)
 * into our unified schema for database insertion.
 */

import type { FuelType } from "@fuelfinder/shared/types";
import type { FuelFinderStation, FuelFinderPrice } from "./fuel-finder-client";

// ---- Normalised types for DB insertion ----

export interface NormalisedStation {
  id: string;
  brand: string;
  name: string | null;
  address: string;
  postcode: string;
  latitude: number;
  longitude: number;
  opening_hours: Record<string, string> | null;
  amenities: string[] | null;
  source: "fuel_finder" | "retailer_feed";
}

export interface NormalisedPrice {
  station_id: string;
  fuel_type: FuelType;
  price_ppl: number;
  reported_at: string;
}

// ---- Transform Fuel Finder API data ----

export function transformFuelFinderStations(stations: FuelFinderStation[]): NormalisedStation[] {
  return stations.map((s) => ({
    id: s.site_id,
    brand: s.brand,
    name: s.site_name ?? null,
    address: s.address,
    postcode: s.postcode,
    latitude: s.latitude,
    longitude: s.longitude,
    opening_hours: s.opening_hours ?? null,
    amenities: s.amenities ?? null,
    source: "fuel_finder" as const,
  }));
}

export function transformFuelFinderPrices(prices: FuelFinderPrice[]): NormalisedPrice[] {
  const result: NormalisedPrice[] = [];
  const validTypes = new Set(["E10", "E5", "B7", "SDV"]);

  for (const p of prices) {
    for (const [type, ppl] of Object.entries(p.prices)) {
      if (validTypes.has(type) && ppl != null && ppl > 0) {
        result.push({
          station_id: p.site_id,
          fuel_type: type as FuelType,
          price_ppl: Number(ppl),
          reported_at: p.last_updated,
        });
      }
    }
  }

  return result;
}

// ---- Transform retailer feed data ----

interface RawRetailerEntry {
  site_id?: string;
  brand?: string;
  address?: string;
  postcode?: string;
  location?: { latitude: number | string; longitude: number | string };
  latitude?: number | string;
  longitude?: number | string;
  prices?: Record<string, number | string | null>;
  last_updated?: string;
  [key: string]: unknown;
}

export function transformRetailerFeed(
  retailer: string,
  entries: RawRetailerEntry[],
): { stations: NormalisedStation[]; prices: NormalisedPrice[] } {
  const stations: NormalisedStation[] = [];
  const prices: NormalisedPrice[] = [];
  const validTypes = new Set(["E10", "E5", "B7", "SDV"]);

  for (const entry of entries) {
    const id = entry.site_id ?? `${retailer}_${stations.length}`;
    const lat = Number(entry.location?.latitude ?? entry.latitude);
    const lng = Number(entry.location?.longitude ?? entry.longitude);

    if (!id || isNaN(lat) || isNaN(lng) || !entry.postcode) continue;

    stations.push({
      id,
      brand: entry.brand ?? retailer,
      name: null,
      address: entry.address ?? "",
      postcode: entry.postcode,
      latitude: lat,
      longitude: lng,
      opening_hours: null,
      amenities: null,
      source: "retailer_feed",
    });

    if (entry.prices && typeof entry.prices === "object") {
      for (const [type, ppl] of Object.entries(entry.prices)) {
        const upperType = type.toUpperCase();
        if (validTypes.has(upperType) && ppl != null && Number(ppl) > 0) {
          prices.push({
            station_id: id,
            fuel_type: upperType as FuelType,
            price_ppl: Number(ppl),
            reported_at: entry.last_updated ?? new Date().toISOString(),
          });
        }
      }
    }
  }

  return { stations, prices };
}
