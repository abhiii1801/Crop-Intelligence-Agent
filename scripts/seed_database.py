import os
import pandas as pd
import psycopg
from dotenv import load_dotenv
from psycopg.errors import UniqueViolation

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/crop_intelligence")
DATA_DIR = "data/synthetic"

def seed_table(conn, table_name, csv_file, columns):
    path = os.path.join(DATA_DIR, csv_file)
    if not os.path.exists(path):
        print(f"Skipping {table_name}, file not found.")
        return
        
    df = pd.read_csv(path)
    # Replace nan with None
    df = df.where(pd.notnull(df), None)
    
    print(f"Seeding {len(df)} records into {table_name}...")
    with conn.cursor() as cur:
        # Use COPY for fast bulk insert if possible, but execute_batch is easy enough
        cols_str = ', '.join(columns)
        placeholders = ', '.join(['%s'] * len(columns))
        query = f"INSERT INTO {table_name} ({cols_str}) VALUES ({placeholders})"
        
        # Convert df rows to list of tuples
        data = [tuple(x) for x in df[columns].values]
        try:
            cur.executemany(query, data)
        except UniqueViolation:
            print(f"Data for {table_name} already exists, skipping insert.")
            conn.rollback()
            return
        conn.commit()

def seed_database():
    print(f"Connecting to {DATABASE_URL} to seed database...")
    try:
        with psycopg.connect(DATABASE_URL) as conn:
            # Seed order matters due to FK constraints
            seed_table(conn, 'farmers', 'farmers.csv', ['farmer_id', 'name', 'region'])
            seed_table(conn, 'fields', 'fields.csv', ['field_id', 'farmer_id', 'field_name', 'latitude', 'longitude', 'area_hectares', 'soil_type', 'irrigation_type'])
            seed_table(conn, 'crop_cycles', 'crop_cycles.csv', ['field_id', 'crop', 'variety', 'season', 'sowing_date', 'harvest_date', 'expected_yield_tons', 'actual_yield_tons'])
            seed_table(conn, 'weather_daily', 'weather_daily.csv', ['field_id', 'date', 'temperature_avg', 'temperature_min', 'temperature_max', 'humidity', 'rainfall_mm', 'wind_speed', 'solar_radiation'])
            seed_table(conn, 'soil_measurements', 'soil_measurements.csv', ['field_id', 'date', 'soil_moisture', 'ph', 'nitrogen', 'phosphorus', 'potassium', 'organic_matter'])
            seed_table(conn, 'crop_health', 'crop_health.csv', ['field_id', 'date', 'ndvi', 'ndwi', 'evi', 'plant_height', 'canopy_cover'])
            seed_table(conn, 'irrigation_events', 'irrigation_events.csv', ['field_id', 'date', 'water_liters', 'duration_minutes', 'method'])
            seed_table(conn, 'fertilizer_events', 'fertilizer_events.csv', ['field_id', 'date', 'fertilizer_type', 'nitrogen_kg', 'phosphorus_kg', 'potassium_kg'])
            seed_table(conn, 'yield_history', 'yield_history.csv', ['field_id', 'crop', 'season', 'yield_tons', 'yield_per_hectare'])
            print("Seeding complete.")
    except Exception as e:
        print(f"Error seeding database: {e}")

if __name__ == "__main__":
    seed_database()
