import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "./rate-limit";
import type { ErrorResponse } from "@fuelfinder/shared/types";

/** Standard JSON response with CORS headers. */
export function jsonResponse(data: unknown, status: number = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "X-API-Key, Content-Type",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
    },
  });
}

export function errorResponse(error: string, message: string, status: number): NextResponse {
  const body: ErrorResponse = { error, message, status };
  return jsonResponse(body, status);
}

/** Wrap an API handler with rate limiting and CORS. */
export async function withRateLimit(
  req: NextRequest,
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "X-API-Key, Content-Type",
      },
    });
  }

  const { limited, response } = await checkRateLimit(req);
  if (limited && response) return response;

  return handler();
}

/** Parse and validate common query parameters. */
export function parseCoords(params: URLSearchParams): { lat: number; lng: number } | null {
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

export function parseFuelType(params: URLSearchParams): string {
  const fuel = (params.get("fuel") ?? "E10").toUpperCase();
  if (!["E10", "E5", "B7", "SDV"].includes(fuel)) return "E10";
  return fuel;
}

export function parseLimit(params: URLSearchParams, defaultVal: number = 20, max: number = 100): number {
  const limit = Number(params.get("limit") ?? defaultVal);
  return Math.min(Math.max(1, isNaN(limit) ? defaultVal : limit), max);
}

export function parseRadius(params: URLSearchParams, defaultVal: number = 5, max: number = 50): number {
  const radius = Number(params.get("radius") ?? defaultVal);
  return Math.min(Math.max(0.1, isNaN(radius) ? defaultVal : radius), max);
}
