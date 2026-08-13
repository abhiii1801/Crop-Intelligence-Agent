-- Initial Schema for Crop Intelligence Agent

CREATE TABLE IF NOT EXISTS farmers (
    farmer_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    region TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fields (
    field_id TEXT PRIMARY KEY,
    farmer_id TEXT REFERENCES farmers(farmer_id) ON DELETE CASCADE,
    field_name TEXT,
    latitude FLOAT,
    longitude FLOAT,
    area_hectares FLOAT,
    soil_type TEXT,
    irrigation_type TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS crop_cycles (
    cycle_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    crop TEXT NOT NULL,
    variety TEXT,
    season TEXT,
    sowing_date DATE,
    harvest_date DATE,
    expected_yield_tons FLOAT,
    actual_yield_tons FLOAT
);

CREATE TABLE IF NOT EXISTS weather_daily (
    weather_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    temperature_avg FLOAT,
    temperature_min FLOAT,
    temperature_max FLOAT,
    humidity FLOAT,
    rainfall_mm FLOAT,
    wind_speed FLOAT,
    solar_radiation FLOAT
);

CREATE TABLE IF NOT EXISTS soil_measurements (
    measurement_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    soil_moisture FLOAT,
    ph FLOAT,
    nitrogen FLOAT,
    phosphorus FLOAT,
    potassium FLOAT,
    organic_matter FLOAT
);

CREATE TABLE IF NOT EXISTS crop_health (
    health_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    ndvi FLOAT,
    ndwi FLOAT,
    evi FLOAT,
    plant_height FLOAT,
    canopy_cover FLOAT
);

CREATE TABLE IF NOT EXISTS irrigation_events (
    irrigation_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    water_liters FLOAT,
    duration_minutes INT,
    method TEXT
);

CREATE TABLE IF NOT EXISTS fertilizer_events (
    fertilizer_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    fertilizer_type TEXT,
    nitrogen_kg FLOAT,
    phosphorus_kg FLOAT,
    potassium_kg FLOAT
);

CREATE TABLE IF NOT EXISTS yield_history (
    yield_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    crop TEXT,
    season TEXT,
    yield_tons FLOAT,
    yield_per_hectare FLOAT
);

CREATE TABLE IF NOT EXISTS predictions (
    prediction_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    prediction_date DATE NOT NULL,
    predicted_yield FLOAT,
    lower_bound FLOAT,
    upper_bound FLOAT,
    model_version TEXT
);

CREATE TABLE IF NOT EXISTS anomalies (
    anomaly_id SERIAL PRIMARY KEY,
    field_id TEXT REFERENCES fields(field_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    metric TEXT,
    observed_value FLOAT,
    expected_value FLOAT,
    severity TEXT,
    score FLOAT
);

CREATE TABLE IF NOT EXISTS research_findings (
    finding_id SERIAL PRIMARY KEY,
    question TEXT NOT NULL,
    source_url TEXT,
    source_title TEXT,
    claim TEXT,
    relevance_score FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
