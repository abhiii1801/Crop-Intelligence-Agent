import os
import datetime
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from mcp.server.fastmcp import FastMCP
from db.repositories.base import get_pool
from sentence_transformers import SentenceTransformer
from pgvector.psycopg import register_vector
from typing import List, Dict, Any

# Initialize FastMCP Server
mcp = FastMCP("Crop Intelligence - Analysis")

# Initialize Local Embedding Model
# Load the model only when the module is initialized
model = SentenceTransformer("all-MiniLM-L6-v2")

def get_connection():
    pool = get_pool()
    return pool.connection()

@mcp.tool()
def search_research(query: str, limit: int = 3) -> str:
    """
    Embeds the given query and searches the local RAG vector database for the top matches.
    Use this to find agricultural rules, best practices, and diagnostic information.
    
    Args:
        query: The search string/question (e.g., 'How to identify nitrogen deficiency?')
        limit: Number of results to return (default: 3)
    """
    query_embedding = model.encode(query).tolist()
    
    results = []
    with get_connection() as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute(
                '''
                SELECT source_file, content 
                FROM research_documents 
                ORDER BY embedding <=> %s::vector 
                LIMIT %s
                ''',
                (str(query_embedding), limit)
            )
            for row in cur.fetchall():
                results.append(f"Source: {row[0]}\nContent: {row[1]}")
    
    if not results:
        return "No relevant research found."
        
    return "\n\n---\n\n".join(results)

@mcp.tool()
def predict_yield(field_id: str) -> str:
    """
    Predicts the next season's crop yield for a given field. Trains a basic 
    Random Forest Regressor on the fly using the global yield history.
    
    Args:
        field_id: The ID of the field to predict yield for.
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            # Fetch global yield data to train the model
            cur.execute("SELECT yield_per_hectare FROM yield_history")
            all_yields = [row[0] for row in cur.fetchall()]
            
            if len(all_yields) < 10:
                return "Insufficient global yield data to train the model."
                
            # Create a mock feature set (e.g., previous yield + random soil quality)
            # In a real app, we'd join with weather/soil tables for the same season
            X = []
            y = []
            
            for i in range(1, len(all_yields)):
                mock_soil_quality = 0.8 + (np.random.random() * 0.2 - 0.1)
                X.append([all_yields[i-1], mock_soil_quality])
                y.append(all_yields[i])
                
            # Train model
            regressor = RandomForestRegressor(n_estimators=50, random_state=42)
            regressor.fit(X, y)
            
            # Fetch the specific field's last yield
            cur.execute("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
            field_data = cur.fetchone()
            
            if not field_data:
                # If the field has no history, use the global mean as baseline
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
    """
    Detects anomalies in the specified metric over the last 30 days for a given field 
    using the Interquartile Range (IQR) method.
    
    Args:
        field_id: The ID of the field.
        metric: The metric to check (e.g., 'ndvi', 'soil_moisture').
    """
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

    if metric_clean not in ['ndvi', 'ndwi', 'evi', 'soil_moisture', 'ph', 'nitrogen']:
        return f"Unsupported metric: {metric}. Valid options: ['ndvi', 'ndwi', 'evi', 'soil_moisture', 'ph', 'nitrogen']"
        
    table_name = "crop_health" if metric_clean in ['ndvi', 'ndwi', 'evi'] else "soil_measurements"
    
    with get_connection() as conn:
        with conn.cursor() as cur:
            # Fetch last 30 days of data
            # To make it work reliably across our synthetic dataset, we'll fetch the last 30 records
            query = f'''
                SELECT date, {metric} 
                FROM {table_name} 
                WHERE field_id = %s 
                ORDER BY date DESC 
                LIMIT 30
            '''
            cur.execute(query, (field_id,))
            records = cur.fetchall()
            
            if len(records) < 10:
                return f"Insufficient data for anomaly detection. Found {len(records)} records (need at least 10)."
                
            # Convert to list and reverse to chronological order
            records.reverse()
            values = [r[1] for r in records if r[1] is not None]
            
            if not values:
                return "No valid numeric data found for the metric."
                
            # Calculate IQR on the historical period (excluding the most recent point)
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
                return (f"ANOMALY DETECTED for {field_id} on {current_date}: {metric} = {current_val:.2f}. "
                        f"Expected range: [{lower_bound:.2f}, {upper_bound:.2f}].")
            else:
                return (f"Normal reading for {field_id} on {current_date}: {metric} = {current_val:.2f}. "
                        f"Expected range: [{lower_bound:.2f}, {upper_bound:.2f}].")
