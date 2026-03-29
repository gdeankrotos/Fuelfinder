-- RPC function for finding nearby stations sorted by price.
-- Used by /api/v1/stations/nearby, /api/v1/stations/search, and /api/v1/prices/cheapest.
CREATE OR REPLACE FUNCTION nearby_stations(
    user_lat DOUBLE PRECISION,
    user_lng DOUBLE PRECISION,
    radius_metres DOUBLE PRECISION DEFAULT 8046.72, -- 5 miles
    fuel_type TEXT DEFAULT 'E10',
    max_results INT DEFAULT 20
)
RETURNS TABLE (
    id TEXT,
    brand TEXT,
    name TEXT,
    address TEXT,
    postcode TEXT,
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    opening_hours JSONB,
    distance_miles DOUBLE PRECISION,
    e10_ppl NUMERIC,
    e10_updated TIMESTAMPTZ,
    e5_ppl NUMERIC,
    e5_updated TIMESTAMPTZ,
    b7_ppl NUMERIC,
    b7_updated TIMESTAMPTZ,
    sdv_ppl NUMERIC,
    sdv_updated TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        s.id,
        s.brand,
        s.name,
        s.address,
        s.postcode,
        ST_Y(s.location::geometry) AS lat,
        ST_X(s.location::geometry) AS lng,
        s.opening_hours,
        ST_Distance(s.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography) / 1609.34 AS distance_miles,
        e10.price_ppl AS e10_ppl,
        e10.reported_at AS e10_updated,
        e5.price_ppl AS e5_ppl,
        e5.reported_at AS e5_updated,
        b7.price_ppl AS b7_ppl,
        b7.reported_at AS b7_updated,
        sdv.price_ppl AS sdv_ppl,
        sdv.reported_at AS sdv_updated
    FROM stations s
    LEFT JOIN fuel_prices e10 ON e10.station_id = s.id AND e10.fuel_type = 'E10'
    LEFT JOIN fuel_prices e5 ON e5.station_id = s.id AND e5.fuel_type = 'E5'
    LEFT JOIN fuel_prices b7 ON b7.station_id = s.id AND b7.fuel_type = 'B7'
    LEFT JOIN fuel_prices sdv ON sdv.station_id = s.id AND sdv.fuel_type = 'SDV'
    WHERE ST_DWithin(
        s.location,
        ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
        radius_metres
    )
    ORDER BY
        CASE fuel_type
            WHEN 'E10' THEN e10.price_ppl
            WHEN 'E5' THEN e5.price_ppl
            WHEN 'B7' THEN b7.price_ppl
            WHEN 'SDV' THEN sdv.price_ppl
        END ASC NULLS LAST,
        distance_miles ASC
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql STABLE;
