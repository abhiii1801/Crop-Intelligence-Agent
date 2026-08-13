import importlib.util
import sys
import os
import json
import pytest

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

# Load the local module directly to avoid shadowing the 'mcp' pip package
spec = importlib.util.spec_from_file_location(
    "agriculture", 
    os.path.abspath(os.path.join(os.path.dirname(__file__), '../../mcp/servers/agriculture.py'))
)
agriculture = importlib.util.module_from_spec(spec)
sys.modules["agriculture"] = agriculture
spec.loader.exec_module(agriculture)

# Test fields based on the generation script
TEST_FIELD_ID = "F001"
TEST_FIELD_ID_2 = "F002"

def test_get_field():
    result_str = agriculture.get_field(TEST_FIELD_ID)
    result = json.loads(result_str)
    assert result["field_id"] == TEST_FIELD_ID
    assert "farmer_name" in result
    assert "region" in result

def test_get_field_not_found():
    with pytest.raises(ValueError, match="not found"):
        agriculture.get_field("INVALID_FIELD")

def test_list_fields():
    result_str = agriculture.list_fields(limit=5)
    result = json.loads(result_str)
    assert len(result) <= 5
    if len(result) > 0:
        assert "field_id" in result[0]
        assert "region" in result[0]

def test_get_crop_history():
    result_str = agriculture.get_crop_history(TEST_FIELD_ID, seasons=2)
    result = json.loads(result_str)
    assert isinstance(result, list)
    if result:
        assert result[0]["field_id"] == TEST_FIELD_ID

def test_get_yield_history():
    result_str = agriculture.get_yield_history(TEST_FIELD_ID)
    result = json.loads(result_str)
    assert isinstance(result, list)
    if result:
        assert result[0]["field_id"] == TEST_FIELD_ID
        assert "yield_tons" in result[0]

def test_get_soil_data():
    result_str = agriculture.get_soil_data(TEST_FIELD_ID, "2024-06-01", "2024-11-30")
    result = json.loads(result_str)
    assert isinstance(result, list)
    if result:
        assert "soil_moisture" in result[0]

def test_get_crop_health():
    result_str = agriculture.get_crop_health(TEST_FIELD_ID, "2024-06-01", "2024-11-30")
    result = json.loads(result_str)
    assert isinstance(result, list)
    if result:
        assert "ndvi" in result[0]

def test_get_irrigation_history():
    result_str = agriculture.get_irrigation_history(TEST_FIELD_ID, "2024-06-01", "2024-11-30")
    result = json.loads(result_str)
    assert isinstance(result, list)
    if result:
        assert "water_liters" in result[0]

def test_get_fertilizer_history():
    result_str = agriculture.get_fertilizer_history(TEST_FIELD_ID, "2024-06-01", "2024-11-30")
    result = json.loads(result_str)
    assert isinstance(result, list)
    if result:
        assert "fertilizer_type" in result[0]

def test_get_field_snapshot():
    # Test that it fetches the nearest available date.
    # The synthetic data has soil every 15 days, crop health every 5.
    # E.g., for day 14 (2024-06-15), it should pull soil from 2024-06-01 and health from 2024-06-11.
    result_str = agriculture.get_field_snapshot(TEST_FIELD_ID, "2024-06-15")
    result = json.loads(result_str)
    assert result["field_id"] == TEST_FIELD_ID
    assert result["date"] == "2024-06-15"
    # Even though 2024-06-15 might not have an exact record in every table, we expect data to be fetched
    assert result.get("soil_data") is not None
    assert result.get("crop_health") is not None
    assert result.get("active_crop") is not None

def test_compare_fields():
    result_str = agriculture.compare_fields([TEST_FIELD_ID, TEST_FIELD_ID_2], "ndvi", "2024-06-01", "2024-07-01")
    result = json.loads(result_str)
    assert TEST_FIELD_ID in result
    assert TEST_FIELD_ID_2 in result
    assert isinstance(result[TEST_FIELD_ID], list)

def test_resources():
    assert "farmers:" in agriculture.get_schema()
    crops = json.loads(agriculture.get_crops())
    assert isinstance(crops, list)
    soil_types = json.loads(agriculture.get_soil_types())
    assert isinstance(soil_types, list)
    metrics = json.loads(agriculture.get_metrics())
    assert "ndvi" in metrics
    
    profile = json.loads(agriculture.get_cached_field_profile(TEST_FIELD_ID))
    assert profile["field_id"] == TEST_FIELD_ID
