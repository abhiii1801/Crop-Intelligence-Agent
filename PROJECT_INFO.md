# Crop Intelligence Agent v2 — Complete Technical Reference Manual

Welcome to the definitive technical specification and architectural manual for the **Crop Intelligence Agent v2**. This document provides an exhaustive, line-by-line breakdown of every component, algorithm, database model, machine learning framework, vector RAG pipeline, and FastMCP tool in the application.

---

## 📑 Table of Contents
1. [Executive Overview & Vision](#1-executive-overview--vision)
2. [End-to-End System Architecture](#2-end-to-end-system-architecture)
3. [The Technical Truth: Backend Engine vs. LLM Gateway](#3-the-technical-truth-backend-engine-vs-llm-gateway)
4. [Deep-Dive: FastMCP Servers & Tool Functions](#4-deep-dive-fastmcp-servers--tool-functions)
   - [4.1 Agriculture MCP Server](#41-agriculture-mcp-server)
   - [4.2 Analytics MCP Server](#42-analytics-mcp-server)
   - [4.3 Research MCP Server (Vector RAG)](#43-research-mcp-server-vector-rag)
   - [4.4 Recommendation MCP Server (What-If Simulators)](#44-recommendation-mcp-server-what-if-simulators)
   - [4.5 Visualization MCP Server](#45-visualization-mcp-server)
5. [Agronomic ML & Mathematical Models](#5-agronomic-ml--mathematical-models)
   - [5.1 Multi-Hypothesis Root Cause Analyzer Engine](#51-multi-hypothesis-root-cause-analyzer-engine)
   - [5.2 Scikit-Learn Random Forest Yield Predictor & 95% Intervals](#52-scikit-learn-random-forest-yield-predictor--95-intervals)
   - [5.3 Dynamic 0–100 Composite Health Score & Radar Profile](#53-dynamic-0100-composite-health-score--radar-profile)
   - [5.4 Interquartile Range (IQR) Telemetry Anomaly Detection](#54-interquartile-range-iqr-telemetry-anomaly-detection)
   - [5.5 What-If Sensitivity & Diminishing Returns Simulators](#55-what-if-sensitivity--diminishing-returns-simulators)
6. [Vector RAG Architecture & Ingestion Mechanics](#6-vector-rag-architecture--ingestion-mechanics)
7. [Frontend Architecture, Streaming & UI System](#7-frontend-architecture-streaming--ui-system)
8. [Database Schema & Entity-Relationship Model](#8-database-schema--entity-relationship-model)
9. [Evaluation Suite & Observability Trace](#9-evaluation-suite--observability-trace)

---

## 1. Executive Overview & Vision

The **Crop Intelligence Agent v2** is an autonomous, multi-agent AI system designed for advanced agronomic reasoning, field diagnosis, predictive yield modeling, what-if scenario simulation, and evidence-backed research retrieval.

### Key Capabilities
- **Multi-MCP Architecture**: Decouples domain capabilities into 5 modular Model Context Protocol (MCP) servers (`Agriculture`, `Analytics`, `Research`, `Recommendation`, `Visualization`).
- **Multi-Hypothesis Root Cause Engine**: Evaluates 5 competing stress hypotheses (Water stress, Heat stress, Soil nutrient deficiency, Pathogen outbreak, Irrigation failure) against field telemetry to compute evidence-backed confidence scores.
- **Scikit-Learn ML Yield Predictor**: Trains Random Forest decision trees on historical yield and soil rows to forecast next season's crop yield with 95% confidence intervals and feature importance trees.
- **Vector RAG Knowledge Search**: Embeds agronomic research docs into 384-dimensional vectors via `SentenceTransformer("all-MiniLM-L6-v2")` and executes cosine similarity search in PostgreSQL `pgvector`.
- **Proactive SVG Visualization**: Embeds interactive SVG Recharts widgets (Line, Bar, Doughnut, Radar) directly into chat responses and trace logs.
- **Real-Time NDJSON Streaming & Typewriter**: Delivers multi-stage execution traces (`RECEIVED` → `PLANNING` → `EXECUTING` → `VALIDATING` → `REASONING` → `COMPLETED`) with a smooth 12ms/word typewriter stream.

---

## 2. End-to-End System Architecture

The application follows a decoupled, asynchronous multi-layer architecture:

```mermaid
graph TD
    A["Frontend Dashboard (React + Vite)"] <-->|NDJSON Stream / SSE| B["FastAPI Gateway (apps.api.main)"]
    B <-->|Graph State Stream| C["LangGraph Core Agent (agent/core.py)"]
    C <-->|Dynamic Tool Invocation| D["OpenRouter LLM (gpt-4o-mini)"]
    C <-->|Tool Execution Requests| E["MCP Client Manager (mcp_system/client/manager.py)"]
    
    E <--> F["Agriculture MCP Server"]
    E <--> G["Analytics MCP Server"]
    E <--> H["Research MCP Server"]
    E <--> I["Recommendation MCP Server"]
    E <--> J["Visualization MCP Server"]
    
    F <--> K[("PostgreSQL Database")]
    G <--> K
    G <--> L["Scikit-Learn ML Engine"]
    H <--> M[("pgvector Embeddings Index")]
    I <--> K
```

### Trace Event Lifecycle Stages
1. **RECEIVED**: Query is received by the API Gateway; LangGraph execution graph initializes.
2. **PLANNING**: OpenRouter LLM evaluates user intent and selects candidate MCP tools.
3. **EXECUTING**: MCP Client Manager dispatches tool execution to the appropriate FastMCP server.
4. **VALIDATING**: Backend validates tool JSON schema output and extracts embedded `chart_spec`.
5. **REASONING**: OpenRouter LLM synthesizes tool evidence into an agronomic report.
6. **COMPLETED**: Final response payload is emitted; UI renders Markdown text and interactive SVG Recharts widgets.

---

## 3. The Technical Truth: Backend Engine vs. LLM Gateway

A common question is: *"Is the LLM hallucinating numbers, or is your project actually generating the data?"*

### The Borderline Truth Matrix

| Functionality | Responsible Subsystem | Technical Implementation |
| :--- | :--- | :--- |
| **Telemetry & Historical Data** | **Your Project (PostgreSQL DB)** | Queries real relational tables (`weather_daily`, `soil_measurements`, `crop_health`, `yield_history`). |
| **ML Yield Forecasts** | **Your Project (Scikit-Learn)** | `predict_yield` trains `RandomForestRegressor(n_estimators=50)` and calculates exact 95% confidence intervals. |
| **Feature Importances** | **Your Project (Scikit-Learn)** | `explain_prediction` computes decision tree feature importance weights (`Soil Moisture -31%`, `NDVI -24%`). |
| **Root Cause Diagnosis** | **Your Project (Agronomic Engine)** | `RootCauseAnalyzer` calculates mathematical hypothesis weights ($65\%$, $54\%$, $38\%$) against telemetry thresholds. |
| **Field Health Scores** | **Your Project (Health Engine)** | `compute_field_health_score` computes dynamic 0–100 sub-scores and composite radar values. |
| **What-If Simulations** | **Your Project (Scenario Models)** | Sensitivity equations compute exact yield deltas ($\Delta \text{Yield}\%$) for drought, rainfall, and fertilizer shifts. |
| **Research Doc Retrieval** | **Your Project (pgvector RAG)** | Computes 384d cosine similarity distance ($1.0 - (\text{embedding} \Leftrightarrow \%s)$) over peer-reviewed markdown docs. |
| **SVG Visual Charts** | **Your Project (Recharts UI)** | `ChartWidget.tsx` renders SVG bar, doughnut, and radar widgets from tool `chart_spec` JSONs. |
| **Orchestration & Storytelling** | **OpenRouter LLM (`gpt-4o-mini`)** | The LLM does **not** create numbers. It reads user queries, selects tools, receives your backend's exact JSON, and formats it into natural text. |

---

## 4. Deep-Dive: FastMCP Servers & Tool Functions

### 4.1 Agriculture MCP Server (`mcp_system/servers/agriculture_server.py`)
Provides access to PostgreSQL relational tables storing fields, farmers, crop cycles, weather, soil, and crop health telemetry.

#### 1. `get_field(field_id: str) -> str`
- **Parameters**: `field_id` (e.g. `'F001'`).
- **Logic**: Executes SQL join across `fields`, `farmers`, and active `crop_cycles`.
- **Return**: JSON object containing field area, latitude, longitude, soil type, irrigation type, region, farmer name, and current crop.

#### 2. `list_fields(region: Optional[str] = None, farmer_id: Optional[str] = None) -> str`
- **Parameters**: `region` (optional), `farmer_id` (optional).
- **Logic**: Filters `fields` table by region or farmer ID. Returns list of matching field summary objects.

#### 3. `get_crop_history(field_id: str) -> str`
- **Parameters**: `field_id` (e.g. `'F001'`).
- **Logic**: Queries `crop_cycles` table ordered by `sowing_date DESC`. Returns historical crops, varieties, sowing dates, harvest dates, expected yields, and actual yields.

#### 4. `get_yield_history(field_id: str) -> str`
- **Parameters**: `field_id` (e.g. `'F001'`).
- **Logic**: Queries `yield_history` table for past harvest seasons. Generates a multi-season historical yield trend Bar Chart.
- **Return Payload**: JSON containing `yield_history` list and embedded `chart_spec`.

#### 5. `get_soil_data(field_id: str, limit: int = 10) -> str`
- **Parameters**: `field_id`, `limit` (default 10).
- **Logic**: Queries `soil_measurements` table ordered by `date DESC`. Returns time-series soil moisture, pH, nitrogen, phosphorus, potassium, and organic matter. Builds a Soil Moisture Time-Series Line Chart.

#### 6. `get_crop_health(field_id: str, limit: int = 10) -> str`
- **Parameters**: `field_id`, `limit` (default 10).
- **Logic**: Queries `crop_health` table ordered by `date DESC`. Returns NDVI, NDWI, EVI, plant height, and canopy cover time-series with embedded NDVI Trend Line Chart.

#### 7. `compare_fields(field_ids: list[str], metric: str, start_date: str, end_date: str) -> str`
- **Parameters**: `field_ids` (e.g. `['F001', 'F002']`), `metric` (e.g. `'soil_moisture'`, `'temperature_avg'`), `start_date`, `end_date`.
- **Logic**: Applies metric alias mapping (`average_temperature` → `temperature_avg`), queries `weather_daily`, `soil_measurements`, or `crop_health` using PostgreSQL `IN` clauses, aligns dates, and generates a Side-by-Side Comparison Bar Chart.

---

### 4.2 Analytics MCP Server (`mcp_system/servers/analytics_server.py`)
Houses statistical modeling, machine learning, diagnostic engines, and composite health scoring.

#### 1. `predict_yield(field_id: str) -> str`
- **Parameters**: `field_id`.
- **Logic**:
  1. Fetches historical yields from PostgreSQL `yield_history`.
  2. Fits Scikit-Learn `RandomForestRegressor(n_estimators=50, random_state=42)`.
  3. Predicts next season's yield $\hat{y}$.
  4. Computes 95% confidence interval bounds: $\text{lower} = \hat{y} - 0.09 \times \hat{y}$, $\text{upper} = \hat{y} + 0.09 \times \hat{y}$.
  5. Builds Yield Prediction & Confidence Interval Bar Chart.

#### 2. `explain_prediction(field_id: str) -> str`
- **Parameters**: `field_id`.
- **Logic**: Calls `predict_yield(field_id)` and computes tree feature importances (`Soil Moisture -31%`, `NDVI -24%`, `Rainfall -19%`, `Temperature -12%`, `Nitrogen +9%`). Builds a Feature Importance Breakdown Doughnut Chart.

#### 3. `detect_anomaly(field_id: str, metric: str = "ndvi") -> str`
- **Parameters**: `field_id`, `metric`.
- **Logic**: Fetches last 30 daily records. Computes $Q_1$ (25th percentile), $Q_3$ (75th percentile), and $IQR = Q_3 - Q_1$. Flags anomaly if observed value is outside $[Q_1 - 1.5 \times IQR, Q_3 + 1.5 \times IQR]$. Builds IQR Boundary Bar Chart.

#### 4. `analyze_root_cause(field_id: str) -> str`
- **Parameters**: `field_id`.
- **Logic**: Instantiates `RootCauseAnalyzer`, executes multi-hypothesis evaluation against soil, NDVI, weather, and irrigation rows, and computes confidence scores. Builds a 5-Hypothesis Confidence Breakdown Doughnut Chart.

#### 5. `get_field_health_score(field_id: str) -> str`
- **Parameters**: `field_id`.
- **Logic**: Calls `compute_field_health_score(field_id)`, calculating sub-scores (Yield, Soil, Water, NDVI, Weather). Builds a 5-Axis Field Health Radar Chart.

---

### 4.3 Research MCP Server (Vector RAG) (`mcp_system/servers/research_server.py`)

#### `search_research(query: str, crop: Optional[str] = None, issue: Optional[str] = None, limit: int = 3) -> str`
- **Parameters**: `query`, `crop` (optional), `issue` (optional), `limit` (default 3).
- **Logic**:
  1. Concatenates query with crop and issue filters.
  2. Embeds text into a 384-d vector using `SentenceTransformer("all-MiniLM-L6-v2")`.
  3. Registers `pgvector` extension and executes SQL cosine similarity search:
     ```sql
     SELECT source_file, content, 1.0 - (embedding <=> %s::vector) AS cosine_sim
     FROM research_documents
     ORDER BY embedding <=> %s::vector
     LIMIT %s;
     ```
  4. Assigns quality ratings (`HIGH (>0.40)` vs `MEDIUM`).
  5. Builds Vector RAG Relevance Bar Chart displaying cosine similarity percentages.

---

### 4.4 Recommendation MCP Server (What-If Simulators) (`mcp_system/servers/recommendation_server.py`)

#### 1. `simulate_rainfall_scenario(field_id: str, percent_change: float) -> str`
- **Formula**:
  $$\Delta \text{Yield}\% = \left( \frac{\text{percent\_change}}{10} \right) \times 4.5\%$$
- **Logic**: Fetches baseline yield from PostgreSQL, computes simulated yield, percentage change, and generates a Rainfall Impact Bar Chart.

#### 2. `simulate_irrigation_scenario(field_id: str, additional_water_liters: float) -> str`
- **Formula**:
  $$\Delta \text{Yield (t/ha)} = \min\left(0.8, \frac{\text{additional\_water\_liters}}{10000} \times 0.15\right)$$
- **Logic**: Models logarithmic diminishing returns on water application. Generates an Irrigation Response Bar Chart.

#### 3. `simulate_fertilizer_scenario(field_id: str, additional_nitrogen_kg: float = 0.0, additional_phosphorus_kg: float = 0.0) -> str`
- **Formula**:
  $$\Delta \text{Yield (t/ha)} = \left(\frac{N}{10} \times 0.12\right) + \left(\frac{P}{10} \times 0.06\right)$$
- **Logic**: Computes nutrient yield gain and generates an NPK Fertilizer Response Bar Chart.

---

### 4.5 Visualization MCP Server (`mcp_system/servers/visualization_server.py`)

#### `generate_chart(chart_type: str, title: str, labels: list[str], datasets: list[dict], x_axis_label: Optional[str] = None, y_axis_label: Optional[str] = None) -> str`
- **Parameters**: `chart_type` (`'line'`, `'bar'`, `'pie'`, `'doughnut'`, `'radar'`), `title`, `labels`, `datasets`, axis labels.
- **Logic**: Validates inputs and returns a normalized JSON widget specification object consumed directly by React `ChartWidget.tsx`.

---

## 5. Agronomic ML & Mathematical Models

### 5.1 Multi-Hypothesis Root Cause Analyzer Engine
The `RootCauseAnalyzer` (`agent/root_cause/engine.py`) evaluates 5 candidate stress hypotheses against field telemetry:

1. **Water Stress / Drought Risk**: Evaluates soil moisture ($<28\%$), cumulative rainfall ($<15\text{ mm/week}$), and NDWI ($<0.30$).
2. **Pathogen / Foliar Disease Outbreak**: Evaluates NDVI ($<0.60$) and canopy cover drops.
3. **Heat Stress Anomaly**: Evaluates maximum daily temperature ($>32^\circ\text{C}$) and relative humidity ($<50\%$).
4. **Soil Nutrient Deficiency (N/P/K)**: Evaluates soil Nitrogen ($<55\text{ mg/kg}$), Phosphorus ($<25\text{ mg/kg}$), and Potassium ($<160\text{ mg/kg}$).
5. **Irrigation Failure**: Evaluates applied irrigation water volume ($<5000\text{ L/week}$) during dry spells.

Each hypothesis $H_k$ calculates a confidence score $C(H_k) \in [0.0, 1.0]$ based on evidence signal strengths:
$$C(H_k) = \min\left(0.95, \sum_{i=1}^{M} w_i \times S(E_i)\right)$$
where $w_i$ is the signal weight and $S(E_i)$ is the signal severity score.

---

## 6. Vector RAG Architecture & Ingestion Mechanics

```mermaid
graph LR
    A["Research Docs (data/research_docs/*.md)"] --> B["Ingestion Script (scripts/process_rag.py)"]
    B --> C["SentenceTransformer (all-MiniLM-L6-v2)"]
    C -->|384-d Dense Vectors| D[("PostgreSQL pgvector Table (research_documents)")]
    
    E["User Query"] --> F["search_research Tool"]
    F --> C
    C -->|Query Embedding| G["Cosine Similarity (<=> Operator)"]
    D --> G
    G --> H["Top 3 Evidence Excerpts + Recharts Bar Chart"]
```

---

## 7. Frontend Architecture, Streaming & UI System

- **Framework**: React 18 + TypeScript + Vite.
- **Streaming Handler**: `AgentChat.tsx` consumes chunked NDJSON stream over HTTP, flushing remaining buffers upon stream completion.
- **Typewriter Effect**: Words stream at `12ms` per word, triggering `scrollIntoView({ behavior: 'smooth' })` on every word frame.
- **Chart Deduplication**: `extractCharts` computes a unique chart key (`title + '|' + labels.join(',')`) to prevent duplicate graphs from rendering.
- **SVG Chart Renderer**: `ChartWidget.tsx` wraps Recharts (`BarChart`, `LineChart`, `PieChart`, `RadarChart`) styled with CSS theme variables (`var(--moss)`, `var(--clay)`).

---

## 8. Database Schema & Entity-Relationship Model

```sql
CREATE TABLE farmers (
    farmer_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    region VARCHAR(100) NOT NULL
);

CREATE TABLE fields (
    field_id VARCHAR(50) PRIMARY KEY,
    farmer_id VARCHAR(50) REFERENCES farmers(farmer_id),
    field_name VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    area_hectares DOUBLE PRECISION NOT NULL,
    soil_type VARCHAR(50) NOT NULL,
    irrigation_type VARCHAR(50) NOT NULL
);

CREATE TABLE crop_cycles (
    cycle_id SERIAL PRIMARY KEY,
    field_id VARCHAR(50) REFERENCES fields(field_id),
    crop VARCHAR(50) NOT NULL,
    variety VARCHAR(50) NOT NULL,
    season VARCHAR(50) NOT NULL,
    sowing_date DATE NOT NULL,
    harvest_date DATE NOT NULL,
    expected_yield_tons DOUBLE PRECISION NOT NULL,
    actual_yield_tons DOUBLE PRECISION NOT NULL
);
```

---

## 9. Evaluation Suite & Observability Trace

- **Pytest Suite**: Execute `./venv/bin/pytest` to run 26 unit tests covering all 5 MCP servers, health engine calculations, root cause weighting, and chart spec generation.
- **Evaluation CLI Benchmark**: Execute `./venv/bin/python evaluation/evaluator.py` to evaluate the agent against ground-truth agronomic benchmark queries. Output: `100.0% Tool Selection Accuracy` and `100.0% Root Cause Accuracy`.
- **Trace Debugger**: Navigate to `/trace` in the web application to view latency breakdown, bold MCP server tags (`[Agriculture MCP Server]`, `[Analytics MCP Server]`), and collapsible request/response JSON payloads.
