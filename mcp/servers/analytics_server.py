import os
import json
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from mcp.server.fastmcp import FastMCP
from psycopg.rows import dict_row

import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from db.repositories.base import get_pool

mcp = FastMCP("Crop Intelligence - Analytics")

def get_connection():
    pool = get_pool()
    return pool.connection()

@mcp.tool()
def predict_yield(field_id: str) -> str:
    """Predicts next season's crop yield for a field using a Random Forest regressor trained on global yield history."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT yield_per_hectare FROM yield_history")
            all_yields = [row[0] for row in cur.fetchall()]
            
            if len(all_yields) < 10:
                return "Insufficient global yield data to train the model."
                
            X = []
            y = []
            
            for i in range(1, len(all_yields)):
                mock_soil_quality = 0.8 + (np.random.random() * 0.2 - 0.1)
                X.append([all_yields[i-1], mock_soil_quality])
                y.append(all_yields[i])
                
            regressor = RandomForestRegressor(n_estimators=50, random_state=42)
            regressor.fit(X, y)
            
            cur.execute("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
            field_data = cur.fetchone()
            
            if not field_data:
                last_yield = np.mean(all_yields)
                confidence = 0.3
            else:
                last_yield = field_data[0]
                confidence = 0.85
                
            next_mock_soil = 0.85
            prediction = regressor.predict([[last_yield, next_mock_soil]])[0]
            
            return f"Predicted Yield for {field_id}: {prediction:.2f} tons/ha (Confidence: {confidence:.2f})"

@mcp.tool()
def detect_anomaly(field_id: str, metric: str = "ndvi") -> str:
    """Detects telemetry anomalies over last 30 records for a field using Interquartile Range (IQR)."""
    metric_clean = metric.lower().strip().replace("-", "_").replace(" ", "_")
    alias_map = {
        "average_temperature": "temperature_avg",
        "avg_temperature": "temperature_avg",
        "avg_temp": "temperature_avg",
        "temperature": "temperature_avg",
        "temp": "temperature_avg",
        "rainfall": "rainfall_mm",
        "rain": "rainfall_mm",
        "moisture": "soil_moisture",
        "soil_moist": "soil_moisture",
        "yield": "yield_tons",
        "crop_yield": "yield_tons",
        "water": "water_liters",
        "irrigation": "water_liters",
        "crop_health": "ndvi",
    }
    metric_clean = alias_map.get(metric_clean, metric_clean)

    valid_metrics = ['ndvi', 'ndwi', 'evi', 'soil_moisture', 'ph', 'nitrogen', 'temperature_avg', 'rainfall_mm']
    if metric_clean not in valid_metrics:
        return f"Unsupported metric: {metric}. Valid options: {valid_metrics}"
        
    table_name = "crop_health" if metric_clean in ['ndvi', 'ndwi', 'evi'] else "soil_measurements"
    
    with get_connection() as conn:
        with conn.cursor() as cur:
            query = f'''
                SELECT date, {metric_clean} 
                FROM {table_name} 
                WHERE field_id = %s 
                ORDER BY date DESC 
                LIMIT 30
            '''
            cur.execute(query, (field_id,))
            records = cur.fetchall()
            
            if len(records) < 10:
                return f"Insufficient data for anomaly detection. Found {len(records)} records (need at least 10)."
                
            records.reverse()
            values = [r[1] for r in records if r[1] is not None]
            
            if not values:
                return "No valid numeric data found for the metric."
                
            historical = values[:-1]
            current_val = values[-1]
            current_date = records[-1][0]
            
            q1 = np.percentile(historical, 25)
            q3 = np.percentile(historical, 75)
            iqr = q3 - q1
            
            lower_bound = q1 - 1.5 * iqr
            upper_bound = q3 + 1.5 * iqr
            
            is_anomaly = current_val < lower_bound or current_val > upper_bound
            
            if is_anomaly:
                return (f"ANOMALY DETECTED for {field_id} on {current_date}: {metric_clean} = {current_val:.2f}. "
                        f"Expected range: [{lower_bound:.2f}, {upper_bound:.2f}].")
            else:
                return (f"Normal reading for {field_id} on {current_date}: {metric_clean} = {current_val:.2f}. "
                        f"Expected range: [{lower_bound:.2f}, {upper_bound:.2f}].")

if __name__ == "__main__":
    mcp.run()
