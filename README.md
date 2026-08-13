# Crop Intelligence Agent 🌾

Crop Intelligence Agent is an autonomous agricultural intelligence platform that combines Agentic AI, MCP, machine learning, and RAG to investigate crop performance, identify potential causes of field stress, predict yield, and generate evidence-backed recommendations.

---

## ⚡ Key Features

* **Autonomous Agricultural Investigation**: Uses LangGraph and OpenRouter to plan investigations, select MCP tools, analyze returned evidence, and generate final reports.
* **Multi-MCP Architecture**: Separates agricultural data, analytics, research, recommendations, and visualization into specialized MCP servers.
* **Root-Cause Analysis**: Evaluates water stress, heat stress, nutrient deficiency, pathogen/disease, and irrigation failure using structured field evidence.
* **Yield Prediction**: Uses a Scikit-Learn Random Forest model to predict upcoming crop yield and explain important contributing features.
* **Field Health & Risk Scoring**: Combines yield, soil, water, crop-health, and weather signals into an overall field health assessment.
* **Anomaly Detection**: Detects unusual changes in agricultural time-series data using IQR-based analysis.
* **Agricultural RAG**: Searches agricultural research using Sentence Transformers and PostgreSQL + pgvector.
* **What-If Simulation**: Simulates rainfall, irrigation, and fertilizer changes to estimate their impact on field outcomes.
* **Real-Time Agent Trace**: Streams agent states and MCP tool execution to the frontend for transparent investigation tracking.
* **Interactive Analytics Dashboard**: Provides field exploration, historical trends, predictions, risk indicators, charts, and agent-driven analysis.

---

## 🖥️ Screen Gallery

### 1. Global Dashboard

Overview of field health, risk distribution, crop performance, and key agricultural metrics.

![Dashboard](assets/dashboard.png)

### 2. Field Explorer

Detailed field-level view containing crop information, yield history, soil measurements, crop-health indicators, irrigation, and other telemetry.

![Field Explorer](assets/field-explorer.png)
![Field Info](assets/field-info.png)

### 3. Agent Chat

Interact with the agricultural agent using natural language to investigate fields, predict yield, compare fields, or run simulations.

![Agent Chat](assets/agent-chat.png)

### 4. Agent Execution Trace

Real-time view of the agent's planning, MCP tool calls, returned data, validation, and final reasoning.

![Execution Trace](assets/execution-trace.png)

### 5. Root-Cause Analysis

Shows competing agricultural hypotheses and their evidence-based confidence scores.

![Root Cause Analysis](assets/root-cause.png)

### 6. Yield Prediction

Displays predicted yield together with model explanations and relevant agricultural features.

![Yield Prediction](assets/yield-prediction.png)

---

## 🔌 MCP Servers

The system uses five specialized MCP servers.

| MCP Server | Purpose | Tools |
| :--- | :--- | :--- |
| **Agriculture** | Structured field and crop data | `list_fields`, `get_field`, `get_crop_history`, `get_yield_history`, `get_soil_data`, `get_crop_health`, `compare_fields` |
| **Analytics** | ML, statistics and agricultural analysis | `predict_yield`, `explain_prediction`, `detect_anomaly`, `analyze_root_cause`, `get_field_health_score` |
| **Research** | Agricultural RAG | `search_research` |
| **Recommendation** | Scenario analysis | `simulate_rainfall_scenario`, `simulate_irrigation_scenario`, `simulate_fertilizer_scenario` |
| **Visualization** | Frontend chart generation | `generate_chart` |

---

## 🧠 How It Works

A typical request such as:

> **"Why did Field F001's wheat yield decrease?"**

flows through the system as:

```text
User Query
    ↓
FastAPI
    ↓
LangGraph Agent
    ↓
OpenRouter LLM
    ↓
Investigation Plan
    ↓
MCP Client
    ↓
┌──────────────────────────────────────┐
│ Agriculture MCP → field/yield data   │
│ Analytics MCP   → statistical/ML     │
│ Research MCP    → agricultural RAG   │
│ Recommendation → scenario analysis   │
└──────────────────────────────────────┘
    ↓
Evidence Collection
    ↓
Validation & Reasoning
    ↓
OpenRouter LLM
    ↓
Evidence-backed Response
```

The LLM handles planning, tool selection, reasoning, and explanation, while deterministic calculations, database queries, ML inference, RAG retrieval, and simulations are handled by the application.

---

## 🔬 Root-Cause Analysis

The agent evaluates multiple possible causes rather than directly asking the LLM to guess.

```text
Field Data
   ↓
Yield / Soil / Weather / NDVI / Irrigation
   ↓
Hypothesis Evaluation
   ├── Water Stress
   ├── Heat Stress
   ├── Nutrient Deficiency
   ├── Pathogen / Disease
   └── Irrigation Failure
   ↓
Evidence Scores
   ↓
Most Likely Cause + Confidence
```

---

## 📈 Machine Learning & RAG

### Yield Prediction

The Analytics MCP trains/invokes a Scikit-Learn `RandomForestRegressor` using agricultural features such as:

```text
Soil Moisture
NDVI
Rainfall
Temperature
Nitrogen
Historical Yield
```

### Research RAG

```text
Agricultural Documents
        ↓
Sentence Transformers
        ↓
Vector Embeddings
        ↓
PostgreSQL + pgvector
        ↓
Semantic Search
        ↓
Relevant Research
        ↓
Agent Reasoning
```

---

## 🛠️ Technology Stack

* **Frontend**: React, Vite, React Router, React Markdown, Recharts, Vanilla CSS
* **Backend**: Python, FastAPI, Uvicorn
* **Agent Orchestration**: LangChain, LangGraph, OpenRouter
* **Agent Communication**: Model Context Protocol (MCP), FastMCP
* **Database**: PostgreSQL, pgvector
* **Machine Learning**: Scikit-Learn, Pandas, NumPy
* **RAG**: Sentence Transformers, pgvector
* **Streaming**: Server-Sent Events / real-time execution streaming
* **Infrastructure**: Docker

---

## 📂 Project Structure

```text
crop-intelligence-agent/
├── agent/
│   ├── core.py
│   └── root_cause/
│       └── engine.py
├── apps/
│   ├── api/
│   │   └── main.py
│   └── frontend/
│       ├── src/
│       └── package.json
├── mcp_system/
│   ├── client/
│   │   └── manager.py
│   └── servers/
│       ├── agriculture_server.py
│       ├── analytics_server.py
│       ├── research_server.py
│       ├── recommendation_server.py
│       └── visualization_server.py
├── data/
│   └── research_docs/
├── evaluation/
├── scripts/
├── tests/
├── docker-compose.yml
├── pyproject.toml
└── README.md
```

---

## 🚀 Getting Started

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Create the Python environment

```bash
python -m venv venv
source venv/bin/activate
pip install -e .
```

### 3. Configure environment variables

Create `.env`:

```env
OPENROUTER_API_KEY=your_api_key
DATABASE_URL=your_postgresql_url
OPENROUTER_MODEL=your_openrouter_model
```

### 4. Start the backend

```bash
PYTHONPATH=. uvicorn apps.api.main:app --port 8000 --reload
```

### 5. Start the frontend

```bash
cd apps/frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

---

## 💬 Example Queries

```text
Why did Field F001's yield decrease?

Which fields are currently at the highest risk?

Predict the next season's yield for F003.

What factors are affecting F003's yield prediction?

Detect anomalies in F004's NDVI.

What is the most likely cause of F005's crop stress?

What happens if rainfall decreases by 20% for F006?

Would additional irrigation improve F007's expected yield?

Compare F001, F002 and F003.
```

---

## 🧪 Evaluation

The project includes unit tests for MCP servers, analytical functions, root-cause scoring, and visualization generation, along with an agent evaluation benchmark covering tool selection and root-cause analysis.

```bash
pytest
```

---

## 🔮 Future Scope

* Satellite imagery and geospatial MCP
* Live weather and IoT soil sensors
* Crop disease computer vision
* Advanced time-series forecasting
* Human approval workflows
* Production authentication and deployment