CREATE TABLE fuel_prices (
    station_id      TEXT REFERENCES stations(id) ON DELETE CASCADE,
    fuel_type       TEXT NOT NULL CHECK (fuel_type IN ('E10', 'E5', 'B7', 'SDV')),
    price_ppl       NUMERIC(5,1) NOT NULL,
    reported_at     TIMESTAMPTZ NOT NULL,
    fetched_at      TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (station_id, fuel_type)
);

CREATE INDEX idx_prices_fuel_price ON fuel_prices(fuel_type, price_ppl);
CREATE INDEX idx_prices_station ON fuel_prices(station_id);
