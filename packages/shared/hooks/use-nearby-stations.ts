import { useQuery } from "@tanstack/react-query";
import type { NearbyResponse, FuelType } from "../types";

interface UseNearbyStationsOptions {
  lat: number | null;
  lng: number | null;
  radius?: number;
  fuel?: FuelType;
  limit?: number;
  baseUrl?: string;
}

export function useNearbyStations({
  lat,
  lng,
  radius = 5,
  fuel = "E10",
  limit = 20,
  baseUrl = "",
}: UseNearbyStationsOptions) {
  return useQuery<NearbyResponse>({
    queryKey: ["stations", "nearby", lat, lng, radius, fuel, limit],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        radius: String(radius),
        fuel,
        limit: String(limit),
      });
      const res = await fetch(`${baseUrl}/api/v1/stations/nearby?${params}`);
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      return res.json();
    },
    enabled: lat !== null && lng !== null,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
  });
}
