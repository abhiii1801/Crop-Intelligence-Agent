import os
import json
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

DATA_DIR = "data/synthetic"
os.makedirs(DATA_DIR, exist_ok=True)

ARCHETYPES = ['healthy', 'water-stress', 'heat-stress', 'nutrient-deficiency', 'disease-like']
CROPS = ['Wheat', 'Cotton', 'Rice', 'Maize', 'Soybean']
REGIONS = ['Punjab', 'Haryana', 'Maharashtra', 'Madhya Pradesh', 'Gujarat']

def generate_dataset():
    np.random.seed(42)
    
    # 1. Farmers
    farmers = []
    for i in range(1, 11):
        farmers.append({
            'farmer_id': f'FM{i:02d}',
            'name': f'Farmer {i}',
            'region': np.random.choice(REGIONS)
        })
    df_farmers = pd.DataFrame(farmers)
    df_farmers.to_csv(f"{DATA_DIR}/farmers.csv", index=False)
    
    # 2. Fields & Archetypes
    fields = []
    ground_truth = {}
    archetype_cycle = np.tile(ARCHETYPES, 20)  # 100 fields, 20 of each archetype
    np.random.shuffle(archetype_cycle)
    
    for i in range(1, 101):
        f_id = f'F{i:03d}'
        arch = archetype_cycle[i-1]
        ground_truth[f_id] = arch
        fields.append({
            'field_id': f_id,
            'farmer_id': np.random.choice(df_farmers['farmer_id']),
            'field_name': f'Field {i}',
            'latitude': round(np.random.uniform(20.0, 30.0), 4),
            'longitude': round(np.random.uniform(70.0, 80.0), 4),
            'area_hectares': round(np.random.uniform(1.0, 10.0), 2),
            'soil_type': np.random.choice(['loamy', 'clay', 'sandy']),
            'irrigation_type': np.random.choice(['drip', 'sprinkler', 'flood'])
        })
    df_fields = pd.DataFrame(fields)
    df_fields.to_csv(f"{DATA_DIR}/fields.csv", index=False)
    
    with open(f"{DATA_DIR}/ground_truth.json", "w") as f:
        json.dump(ground_truth, f, indent=2)
        
    # 3. Crop Cycles, Weather, Soil, Crop Health, Irrigation, Fertilizer, Yield
    cycles, weather, soil, health, irrigation, fertilizer, yields = [], [], [], [], [], [], []
    
    start_date = datetime(2024, 6, 1)
    end_date = datetime(2024, 11, 30)
    days = (end_date - start_date).days
    
    cycle_id = 1
    for f in fields:
        f_id = f['field_id']
        arch = ground_truth[f_id]
        crop = np.random.choice(CROPS)
        expected_yield = round(f['area_hectares'] * np.random.uniform(3.0, 5.0), 2)
        
        # Base modifiers per archetype
        yield_mod = 1.0
        rain_mod = 1.0
        temp_add = 0.0
        nutrient_mod = 1.0
        ndvi_drop_day = -1
        
        if arch == 'healthy':
            pass
        elif arch == 'water-stress':
            yield_mod = 0.6
            rain_mod = 0.3
        elif arch == 'heat-stress':
            yield_mod = 0.7
            temp_add = 5.0
        elif arch == 'nutrient-deficiency':
            yield_mod = 0.65
            nutrient_mod = 0.4
        elif arch == 'disease-like':
            yield_mod = 0.5
            ndvi_drop_day = np.random.randint(60, 100)
            
        seasons_data = [
            ('rabi_2023', 'Wheat', '2023-11-01', '2024-04-15', 1.05),
            ('kharif_2023', 'Maize' if crop == 'Wheat' else crop, '2023-06-01', '2023-11-30', 0.98),
            ('kharif_2024', crop, start_date.strftime('%Y-%m-%d'), end_date.strftime('%Y-%m-%d'), yield_mod)
        ]
        
        for season_name, season_crop, sow_dt, harv_dt, mod in seasons_data:
            exp_y = round(f['area_hectares'] * np.random.uniform(3.2, 4.8), 2)
            act_y = round(exp_y * mod * np.random.uniform(0.92, 1.08), 2)
            
            cycles.append({
                'cycle_id': cycle_id,
                'field_id': f_id,
                'crop': season_crop,
                'variety': f'{season_crop} Var1',
                'season': season_name,
                'sowing_date': sow_dt,
                'harvest_date': harv_dt,
                'expected_yield_tons': exp_y,
                'actual_yield_tons': act_y
            })
            cycle_id += 1
            
            yields.append({
                'field_id': f_id,
                'crop': season_crop,
                'season': season_name,
                'yield_tons': act_y,
                'yield_per_hectare': round(act_y / f['area_hectares'], 2)
            })
        
        # Timeseries generation
        current_ndvi = 0.2
        for d in range(days):
            curr_date = start_date + timedelta(days=d)
            date_str = curr_date.strftime('%Y-%m-%d')
            
            # Weather
            temp_base = 25.0 + np.sin(d / 30.0) * 5 + temp_add
            is_rainy = np.random.random() < (0.1 * rain_mod)
            rain_mm = np.random.uniform(10, 50) if is_rainy else 0.0
            
            weather.append({
                'field_id': f_id,
                'date': date_str,
                'temperature_avg': round(temp_base, 1),
                'temperature_min': round(temp_base - 5, 1),
                'temperature_max': round(temp_base + 5, 1),
                'humidity': round(np.random.uniform(40, 80) if not is_rainy else 90, 1),
                'rainfall_mm': round(rain_mm, 1),
                'wind_speed': round(np.random.uniform(2, 10), 1),
                'solar_radiation': round(np.random.uniform(15, 25), 1)
            })
            
            # Soil (every 15 days)
            if d % 15 == 0:
                soil.append({
                    'field_id': f_id,
                    'date': date_str,
                    'soil_moisture': round(np.random.uniform(20, 40) * (0.6 if arch == 'water-stress' else 1.0), 1),
                    'ph': round(np.random.uniform(6.0, 7.5), 1),
                    'nitrogen': round(np.random.uniform(40, 80) * nutrient_mod, 1),
                    'phosphorus': round(np.random.uniform(20, 40) * nutrient_mod, 1),
                    'potassium': round(np.random.uniform(150, 250) * nutrient_mod, 1),
                    'organic_matter': round(np.random.uniform(1.5, 3.0), 1)
                })
                
            # Crop Health (every 5 days)
            if d % 5 == 0:
                if arch == 'disease-like' and d >= ndvi_drop_day:
                    current_ndvi *= 0.8  # sharp drop
                elif d < days / 2:
                    current_ndvi = min(0.85, current_ndvi + np.random.uniform(0.02, 0.05))
                else:
                    current_ndvi = max(0.2, current_ndvi - np.random.uniform(0.01, 0.03))
                    
                health.append({
                    'field_id': f_id,
                    'date': date_str,
                    'ndvi': round(current_ndvi * (0.7 if arch in ['water-stress', 'heat-stress', 'nutrient-deficiency'] else 1.0), 2),
                    'ndwi': round(current_ndvi * 0.6, 2),
                    'evi': round(current_ndvi * 1.1, 2),
                    'plant_height': round(np.random.uniform(10, 100), 1),
                    'canopy_cover': round(np.random.uniform(10, 90), 1)
                })
                
            # Irrigation (every 10 days, less for water stress)
            if d % 10 == 0 and not (arch == 'water-stress' and np.random.random() < 0.5):
                irrigation.append({
                    'field_id': f_id,
                    'date': date_str,
                    'water_liters': round(np.random.uniform(5000, 15000), 1),
                    'duration_minutes': int(np.random.uniform(60, 180)),
                    'method': f['irrigation_type']
                })
                
            # Fertilizer (day 0, 30, 60)
            if d in [0, 30, 60]:
                fertilizer.append({
                    'field_id': f_id,
                    'date': date_str,
                    'fertilizer_type': 'NPK 10-26-26',
                    'nitrogen_kg': round(np.random.uniform(10, 20), 1),
                    'phosphorus_kg': round(np.random.uniform(20, 30), 1),
                    'potassium_kg': round(np.random.uniform(20, 30), 1)
                })
                
    pd.DataFrame(cycles).to_csv(f"{DATA_DIR}/crop_cycles.csv", index=False)
    pd.DataFrame(weather).to_csv(f"{DATA_DIR}/weather_daily.csv", index=False)
    pd.DataFrame(soil).to_csv(f"{DATA_DIR}/soil_measurements.csv", index=False)
    pd.DataFrame(health).to_csv(f"{DATA_DIR}/crop_health.csv", index=False)
    pd.DataFrame(irrigation).to_csv(f"{DATA_DIR}/irrigation_events.csv", index=False)
    pd.DataFrame(fertilizer).to_csv(f"{DATA_DIR}/fertilizer_events.csv", index=False)
    pd.DataFrame(yields).to_csv(f"{DATA_DIR}/yield_history.csv", index=False)
    
    print(f"Generated synthetic dataset in {DATA_DIR}")

if __name__ == "__main__":
    generate_dataset()
