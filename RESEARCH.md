# FuelFinder UK - Research & App Proposal

## 1. Background: UK Fuel Price Transparency Law

On **2 February 2026**, the **Motor Fuel Price (Open Data) Regulations 2025** came into force, making it a legal requirement for every petrol filling station in the UK to report their fuel prices within **30 minutes** of any price change.

### Key Facts
- **Legislation:** Motor Fuel Price (Open Data) Regulations 2025, enacted under Part 1 of the Data (Use and Access) Act 2025
- **Enforcer:** Competition and Markets Authority (CMA)
- **Aggregator:** VE3 Global Ltd (appointed by the Secretary of State to collect and publish the data)
- **Coverage:** All petrol filling stations in England, Scotland, Wales, and Northern Ireland
- **Penalties:** Up to 1% of global turnover (fixed) or 5% daily for non-compliance
- **Origin:** Recommended by the CMA's 2023 road fuel market study, which found weakened competition since 2019

### What Must Be Reported
| Category | Details |
|---|---|
| **Registration info** | Trading name, address, latitude/longitude, usual trading hours, amenities/facilities, contact details |
| **Price info** | Price per litre for each grade of motor fuel, updated within 30 minutes of any change |
| **Fuel types** | E10 (standard petrol), E5 (premium petrol), B7 (diesel), SDV (super diesel) |

### Consumer Benefit
The CMA estimates drivers could save **~£4.50 per tank** (£40/year) by choosing the cheapest station within a short radius.

---

## 2. Where the Data Is Published

### Primary Source: Official Fuel Finder API (GOV.UK)

The government operates an official REST API via the Fuel Finder service:

- **Developer portal:** https://www.developer.fuel-finder.service.gov.uk/apicontent
- **Public API docs:** https://www.developer.fuel-finder.service.gov.uk/public-api
- **GOV.UK guidance:** https://www.gov.uk/guidance/access-the-latest-fuel-prices-and-forecourt-data-via-api-or-email

**Authentication:** OAuth 2.0 (client credentials flow)
- Requires a GOV.UK One Login account
- Register your application to get a `client_id` and `client_secret`
- Exchange credentials for a short-lived OAuth token

**Known API Endpoints:**
| Endpoint | Description |
|---|---|
| `GET /api/v1/pfs` | Station metadata (name, address, lat/lng, hours, amenities) |
| `GET /api/v1/pfs/fuel-prices` | Current fuel prices for all stations |

**Also available as:**
- Downloadable CSV file (updated twice daily)
- Email subscription with link to latest CSV

### Secondary Source: Individual Retailer JSON Feeds (CMA Interim Scheme)

Before the official API launched, the CMA ran a voluntary scheme where retailers published their own JSON feeds. These are listed on https://www.gov.uk/guidance/access-fuel-price-data and include:

| Retailer | JSON Feed URL |
|---|---|
| Applegreen | `https://applegreenstores.com/fuel-prices/data.json` |
| Ascona Group | `https://fuelprices.asconagroup.co.uk/newfuel.json` |
| Asda | `https://storelocator.asda.com/fuel_prices_data.json` |
| BP | `https://www.bp.com/en_gb/united-kingdom/home/fuelprices/fuel_prices_data.json` |
| Esso | `https://fuelprices.esso.co.uk/latestdata.json` |
| Jet | `https://jetlocal.co.uk/fuel_prices_data.json` |
| Morrisons | `https://www.morrisons.com/fuel-prices/fuel.json` |
| Motor Fuel Group | `https://fuel.motorfuelgroup.com/fuel_prices_data.json` |
| Rontec | `https://www.rontec-servicestations.co.uk/fuel-prices/data/fuel_prices_data.json` |
| Tesco | `https://www.tesco.com/fuel_prices/fuel_prices_data.json` |

> **Note:** The statutory Fuel Finder API now supersedes these voluntary feeds with complete UK-wide coverage.

### Third-Party APIs

| Provider | URL | Auth | Notes |
|---|---|---|---|
| CheckFuelPrices.co.uk | `checkfuelprices.co.uk/api/widget/stations?lat={lat}&lng={lng}&fuel={type}` | None (free) | No API key required, 4000+ stations |
| PetrolPrices.co.uk | petrolprices.co.uk | Account required | Updates from Fuel Finder API every ~15 min |
| uk-fuel-prices-api (PyPI) | pypi.org/project/uk-fuel-prices-api | None | Python package wrapping gov feeds |

### JSON Data Schema (per station)

```json
{
  "site_id": "gcw37q9jvpy1",
  "brand": "Tesco",
  "address": "123 High Street",
  "postcode": "SW1A 1AA",
  "latitude": 51.5074,
  "longitude": -0.1278,
  "prices": {
    "E10": 132.9,
    "E5": 142.9,
    "B7": 139.9,
    "SDV": 149.9
  },
  "last_updated": "28/03/2026 14:30:00"
}
```

**Fuel type codes:**
- **E10** - Standard unleaded petrol (up to 10% ethanol)
- **E5** - Premium unleaded petrol (up to 5% ethanol)
- **B7** - Standard diesel (up to 7% biodiesel)
- **SDV** - Super diesel variant (premium diesel)

---

## 3. App Proposal: FuelFinder UK

### Vision
A simple, fast app that shows users the cheapest fuel near them on a map, available as a **web app** (Progressive Web App) and **mobile app** (iOS/Android via React Native or Expo).

### Core Features (MVP)

1. **Map View** - Interactive map showing nearby fuel stations with colour-coded price pins (green = cheap, red = expensive)
2. **List View** - Sorted list of nearby stations by price (cheapest first), with distance shown
3. **Location-based Search** - Auto-detect user location via GPS, or manual postcode/town search
4. **Fuel Type Selector** - Toggle between E10, E5, B7, SDV
5. **Station Details** - Tap a station to see: all fuel prices, address, brand, opening hours, last updated time
6. **Price Alerts** (stretch) - Notify users when fuel drops below a threshold near them

### Recommended Tech Stack

```
┌─────────────────────────────────────────────────┐
│                   FRONTEND                       │
│                                                  │
│  Web: Next.js (React) + PWA                      │
│  Mobile: React Native / Expo                     │
│  Maps: Mapbox GL JS / React Native Maps          │
│  State: Zustand or React Query                   │
│                                                  │
├─────────────────────────────────────────────────┤
│                   BACKEND                        │
│                                                  │
│  API Server: Node.js (Express/Fastify)           │
│  or: Next.js API Routes (simpler)                │
│  Database: PostgreSQL + PostGIS                   │
│  Cache: Redis (cache prices, 5-min TTL)          │
│  Auth: OAuth 2.0 client for Fuel Finder API      │
│                                                  │
├─────────────────────────────────────────────────┤
│                 DATA SOURCES                     │
│                                                  │
│  Primary: GOV.UK Fuel Finder API (OAuth 2.0)     │
│  Fallback: Individual retailer JSON feeds        │
│  Enrichment: CheckFuelPrices.co.uk free API      │
│                                                  │
└─────────────────────────────────────────────────┘
```

### Why This Stack?

| Choice | Rationale |
|---|---|
| **Next.js** | Single codebase for web + API routes; excellent PWA support; deploy to Vercel for free tier |
| **React Native / Expo** | Share ~70% of business logic with web app; one codebase for iOS + Android; Expo simplifies app store submission |
| **PostgreSQL + PostGIS** | Spatial queries (`ST_DWithin`) for "stations within X miles" are blazing fast |
| **Redis cache** | Fuel prices update at most every 30 min; caching avoids hammering the API and keeps responses fast |
| **Mapbox** | Free tier covers 50k map loads/month; better customisation than Google Maps; lower cost at scale |

### Architecture

```
User Device (Web/Mobile)
    │
    ▼
┌──────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│  Next.js /   │────▶│  Backend API     │────▶│  PostgreSQL+PostGIS │
│  Expo App    │     │  (API Routes)    │     │  (Station + Price   │
│              │◀────│                  │◀────│   data)             │
└──────────────┘     │  Redis Cache     │     └─────────────────────┘
                     └────────┬─────────┘
                              │
                     ┌────────▼─────────┐
                     │  Data Ingestion   │
                     │  Worker (cron)    │
                     │                  │
                     │  Every 5 min:    │
                     │  1. Auth → OAuth │
                     │  2. Fetch prices │
                     │  3. Upsert DB    │
                     │  4. Bust cache   │
                     └──────────────────┘
                              │
                     ┌────────▼─────────┐
                     │ GOV.UK Fuel      │
                     │ Finder API       │
                     │ /api/v1/pfs/     │
                     │  fuel-prices     │
                     └──────────────────┘
```

### Data Ingestion Strategy

1. **Cron worker** runs every 5 minutes
2. Authenticates with the Fuel Finder API via OAuth 2.0 (`client_id` + `client_secret`)
3. Fetches all station metadata (`/api/v1/pfs`) and current prices (`/api/v1/pfs/fuel-prices`)
4. Upserts into PostgreSQL (stations table + prices table)
5. Invalidates Redis cache for affected regions
6. Stores price history for trend analysis (future feature)

### Database Schema (simplified)

```sql
CREATE TABLE stations (
    id          TEXT PRIMARY KEY,    -- site_id from API
    brand       TEXT NOT NULL,
    name        TEXT,
    address     TEXT NOT NULL,
    postcode    TEXT NOT NULL,
    location    GEOGRAPHY(POINT, 4326) NOT NULL,  -- PostGIS
    hours       JSONB,
    amenities   JSONB,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_stations_location ON stations USING GIST(location);
CREATE INDEX idx_stations_postcode ON stations(postcode);

CREATE TABLE fuel_prices (
    station_id  TEXT REFERENCES stations(id),
    fuel_type   TEXT NOT NULL,       -- E10, E5, B7, SDV
    price_ppl   NUMERIC(5,1) NOT NULL,  -- pence per litre
    updated_at  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (station_id, fuel_type)
);

CREATE INDEX idx_fuel_prices_type_price ON fuel_prices(fuel_type, price_ppl);

-- Optional: price history for trends
CREATE TABLE price_history (
    station_id  TEXT REFERENCES stations(id),
    fuel_type   TEXT NOT NULL,
    price_ppl   NUMERIC(5,1) NOT NULL,
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Key API Endpoints (Our App)

```
GET /api/stations/nearby?lat={lat}&lng={lng}&radius={miles}&fuel={type}
    → Returns stations sorted by price within radius

GET /api/stations/{id}
    → Returns full station details + all fuel prices

GET /api/prices/cheapest?postcode={postcode}&fuel={type}&limit={n}
    → Returns N cheapest stations near a postcode
```

### App Store Deployment

| Platform | Approach | Store |
|---|---|---|
| **Web** | Next.js deployed to Vercel/Cloudflare; PWA manifest for "Add to Home Screen" | N/A (direct URL) |
| **iOS** | Expo / React Native; submit to App Store via Expo EAS Build | Apple App Store |
| **Android** | Expo / React Native; submit to Google Play via Expo EAS Build | Google Play Store |
| **PWA Store** | PWABuilder can wrap the PWA for Microsoft Store | Microsoft Store |

### Alternative: Simpler Approach (No Backend)

For a faster MVP, skip the backend entirely:

1. **Web app** calls the CheckFuelPrices.co.uk free API directly from the browser
2. No database, no cron job, no OAuth setup
3. Just a static React/Next.js app deployed to Vercel
4. Pros: Ship in days, zero infrastructure cost
5. Cons: Dependent on third-party API availability; limited to their data; can't add custom features like price history

### Development Phases

#### Phase 1: MVP (2-3 weeks)
- [ ] Set up Next.js project with PWA support
- [ ] Register for GOV.UK One Login + Fuel Finder API credentials
- [ ] Build data ingestion worker (fetch + store prices)
- [ ] Implement `/api/stations/nearby` endpoint with PostGIS
- [ ] Build map view with station pins (Mapbox)
- [ ] Build list view sorted by price
- [ ] GPS location detection + postcode search
- [ ] Deploy web app to Vercel

#### Phase 2: Mobile App (2 weeks)
- [ ] Set up Expo/React Native project sharing components
- [ ] Implement native map view (react-native-maps)
- [ ] Add navigation/directions to station
- [ ] Submit to App Store + Google Play via EAS Build

#### Phase 3: Enhanced Features (ongoing)
- [ ] Price alerts / notifications
- [ ] Price history charts (7-day / 30-day trends)
- [ ] Favourite stations
- [ ] Route planning (cheapest fuel along a journey)
- [ ] Fuel cost calculator (distance × consumption × price)
- [ ] Dark mode

### Cost Estimate (Monthly, at scale)

| Service | Free Tier | Paid Estimate |
|---|---|---|
| Vercel (hosting) | Hobby plan free | ~£16/mo Pro |
| PostgreSQL (Supabase/Neon) | 500MB free | ~£20/mo |
| Redis (Upstash) | 10k commands/day free | ~£8/mo |
| Mapbox | 50k loads/month free | ~£40/mo at 200k loads |
| Expo EAS Build | 30 builds/month free | ~£8/mo |
| **Total** | **£0 for MVP** | **~£92/mo at scale** |

### Monetisation Options
- **Free with ads** - Banner ads on list view (not map)
- **Premium tier** - Ad-free + price alerts + route planning (£1.99/month or £14.99/year)
- **Affiliate** - Link to fuel card providers or loyalty programs

---

## 4. Sources

- [The Motor Fuel Price (Open Data) Regulations 2025](https://www.legislation.gov.uk/ukdsi/2025/9780348275308)
- [GOV.UK: Access fuel price data](https://www.gov.uk/guidance/access-fuel-price-data)
- [GOV.UK: Access the latest fuel prices via API or email](https://www.gov.uk/guidance/access-the-latest-fuel-prices-and-forecourt-data-via-api-or-email)
- [Fuel Finder Developer Portal - REST API](https://www.developer.fuel-finder.service.gov.uk/apicontent)
- [Fuel Finder Developer Portal - Public API](https://www.developer.fuel-finder.service.gov.uk/public-api)
- [Fuel Industry UK - Fuel Finder Scheme Information](https://www.fuelsindustryuk.org/consumer-information/fuel-finder-scheme-essential-information-for-industry-and-consumers/)
- [CheckFuelPrices.co.uk - Free Developers API](https://checkfuelprices.co.uk/developers)
- [PetrolPrices.co.uk - How We Get Fuel Prices](https://petrolprices.co.uk/how-we-get-fuel-prices.php)
- [Hansard - Motor Fuel Price (Open Data) Regulations 2025 debate](https://hansard.parliament.uk/Lords/2025-12-04/debates/ADAB5324-E8DF-4F71-88CF-DD220699138E/MotorFuelPrice(OpenData)Regulations2025)
- [CMA Road Fuel Monitoring Annual Report 2025](https://assets.publishing.service.gov.uk/media/694567151a2e540ccd8a540f/Road_fuel_annual_report__1_.pdf)
- [GitHub: Fuel-Prices-UK Home Assistant Integration](https://github.com/beecho01/Fuel-Prices-UK)
- [Fuel Finder UK Blog - API Integration](https://www.fuel-finder.uk/blog/official-fuel-finder-government-scheme-api-integrated/)
