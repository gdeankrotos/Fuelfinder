// ---- Fuel Types ----

export type FuelType = "E10" | "E5" | "B7" | "SDV";

export const FUEL_TYPES: Record<FuelType, { label: string; description: string }> = {
  E10: { label: "Unleaded", description: "Standard petrol (up to 10% ethanol)" },
  E5: { label: "Premium", description: "Premium petrol (up to 5% ethanol)" },
  B7: { label: "Diesel", description: "Standard diesel (up to 7% biodiesel)" },
  SDV: { label: "Super Diesel", description: "Premium diesel variant" },
};

// ---- Station ----

export interface Station {
  id: string;
  brand: string;
  name: string | null;
  address: string;
  postcode: string;
  lat: number;
  lng: number;
  opening_hours: OpeningHours | null;
  amenities: string[] | null;
  source: "fuel_finder" | "retailer_feed";
  created_at: string;
  updated_at: string;
}

export interface OpeningHours {
  mon_fri?: string;
  sat?: string;
  sun?: string;
  [key: string]: string | undefined;
}

// ---- Prices ----

export interface FuelPrice {
  ppl: number; // pence per litre
  updated: string; // ISO 8601 timestamp
}

export interface StationPrices {
  E10: FuelPrice | null;
  E5: FuelPrice | null;
  B7: FuelPrice | null;
  SDV: FuelPrice | null;
}

export interface StationWithPrices extends Station {
  prices: StationPrices;
  distance_miles: number | null;
}

// ---- Price History ----

export interface PriceHistoryPoint {
  price_ppl: number;
  recorded_at: string;
}

// ---- API Response Types ----

export interface NearbyResponse {
  stations: StationWithPrices[];
  meta: {
    total: number;
    returned: number;
    radius_miles: number;
    fuel_sorted_by: FuelType;
    cached_at: string;
  };
}

export interface StationDetailResponse {
  station: StationWithPrices;
  price_history?: Record<FuelType, PriceHistoryPoint[]>;
}

export interface PriceHistoryResponse {
  station_id: string;
  fuel_type: FuelType;
  days: number;
  history: PriceHistoryPoint[];
}

export interface BulkStationsResponse {
  stations: Station[];
  meta: {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
  };
}

export interface ErrorResponse {
  error: string;
  message: string;
  status: number;
}
