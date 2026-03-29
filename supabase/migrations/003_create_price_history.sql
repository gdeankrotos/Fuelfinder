CREATE TABLE price_history (
    id              BIGSERIAL PRIMARY KEY,
    station_id      TEXT REFERENCES stations(id) ON DELETE CASCADE,
    fuel_type       TEXT NOT NULL CHECK (fuel_type IN ('E10', 'E5', 'B7', 'SDV')),
    price_ppl       NUMERIC(5,1) NOT NULL,
    recorded_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_history_station_fuel ON price_history(station_id, fuel_type, recorded_at DESC);
CREATE INDEX idx_history_recorded ON price_history(recorded_at);
