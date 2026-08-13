from typing import Dict, Any, List
from agent.root_cause.schemas import CandidateCause, EvidenceSignal

CANDIDATE_CAUSES = [
    {
        "cause_id": "water_stress",
        "cause_name": "Water Stress / Drought Risk",
        "category": "Hydrological",
        "eval_func": "eval_water_stress"
    },
    {
        "cause_id": "heat_stress",
        "cause_name": "Heat Stress Anomaly",
        "category": "Climatic",
        "eval_func": "eval_heat_stress"
    },
    {
        "cause_id": "nutrient_deficiency",
        "cause_name": "Soil Nutrient Deficiency (N/P/K)",
        "category": "Edaphic",
        "eval_func": "eval_nutrient_deficiency"
    },
    {
        "cause_id": "disease_like",
        "cause_name": "Pathogen / Foliar Disease Outbreak",
        "category": "Biological",
        "eval_func": "eval_disease_like"
    },
    {
        "cause_id": "irrigation_failure",
        "cause_name": "Irrigation Deficit / System Failure",
        "category": "Operational",
        "eval_func": "eval_irrigation_failure"
    }
]

def eval_water_stress(telemetry: Dict[str, Any]) -> List[EvidenceSignal]:
    signals = []
    soil_moisture = telemetry.get("soil_moisture")
    rainfall = telemetry.get("rainfall_mm")
    ndwi = telemetry.get("ndwi")
    
    if soil_moisture is not None and soil_moisture < 25.0:
        signals.append(EvidenceSignal(
            metric="soil_moisture",
            observed_value=f"{soil_moisture:.1f}%",
            expected_range="28.0% - 45.0%",
            signal_strength=0.9 if soil_moisture < 20.0 else 0.75,
            description="Critically low soil moisture content indicates severe root zone water deficit."
        ))
    if rainfall is not None and rainfall < 5.0:
        signals.append(EvidenceSignal(
            metric="rainfall_mm",
            observed_value=f"{rainfall:.1f} mm",
            expected_range="> 15.0 mm/week",
            signal_strength=0.6,
            description="Deficient cumulative precipitation over recent observation period."
        ))
    if ndwi is not None and ndwi < 0.20:
        signals.append(EvidenceSignal(
            metric="ndwi",
            observed_value=f"{ndwi:.2f}",
            expected_range="> 0.30",
            signal_strength=0.8,
            description="Low Normalized Difference Water Index (NDWI) confirms canopy leaf desiccation."
        ))
    return signals

def eval_heat_stress(telemetry: Dict[str, Any]) -> List[EvidenceSignal]:
    signals = []
    temp_max = telemetry.get("temperature_max") or telemetry.get("temperature_avg")
    humidity = telemetry.get("humidity")
    
    if temp_max is not None and temp_max > 32.0:
        signals.append(EvidenceSignal(
            metric="temperature_max",
            observed_value=f"{temp_max:.1f}°C",
            expected_range="20.0°C - 30.0°C",
            signal_strength=0.85 if temp_max > 35.0 else 0.7,
            description="Elevated ambient thermal conditions exceeding optimal vegetative thresholds."
        ))
    if humidity is not None and humidity < 45.0:
        signals.append(EvidenceSignal(
            metric="humidity",
            observed_value=f"{humidity:.1f}%",
            expected_range="50% - 75%",
            signal_strength=0.5,
            description="Low relative atmospheric humidity accelerating evapotranspiration."
        ))
    return signals

def eval_nutrient_deficiency(telemetry: Dict[str, Any]) -> List[EvidenceSignal]:
    signals = []
    n = telemetry.get("nitrogen")
    p = telemetry.get("phosphorus")
    k = telemetry.get("potassium")
    ph = telemetry.get("ph")
    
    if n is not None and n < 50.0:
        signals.append(EvidenceSignal(
            metric="nitrogen",
            observed_value=f"{n:.1f} mg/kg",
            expected_range="55.0 - 80.0 mg/kg",
            signal_strength=0.85,
            description="Soil Nitrogen deficit responsible for leaf chlorosis and reduced chlorophyll accumulation."
        ))
    if p is not None and p < 22.0:
        signals.append(EvidenceSignal(
            metric="phosphorus",
            observed_value=f"{p:.1f} mg/kg",
            expected_range="25.0 - 40.0 mg/kg",
            signal_strength=0.6,
            description="Sub-optimal Phosphorus content constraining early root development."
        ))
    if ph is not None and (ph < 5.8 or ph > 7.8):
        signals.append(EvidenceSignal(
            metric="ph",
            observed_value=f"{ph:.1f}",
            expected_range="6.0 - 7.5",
            signal_strength=0.65,
            description="Soil pH imbalance restricting macro-nutrient bio-availability."
        ))
    return signals

def eval_disease_like(telemetry: Dict[str, Any]) -> List[EvidenceSignal]:
    signals = []
    ndvi = telemetry.get("ndvi")
    ndvi_drop = telemetry.get("ndvi_drop_percent")
    
    if ndvi_drop is not None and ndvi_drop > 20.0:
        signals.append(EvidenceSignal(
            metric="ndvi_drop_percent",
            observed_value=f"{ndvi_drop:.1f}% drop",
            expected_range="< 5.0% change/week",
            signal_strength=0.9,
            description="Abrupt canopy decline characteristic of localized fungal infection or foliar disease."
        ))
    elif ndvi is not None and ndvi < 0.35:
        signals.append(EvidenceSignal(
            metric="ndvi",
            observed_value=f"{ndvi:.2f}",
            expected_range="> 0.60",
            signal_strength=0.7,
            description="Depressed vegetation index indicating localized foliage necrosis."
        ))
    return signals

def eval_irrigation_failure(telemetry: Dict[str, Any]) -> List[EvidenceSignal]:
    signals = []
    last_irrigation_days = telemetry.get("days_since_last_irrigation")
    water_liters = telemetry.get("water_liters")
    soil_moisture = telemetry.get("soil_moisture")
    
    if last_irrigation_days is not None and last_irrigation_days > 14:
        signals.append(EvidenceSignal(
            metric="days_since_last_irrigation",
            observed_value=f"{last_irrigation_days} days ago",
            expected_range="< 7 - 10 days",
            signal_strength=0.85,
            description="Extended interval since last recorded irrigation event."
        ))
    if water_liters is not None and water_liters < 3000.0 and soil_moisture is not None and soil_moisture < 24.0:
        signals.append(EvidenceSignal(
            metric="water_liters",
            observed_value=f"{water_liters:,.0f} L",
            expected_range="> 8,000 L",
            signal_strength=0.8,
            description="Insufficient volume delivered during recent irrigation application."
        ))
    return signals
