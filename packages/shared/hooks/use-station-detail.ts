import { useQuery } from "@tanstack/react-query";
import type { StationDetailResponse } from "../types";

interface UseStationDetailOptions {
  stationId: string | null;
  baseUrl?: string;
}

export function useStationDetail({ stationId, baseUrl = "" }: UseStationDetailOptions) {
  return useQuery<StationDetailResponse>({
    queryKey: ["stations", stationId],
    queryFn: async () => {
      const res = await fetch(`${baseUrl}/api/v1/stations/${stationId}`);
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      return res.json();
    },
    enabled: stationId !== null,
    staleTime: 5 * 60 * 1000,
  });
}
