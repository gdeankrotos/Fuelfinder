/**
 * OAuth 2.0 client for the GOV.UK Fuel Finder API.
 *
 * Auth flow: client_credentials grant → access token
 * Endpoints:
 *   GET /api/v1/pfs           → station metadata
 *   GET /api/v1/pfs/fuel-prices → current prices
 */

const TOKEN_URL = "https://fuel-finder.service.gov.uk/oauth/token";
const API_BASE = "https://fuel-finder.service.gov.uk";

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface FuelFinderStation {
  site_id: string;
  brand: string;
  site_name?: string;
  address: string;
  postcode: string;
  latitude: number;
  longitude: number;
  opening_hours?: Record<string, string>;
  amenities?: string[];
}

interface FuelFinderPrice {
  site_id: string;
  prices: {
    E10?: number;
    E5?: number;
    B7?: number;
    SDV?: number;
  };
  last_updated: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getAccessToken(clientId: string, clientSecret: string): Promise<string> {
  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!res.ok) {
    throw new Error(`OAuth token request failed: ${res.status} ${await res.text()}`);
  }

  const data: TokenResponse = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

export async function fetchStations(accessToken: string): Promise<FuelFinderStation[]> {
  const stations: FuelFinderStation[] = [];
  let url: string | null = `${API_BASE}/api/v1/pfs`;

  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Fuel Finder stations fetch failed: ${res.status}`);
    }
    const data = await res.json();
    stations.push(...(data.items ?? data.stations ?? data));

    // Handle pagination if the API returns a next link
    url = data.next ?? null;
  }

  return stations;
}

export async function fetchPrices(accessToken: string): Promise<FuelFinderPrice[]> {
  const prices: FuelFinderPrice[] = [];
  let url: string | null = `${API_BASE}/api/v1/pfs/fuel-prices`;

  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Fuel Finder prices fetch failed: ${res.status}`);
    }
    const data = await res.json();
    prices.push(...(data.items ?? data.prices ?? data));

    url = data.next ?? null;
  }

  return prices;
}

export type { FuelFinderStation, FuelFinderPrice };
