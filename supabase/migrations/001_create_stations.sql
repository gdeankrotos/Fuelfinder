-- Enable PostGIS for spatial queries
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE stations (
    id              TEXT PRIMARY KEY,
    brand           TEXT NOT NULL,
    name            TEXT,
    address         TEXT NOT NULL,
    postcode        TEXT NOT NULL,
    location        GEOGRAPHY(POINT, 4326) NOT NULL,
    opening_hours   JSONB,
    amenities       JSONB,
    source          TEXT DEFAULT 'fuel_finder' CHECK (source IN ('fuel_finder', 'retailer_feed')),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_stations_location ON stations USING GIST(location);
CREATE INDEX idx_stations_brand ON stations(brand);
CREATE INDEX idx_stations_postcode ON stations(postcode text_pattern_ops);

-- RPC function for upserting stations (handles PostGIS point creation)
CREATE OR REPLACE FUNCTION upsert_stations(stations_data JSONB)
RETURNS void AS $$
DECLARE
    s JSONB;
BEGIN
    FOR s IN SELECT * FROM jsonb_array_elements(stations_data)
    LOOP
        INSERT INTO stations (id, brand, name, address, postcode, location, opening_hours, amenities, source, updated_at)
        VALUES (
            s->>'id',
            s->>'brand',
            s->>'name',
            s->>'address',
            s->>'postcode',
            ST_SetSRID(ST_MakePoint((s->>'lng')::float, (s->>'lat')::float), 4326)::geography,
            (s->'opening_hours')::jsonb,
            (s->'amenities')::jsonb,
            COALESCE(s->>'source', 'fuel_finder'),
            NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
            brand = EXCLUDED.brand,
            name = COALESCE(EXCLUDED.name, stations.name),
            address = EXCLUDED.address,
            postcode = EXCLUDED.postcode,
            location = EXCLUDED.location,
            opening_hours = COALESCE(EXCLUDED.opening_hours, stations.opening_hours),
            amenities = COALESCE(EXCLUDED.amenities, stations.amenities),
            source = EXCLUDED.source,
            updated_at = NOW();
    END LOOP;
END;
$$ LANGUAGE plpgsql;
