/**
 * Fallback: Fetch fuel prices directly from individual retailer JSON feeds.
 * Used when the Fuel Finder API is unavailable.
 *
 * These URLs are listed on https://www.gov.uk/guidance/access-fuel-price-data
 */

export interface RetailerFeedStation {
  site_id: string;
  brand: string;
  address: string;
  postcode: string;
  location: { latitude: number; longitude: number };
  prices: Array<{
    type: string; // E10, E5, B7, SDV
    price: number;
    updated: string;
  }>;
}

interface RawRetailerEntry {
  site_id?: string;
  brand?: string;
  address?: string;
  postcode?: string;
  location?: { latitude: number | string; longitude: number | string };
  latitude?: number | string;
  longitude?: number | string;
  prices?: Record<string, number | string | null> | Array<{ type: string; price: number | string; updated?: string }>;
  last_updated?: string;
  [key: string]: unknown;
}

const RETAILER_FEEDS: Record<string, string> = {
  applegreen: "https://applegreenstores.com/fuel-prices/data.json",
  ascona: "https://fuelprices.asconagroup.co.uk/newfuel.json",
  asda: "https://storelocator.asda.com/fuel_prices_data.json",
  bp: "https://www.bp.com/en_gb/united-kingdom/home/fuelprices/fuel_prices_data.json",
  esso: "https://fuelprices.esso.co.uk/latestdata.json",
  jet: "https://jetlocal.co.uk/fuel_prices_data.json",
  morrisons: "https://www.morrisons.com/fuel-prices/fuel.json",
  motorfuelgroup: "https://fuel.motorfuelgroup.com/fuel_prices_data.json",
  rontec: "https://www.rontec-servicestations.co.uk/fuel-prices/data/fuel_prices_data.json",
  tesco: "https://www.tesco.com/fuel_prices/fuel_prices_data.json",
};

export async function fetchRetailerFeed(retailer: string): Promise<RawRetailerEntry[]> {
  const url = RETAILER_FEEDS[retailer];
  if (!url) throw new Error(`Unknown retailer: ${retailer}`);

  const res = await fetch(url, {
    headers: { "User-Agent": "FuelFinder-UK/1.0" },
  });
  if (!res.ok) {
    throw new Error(`${retailer} feed failed: ${res.status}`);
  }

  const data = await res.json();
  // Most feeds return { stations: [...] } or { last_updated: ..., stations: [...] }
  return data.stations ?? data.data ?? data;
}

export async function fetchAllRetailerFeeds(): Promise<{ retailer: string; data: RawRetailerEntry[] }[]> {
  const results = await Promise.allSettled(
    Object.keys(RETAILER_FEEDS).map(async (retailer) => ({
      retailer,
      data: await fetchRetailerFeed(retailer),
    })),
  );

  return results
    .filter((r): r is PromiseFulfilledResult<{ retailer: string; data: RawRetailerEntry[] }> => r.status === "fulfilled")
    .map((r) => r.value);
}

export { RETAILER_FEEDS };
