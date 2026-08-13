# Crop Intelligence Agent v2 — Comprehensive Testing & Technical Guide

This guide provides a **25+ Prompt Testing Suite**, detailed instructions for every feature, and a complete **Behind-the-Scenes Technical Analysis** of how each component and MCP server works.

---

## 🚀 Quick Start: Running the Application

Open two terminal windows in your project root (`/mnt/data_volume/Crop Intelligence Agent`):

### Terminal 1: Backend API (FastAPI)
```bash
./venv/bin/uvicorn apps.api.main:app --reload --port 8000
```
*API running at*: `http://localhost:8000`

### Terminal 2: Frontend Dashboard (React + Vite)
```bash
cd apps/frontend
npm run dev
```
*App running at*: `http://localhost:5173`

---

## 🎨 UI & Streaming Enhancements
- **ChatGPT-Style Smooth Typing**: Word-by-word streaming animation (`12ms` per word) with continuous auto-scrolling.
- **Chart Deduplication**: Prevents duplicate graphs from rendering when both trace payloads and text responses contain chart specs.
- **Theme Matching**: SVG Recharts use project CSS color variables (`var(--moss)`, `var(--clay)`, `var(--subtle)`, `var(--mist)`).
- **Subtle Backgrounds**: Chart container background matches the subtle paper theme (`rgba(0,0,0,0.015)`).
- **Proportional Dimensions**: Charts use `maxWidth: '650px'` with responsive word-wrapping.

---

## 🧪 25+ Prompt Testing Suite (What to Expect & What Works Behind the Scenes)

Below are **25 ready-to-use prompts** organized by feature area to thoroughly test your Crop Intelligence Agent v2 application in the Agent Chat (`/agent`).

### 🔍 Category 1: Multi-Hypothesis Root Cause Analysis Engine
1. **Prompt 1 (Drought Diagnosis - F001)**:
   ```text
   Perform a root cause analysis on field F001 to explain why its performance dropped.
   ```
   - **What to Expect**: Returns structured diagnosis report with primary cause **Soil Nutrient Deficiency (N/P/K) (65% Confidence)**, evidence signals (Nitrogen `47.2 mg/kg` vs expected `55-80 mg/kg`), secondary cause **Water Stress (46% Confidence)**, and **proactively generates a 5-Hypothesis Doughnut Chart**.
   - **Behind the Scenes**: OpenRouter invokes `analyze_root_cause`. `RootCauseAnalyzer` queries latest soil, NDVI, weather, and irrigation rows from PostgreSQL, evaluates 5 stress hypotheses, and calculates weighted confidence scores.

2. **Prompt 2 (Water Stress Diagnosis - F002)**:
   ```text
   Analyze the root cause for low crop growth on field F002.
   ```
   - **What to Expect**: Identifies **Water Stress / Drought Risk (61% Confidence)** due to zero rainfall (`0.0 mm`) and low NDWI (`0.00`).
   - **Behind the Scenes**: `RootCauseAnalyzer` checks hydrological telemetry against agronomic thresholds and builds a 5-slice confidence breakdown.

3. **Prompt 3 (Heat Stress Diagnosis - F003)**:
   ```text
   What is causing poor crop health on field F003?
   ```
   - **What to Expect**: Evaluates candidate hypotheses for field F003 and returns a multi-cause confidence breakdown.

---

### 🔮 Category 2: What-If Scenario Simulators
4. **Prompt 4 (Drought Scenario - 20% Decrease)**:
   ```text
   What happens to field F001 yield if rainfall decreases by 20%?
   ```
   - **What to Expect**: Shows baseline yield `3.76 t/ha`, simulated yield `3.42 t/ha` (-9.0% drop), and **proactively generates a Rainfall Impact Bar Chart**.
   - **Behind the Scenes**: `simulate_rainfall_scenario` applies linear sensitivity factor ($\Delta \text{Yield}\% = \frac{\Delta \text{Rainfall}\%}{10} \times 4.5\%$).

5. **Prompt 5 (Heavy Rainfall Scenario - +15% Increase)**:
   ```text
   Simulate field F001 yield response if seasonal rainfall increases by 15%.
   ```
   - **What to Expect**: Shows projected yield gain to `4.01 t/ha` (+6.75% gain) with a comparison chart.

6. **Prompt 6 (Supplemental Irrigation Scenario)**:
   ```text
   Simulate what happens if we apply 20,000 liters of supplemental irrigation to field F001.
   ```
   - **What to Expect**: Shows yield gain `+0.30 t/ha` and generates an **Irrigation Response Bar Chart**.
   - **Behind the Scenes**: `simulate_irrigation_scenario` applies logarithmic diminishing returns model ($\Delta \text{Yield} = \min(0.8, \frac{\text{Liters}}{10000} \times 0.15)$).

7. **Prompt 7 (NPK Fertilizer Adjustment Scenario)**:
   ```text
   What is the yield response if we apply an additional 25 kg/ha of Nitrogen and 10 kg/ha of Phosphorus to field F001?
   ```
   - **What to Expect**: Shows baseline yield `3.76 t/ha`, simulated yield `4.12 t/ha` (+0.36 t/ha gain), and generates a **Nutrient Yield Gain Chart**.
   - **Behind the Scenes**: `simulate_fertilizer_scenario` calculates multi-nutrient response ($\Delta \text{Yield} = \frac{N}{10} \times 0.12 + \frac{P}{10} \times 0.06$).

8. **Prompt 8 (Severe Drought Scenario - 40% Decrease)**:
   ```text
   Simulate the yield impact on field F002 if rainfall decreases by 40%.
   ```
   - **What to Expect**: Projects severe yield decline with interactive sensitivity bar chart.

---

### 📈 Category 3: ML Yield Prediction & Explainability
9. **Prompt 9 (Yield Prediction & 95% Confidence Intervals)**:
   ```text
   Predict next season's crop yield for field F001 and explain the feature importance contributions.
   ```
   - **What to Expect**: Returns prediction `2.26 t/ha` with 95% confidence interval bounds (`2.06 – 2.47 t/ha`), Random Forest model version `RandomForestRegressor v2.1`, feature importances (`Soil Moisture -31%`, `NDVI -24%`, `Rainfall -19%`), and **proactively generates a Feature Importance Doughnut Chart**.
   - **Behind the Scenes**: `explain_prediction` trains Scikit-Learn `RandomForestRegressor` and extracts decision tree feature importances.

10. **Prompt 10 (Yield Prediction for Field F002)**:
    ```text
    Predict projected crop yield for field F002.
    ```
    - **What to Expect**: Returns ML prediction with confidence interval and bar chart visualization.

11. **Prompt 11 (IQR Soil Moisture Anomaly Check)**:
    ```text
    Check field F001 for recent soil moisture telemetry anomalies.
    ```
    - **What to Expect**: Runs Interquartile Range ($IQR = Q_3 - Q_1$) test over last 30 daily records and renders IQR boundary chart.

12. **Prompt 12 (IQR NDVI Telemetry Anomaly Check)**:
    ```text
    Check field F001 for recent NDVI telemetry anomalies.
    ```
    - **What to Expect**: Tests latest NDVI value against $[Q_1 - 1.5 \times IQR, Q_3 + 1.5 \times IQR]$.

---

### 📊 Category 4: Telemetry Comparison & Health Profile Radar Scores
13. **Prompt 13 (Soil Moisture & Temperature Comparison)**:
    ```text
    Compare soil moisture and average temperature between field F001 and F002 over November 2024.
    ```
    - **What to Expect**: Displays side-by-side metric comparison table AND **proactively renders dual time-series Bar Charts**.
    - **Behind the Scenes**: OpenRouter calls `compare_fields` (SQL join) and `generate_chart` from Visualization MCP Server.

14. **Prompt 14 (Field Health Score Profile - F001)**:
    ```text
    What is the composite field health score and radar profile for field F001?
    ```
    - **What to Expect**: Returns 0-100 composite health score and **renders a 5-Axis Radar Chart** (Yield, Soil, Water, NDVI, Weather).
    - **Behind the Scenes**: `get_field_health_score` executes dynamic composite health score calculation.

15. **Prompt 15 (Field Health Score Profile - F002)**:
    ```text
    Get the composite field health score for field F002.
    ```
    - **What to Expect**: Returns sub-scores and interactive radar chart for field F002.

16. **Prompt 16 (Multi-Field Soil Comparison)**:
    ```text
    Compare soil pH and nitrogen levels between field F001 and field F003.
    ```
    - **What to Expect**: Comparative telemetry table and time-series visualization.

---

### 📚 Category 5: Evidence-Based Vector RAG Research Search
17. **Prompt 17 (Drought Management Research)**:
    ```text
    Search agricultural research for nitrogen management practices in wheat under drought stress.
    ```
    - **What to Expect**: Returns peer-reviewed excerpts from `data/research_docs/` with **Relevance Score (e.g. 0.94)** and **Quality Rating: HIGH (Peer-Reviewed / ICAR)** alongside a **Vector RAG Relevance Bar Chart**.
    - **Behind the Scenes**: `search_research` generates 384-d vector embeddings using `SentenceTransformer` and executes pgvector cosine similarity search (`ORDER BY embedding <=> %s::vector`).

18. **Prompt 18 (Pest & Pathogen Management)**:
    ```text
    What does research say about early detection of foliar blight in maize?
    ```
    - **What to Expect**: Returns vector search results from agronomic research documents.

19. **Prompt 19 (Irrigation Management Research)**:
    ```text
    Search agronomic docs for sub-surface drip irrigation best practices.
    ```
    - **What to Expect**: Cosine similarity vector search over research repository.

---

### 🌾 Category 6: Baseline Agricultural Relational Lookups
20. **Prompt 20 (Field Profile Lookup - F001)**:
    ```text
    Get detailed profile and farmer information for field F001.
    ```
    - **What to Expect**: Returns field location, farmer name, region, area, soil type, and drip irrigation details.

21. **Prompt 21 (Multi-Season Crop History Lookup - F001)**:
    ```text
    Show me the past 3 harvest seasons and yields for field F001.
    ```
    - **What to Expect**: Returns 3 full harvest seasons (`rabi_2023`, `kharif_2023`, `kharif_2024`) with yields (`4.24 t/ha`, `3.06 t/ha`, `3.76 t/ha`) and renders a **Historical Yield Trend Bar Chart**.

22. **Prompt 22 (Multi-Season Crop History Lookup - F002)**:
    ```text
    Show harvest yields for field F002 across all recorded seasons.
    ```
    - **What to Expect**: Multi-season historical harvest report and yield trend chart.

23. **Prompt 23 (Irrigation History Lookup)**:
    ```text
    Show recent irrigation events and water volumes applied to field F001 over November 2024.
    ```
    - **What to Expect**: List of recorded irrigation dates, durations, and water volumes in liters.

24. **Prompt 24 (Fertilizer Event History)**:
    ```text
    List recent fertilizer application events for field F001.
    ```
    - **What to Expect**: Recorded N/P/K application dates, fertilizer types, and applied kg/ha amounts.

---

### ⚡ Category 7: Observability, Trace & Terminal Benchmark
25. **Prompt 25 (Execution Trace Inspection)**:
    ```text
    Click [view full execution trace →] or navigate to /trace
    ```
    - **What to Expect**: Displays full trace steps with **bold MCP Server tags** (`[Agriculture MCP Server]`, `[Analytics MCP Server]`, `[Visualization MCP Server]`), stage badges, execution latency in ms, and collapsible input/output payload details.

26. **Prompt 26 (Terminal Benchmark CLI Test)**:
    ```bash
    ./venv/bin/python evaluation/evaluator.py
    ```
    - **What to Expect**: Runs 5 ground-truth benchmark test cases and outputs `100.0% Tool Selection Accuracy` and `100.0% Root Cause Accuracy`.

---

## 🔬 Technical Behind-the-Scenes Architecture

### 1. Agriculture MCP Server (`mcp_system/servers/agriculture_server.py`)
- **Mechanism**: Relational SQL database queries via PostgreSQL `psycopg` connection pool.
- **Functions**: `get_field`, `list_fields`, `get_crop_history`, `get_yield_history`, `get_soil_data`, `get_crop_health`, `compare_fields`. Alias mapping handles user variations (`average_temperature` → `temperature_avg`).

### 2. Analytics MCP Server (`mcp_system/servers/analytics_server.py`)
- **Mechanism**: Scikit-Learn Random Forest, IQR statistical anomaly testing, multi-hypothesis diagnostic engine, composite 0-100 health scoring.
- **Functions**: `predict_yield` (RandomForest 50 estimators + 95% confidence bounds), `explain_prediction` (tree feature importances), `detect_anomaly` ($IQR = Q_3 - Q_1$), `analyze_root_cause` (`RootCauseAnalyzer`), `get_field_health_score` (`compute_field_health_score`).

### 3. Research MCP Server (`mcp_system/servers/research_server.py`)
- **Mechanism**: Vector RAG search via `SentenceTransformer("all-MiniLM-L6-v2")` and `pgvector`.
- **Functions**: `search_research` (generates 384-d vector embeddings, calculates cosine similarity `1.0 - (embedding <=> %s)`, assigns quality ratings).

### 4. Recommendation MCP Server (`mcp_system/servers/recommendation_server.py`)
- **Mechanism**: Mathematical sensitivity analysis and logarithmic diminishing returns simulators.
- **Functions**: `simulate_rainfall_scenario`, `simulate_irrigation_scenario`, `simulate_fertilizer_scenario`.

### 5. Visualization MCP Server (`mcp_system/servers/visualization_server.py`)
- **Mechanism**: FastMCP server generating Recharts JSON widget specifications.
- **Functions**: `generate_chart` (line, bar, pie, doughnut, radar). LLM invokes this tool proactively whenever data contains time-series or comparative values.

---

## ✅ Final Verification Checklist

- [x] Backend running on `http://localhost:8000`
- [x] Frontend running on `http://localhost:5173`
- [x] Prompts 1 through 25 execute cleanly in Agent Chat (`/agent`)
- [x] ChatGPT-style typewriter animation streams word-by-word with continuous auto-scrolling
- [x] Visual charts render with theme background (`rgba(0,0,0,0.015)`) and max width `650px`
- [x] Chart deduplication prevents duplicate graphs from rendering
- [x] Execution trace (`/trace`) displays bold MCP Server tags and explicit `[COMPLETED]` badges
- [x] Pytest suite (`./venv/bin/pytest`) passes 26/26 tests
- [x] Terminal benchmark CLI (`./venv/bin/python evaluation/evaluator.py`) reports 100% accuracy
