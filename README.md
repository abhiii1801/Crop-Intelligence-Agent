# Crop Intelligence Agent 🌾

The **Crop Intelligence Agent** is an autonomous AI system designed to act as a virtual agronomist. It combines relational database querying, machine learning yield predictions, and Retrieval-Augmented Generation (RAG) over agricultural research documents into a single, cohesive LangChain agent. 

This repository includes a **FastAPI backend** wrapping the agent, and a **Vite + React frontend** providing a premium, interactive dashboard to interface with the agent and visualize agricultural data.

---

## 🌟 The Web Interface

The frontend is built with React and strict vanilla CSS, following a high-discipline, minimalist design system featuring custom typography and dynamic "Row of Ticks" visual motifs.

### 1. The Global Dashboard
A dense overview of all fields, categorized by risk status.
> *(Insert Dashboard Screenshot Here)*
- **Overview Sparklines**: Dynamic metric visualization representing crop yield risk.
- **Risk Assessment**: Quick triage of Healthy, At-Risk, and Critical fields.

### 2. Field Explorer
Deep dive into specific fields using monospaced data cards.
> *(Insert Field Explorer Screenshot Here)*
- **Yield History**: Historical trend tracking.
- **Micro-Metrics**: Granular tracking for NDVI, Soil Moisture, and Water Stress.
- **Agent Integration**: One-click deep-link to ask the AI Agent about specific anomalies.

### 3. Agent Chat & Real-Time execution Streaming
A distraction-free chat interface to communicate with the LangGraph agent.
> *(Insert Agent Chat Screenshot Here)*
- **Live Tool Streaming**: Built on Server-Sent Events (SSE). Watch the agent think and route to tools in real-time right in the UI (`✓ calling predict_yield()...`).
- **Markdown Rendering**: Beautifully formatted reports, tables, and lists.
- **Persistent Memory**: Chat history is synced to `localStorage`.

### 4. Execution Trace Audit
A developer/agronomist audit log.
> *(Insert Execution Trace Screenshot Here)*
- Explore the raw JSON inputs and outputs of every tool the LLM decided to fire to reach its conclusion.

---

## 🛠️ The Agent Capabilities (MCP Servers)

The system exposes 13 robust capabilities. The overarching LangChain Agent autonomously decides which tools to run to answer complex farming questions.

### 1. 📊 Agriculture Server
Handles traditional relational data interfacing with a PostgreSQL database.
- **`list_fields`**: Returns all fields belonging to a specific farmer.
- **`get_field`**: Retrieves basic field metadata.
- **`get_crop_history`**: Lists past crops grown, varieties, and seasons.
- **`get_yield_history`**: Analyzes historical yields for a given field over multiple years.
- **`get_soil_data`**: Pulls a time-series history of pH, nitrogen, phosphorus, and moisture.
- **`get_crop_health`**: Extracts spectral metrics like NDVI and EVI from historical records.
- **`get_irrigation_history`**: Tracks water usage and irrigation events.
- **`get_fertilizer_history`**: Details the timeline of fertilizer applications.
- **`get_field_snapshot`**: Returns a comprehensive unified summary of a field on a specific date.
- **`compare_fields`**: Statistically compares the performance of two different fields.

### 2. 🧠 Analysis Server
Brings advanced analytics and vector-based machine learning inference.
- **`search_research (RAG)`**: Leverages `sentence-transformers` locally to embed user queries and uses `pgvector` to find answers from a vectorized database of agricultural research. 
- **`predict_yield`**: Trains a Scikit-Learn `RandomForestRegressor` on the fly to predict the upcoming season's yield.
- **`detect_anomaly`**: Evaluates the last 30 time-series observations using the Interquartile Range (IQR) method to flag significant drops or spikes.

---

## 🚀 How to Run

Ensure Docker is running and your virtual environment is activated (`source venv/bin/activate`).
Ensure you have an `OPENROUTER_API_KEY` configured.

### 1. Start the API Backend
The FastAPI server will wrap the LangGraph agent and expose SSE streaming on port 8000.
```bash
# From the root directory:
source venv/bin/activate
PYTHONPATH=. uvicorn apps.api.main:app --port 8000 --reload
```

### 2. Start the Frontend Application
The Vite server will proxy API requests to the backend.
```bash
# In a new terminal window:
cd apps/frontend
npm run dev
```
Navigate to **http://localhost:5173** to view the app!

---

## 🏗️ Architecture Stack
- **Frontend**: React, Vite, React-Router, React-Markdown.
- **Backend API**: FastAPI, Uvicorn, Server-Sent Events (SSE).
- **Database**: PostgreSQL 15 + `pgvector` via Docker.
- **Machine Learning**: `scikit-learn` (Random Forests), `sentence-transformers` (Local Embeddings).
- **Agent Orchestration**: `langchain`, `langgraph`, `langchain-openai`.
