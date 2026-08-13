# Crop Intelligence Agent — Project Reference

This is the single source of truth for **what exists in this system and what each piece does**. Every other doc (plan.md, instructions.md) refers back to this file. When an agent (AI or human) is unsure what a function should return or which MCP owns a capability, this file is the answer.

Keep this file in the repo root as `PROJECT_REFERENCE.md` and update it whenever a tool signature changes — it should never drift from the actual code.

---

## 1. System summary

**Product:** Crop Intelligence Agent — a read-only decision-support agent that investigates field performance (yield, weather, soil, irrigation, crop health) and answers natural-language questions with evidence-backed conclusions.

**Core separation of concerns:**

| Layer | Responsibility | Never does |
|---|---|---|
| Gemini (Agent Engine) | Reasoning, planning, tool selection, interpreting numbers, drafting the final answer | Arithmetic, stats, ML, direct SQL |
| MCP servers | Standardized access to data and computation | Reasoning about what the numbers *mean* |
| Python (inside MCP servers) | Deterministic calculation, stats, ML, rules | Deciding what to investigate next |
| PostgreSQL | Structured storage | Anything except storing/retrieving rows |

**Golden rule:** if a number can be computed by Python, Gemini must never compute it itself — it calls a tool and interprets the returned value.

---

## 2. Database schema

Engine: PostgreSQL. All tables below live in one database, referenced by `field_id` / `farmer_id` foreign keys.

### 2.1 `farmers`
| column | type | notes |
|---|---|---|
| farmer_id | PK, text | e.g. `FM21` |
| name | text | |
| region | text | |
| created_at | timestamp | |

### 2.2 `fields`
| column | type | notes |
|---|---|---|
| field_id | PK, text | e.g. `F102` |
| farmer_id | FK → farmers | |
| field_name | text | |
| latitude | float | |
| longitude | float | |
| area_hectares | float | |
| soil_type | text | e.g. loamy, clay, sandy |
| irrigation_type | text | e.g. drip, sprinkler, flood |
| created_at | timestamp | |

### 2.3 `crop_cycles`
| column | type | notes |
|---|---|---|
| cycle_id | PK | |
| field_id | FK | |
| crop | text | |
| variety | text | |
| season | text | e.g. `rabi_2025` |
| sowing_date | date | |
| harvest_date | date | |
| expected_yield_tons | float | |
| actual_yield_tons | float | |

### 2.4 `weather_daily`
| column | type |
|---|---|
| weather_id | PK |
| field_id | FK |
| date | date |
| temperature_avg / min / max | float |
| humidity | float |
| rainfall_mm | float |
| wind_speed | float |
| solar_radiation | float |

### 2.5 `soil_measurements`
| column | type |
|---|---|
| measurement_id | PK |
| field_id | FK |
| date | date |
| soil_moisture | float |
| ph | float |
| nitrogen / phosphorus / potassium | float |
| organic_matter | float |

### 2.6 `crop_health`
| column | type |
|---|---|
| health_id | PK |
| field_id | FK |
| date | date |
| ndvi / ndwi / evi | float |
| plant_height | float |
| canopy_cover | float |

### 2.7 `irrigation_events`
| column | type |
|---|---|
| irrigation_id | PK |
| field_id | FK |
| date | date |
| water_liters | float |
| duration_minutes | int |
| method | text |

### 2.8 `fertilizer_events`
| column | type |
|---|---|
| fertilizer_id | PK |
| field_id | FK |
| date | date |
| fertilizer_type | text |
| nitrogen_kg / phosphorus_kg / potassium_kg | float |

### 2.9 `yield_history`
| column | type |
|---|---|
| yield_id | PK |
| field_id | FK |
| crop | text |
| season | text |
| yield_tons | float |
| yield_per_hectare | float |

### 2.10 `predictions`
| column | type |
|---|---|
| prediction_id | PK |
| field_id | FK |
| prediction_date | date |
| predicted_yield | float |
| lower_bound / upper_bound | float |
| model_version | text |

### 2.11 `anomalies`
| column | type |
|---|---|
| anomaly_id | PK |
| field_id | FK |
| date | date |
| metric | text |
| observed_value / expected_value | float |
| severity | text |
| score | float |

### 2.12 `research_findings`
| column | type |
|---|---|
| finding_id | PK |
| question | text |
| source_url | text |
| source_title | text |
| claim | text |
| relevance_score | float |
| created_at | timestamp |

---

## 3. MCP servers and tools

Tool names exposed to Gemini are always `server.tool_name` (e.g. `agriculture.get_yield_history`) to avoid collisions.

### 3.1 Agriculture MCP (9 tools) — reads `fields`, `crop_cycles`, `yield_history`, `soil_measurements`, `crop_health`, `irrigation_events`, `fertilizer_events`

Purpose: the only MCP allowed to run SQL against the core agricultural tables. Every other server either computes on data this server returns, or fetches from elsewhere.

| Tool | Signature | What it actually does |
|---|---|---|
| `get_field` | `(field_id) -> Field` | Single-row lookup from `fields` joined to `farmers` for the farmer name. Raises `NotFoundError` if the field doesn't exist — never fabricates a field. |
| `list_fields` | `(region?, crop?, soil_type?, limit=100) -> list[FieldSummary]` | Filtered SQL query. `crop` filter joins against the latest `crop_cycles` row per field. Returns lightweight summaries only (no full history) to keep payloads small. |
| `get_crop_history` | `(field_id, seasons=5) -> list[CropCycle]` | Last N `crop_cycles` rows for the field, most recent first. |
| `get_yield_history` | `(field_id, crop?) -> list[YieldRecord]` | Rows from `yield_history`, optionally filtered by crop, ordered oldest→newest so callers can compute deltas easily. |
| `get_soil_data` | `(field_id, start_date, end_date) -> list[SoilMeasurement]` | Ranged query on `soil_measurements`. |
| `get_crop_health` | `(field_id, start_date, end_date) -> list[CropHealthRecord]` | Ranged query on `crop_health` (NDVI/NDWI/EVI/canopy). |
| `get_irrigation_history` | `(field_id, start_date, end_date) -> list[IrrigationEvent]` | Ranged query on `irrigation_events`. |
| `get_fertilizer_history` | `(field_id, start_date, end_date) -> list[FertilizerEvent]` | Ranged query on `fertilizer_events`. |
| `get_field_snapshot` | `(field_id, date) -> FieldSnapshot` | Convenience aggregator: pulls the *nearest available* row on/before `date` from soil, crop_health, irrigation and fertilizer tables plus the active crop_cycle, and returns one composite object. Internally calls the same queries as the tools above rather than duplicating SQL — this is the tool the agent should reach for first when it needs "current state" instead of full history. |
| `compare_fields` | `(field_ids, metric, start_date, end_date) -> ComparisonResult` | Pulls the requested metric's time series for each field_id and returns them side-by-side (no statistics — that's Analytics MCP's job). |

**Resources** (application-controlled context, not callable actions):
- `agriculture://schema` — table/column reference, for the agent's own grounding.
- `agriculture://crops` — enum of valid crop values.
- `agriculture://soil-types` — enum of valid soil types.
- `agriculture://metrics` — enum of metric names accepted by `compare_fields`.
- `agriculture://field/{field_id}` — cached latest profile for a field, cheaper than calling `get_field` when just skimming context.

---

### 3.2 Weather MCP (5 tools) — reads `weather_daily`, also touches soil/irrigation for stress index

| Tool | Signature | What it actually does |
|---|---|---|
| `get_weather` | `(field_id, start_date, end_date) -> list[WeatherRecord]` | Raw daily rows from `weather_daily`. |
| `get_weather_summary` | `(field_id, start_date, end_date) -> WeatherSummary` | Aggregates the raw rows: avg temp, total rainfall, avg humidity, max temp, count of days over a heat threshold (`heat_days`), count of days with rain (`rain_days`). This is arithmetic, done in Python/Pandas, never by Gemini. |
| `compare_weather_periods` | `(field_id, period_a_start, period_a_end, period_b_start, period_b_end) -> WeatherComparison` | Calls `get_weather_summary` twice internally and returns both summaries plus the deltas (absolute and %) for each metric. |
| `calculate_water_stress_index` | `(field_id, start_date, end_date) -> WaterStressResult` | Composite score combining rainfall deficit vs. crop norm, temperature excess, and (if available) soil moisture and irrigation volume for the same window. Returns a 0–1 index plus a categorical label (`low`/`moderate`/`high`/`severe`). |
| `get_extreme_weather_events` | `(field_id, start_date, end_date) -> list[WeatherEvent]` | Scans the daily series for heatwaves (N consecutive days over threshold), extreme single-day rainfall, and dry spells (N consecutive days with 0 rainfall). Returns each as a typed event with start/end date and severity. |

---

### 3.3 Analytics MCP (10 tools) — pure computation, no DB access, no field_id awareness beyond whatever's passed in

Purpose: generic statistics/ML-adjacent math that any other server (or the agent) can call. This server is stateless and never touches the database directly — everything it needs comes in as arguments.

| Tool | Signature | What it actually does |
|---|---|---|
| `calculate_yield_change` | `(current_yield, previous_yield) -> YieldChange` | `absolute_change = current - previous`, `percentage_change = (current-previous)/previous*100`, `direction` derived from the sign. |
| `calculate_average` | `(values) -> float` | Mean. Trivial but exists so Gemini never does it inline. |
| `calculate_correlation` | `(x, y, method="pearson") -> CorrelationResult` | `scipy.stats.pearsonr` (or `spearmanr` if `method="spearman"`). Returns coefficient, method, and sample size so the agent can judge reliability of a correlation from n=4 vs n=40. |
| `calculate_moving_average` | `(values, window) -> list[float]` | Rolling mean via pandas, same length as input (NaN-padded start, or trimmed — document the choice in code and keep it consistent). |
| `calculate_statistics` | `(values) -> StatisticsResult` | mean, median, std, min, max, p25, p75 via numpy/pandas `.describe()`-style computation. |
| `detect_anomalies` | `(values, method="iqr", sensitivity=1.5) -> AnomalyResult` | `iqr`: flag points outside `Q1 - k*IQR` / `Q3 + k*IQR`. `zscore`: flag `|z| > sensitivity`. `rolling`: flag points that deviate from a rolling mean by more than `sensitivity * rolling_std`. Returns indices, values, and a severity score per anomaly. `isolation_forest` is a later addition, not phase-1. |
| `calculate_water_efficiency` | `(yield_tons, water_liters) -> WaterEfficiencyResult` | tons per million liters (or per liter — pick one unit and document it), used to compare fields' irrigation ROI. |
| `calculate_soil_health_score` | `(ph, nitrogen, phosphorus, potassium, organic_matter, crop) -> SoilHealthResult` | Weighted deviation of each input from the ideal range for the given crop (ideal ranges are a lookup table maintained in this server, not invented per-call). Returns 0–100 score plus which nutrient(s) are limiting. |
| `calculate_crop_stress_score` | `(ndvi, soil_moisture, temperature, rainfall) -> CropStressResult` | Weighted composite (documented weights) producing a 0–1 stress score and a label, used by the Recommendation MCP for ranking. |
| `compare_fields` | `(field_metrics, weights) -> list[FieldScore]` | Normalizes each metric across the input fields (min-max or z-score) then computes a weighted sum per the supplied `weights` dict. Returns fields ranked best→worst. Note: this is a **different** `compare_fields` than Agriculture MCP's — Agriculture's version fetches raw series, Analytics' version scores/ranks already-computed metrics. Keep the `server.tool` prefix to avoid confusion. |

---

### 3.4 ML MCP (4 tools) — model training/inference for yield prediction

| Tool | Signature | What it actually does |
|---|---|---|
| `predict_yield` | `(field_id, features) -> YieldPrediction` | Loads the current production `RandomForestRegressor` (features: rainfall, temperature, soil_moisture, pH, N, P, K, NDVI, irrigation, crop, area) and returns point prediction + interval + `model_version`. |
| `predict_batch_yield` | `(field_ids) -> list[YieldPrediction]` | Builds the feature vector for each field from its latest snapshot (reuses Agriculture MCP's snapshot logic via the agent or a shared internal helper — do not duplicate the SQL) and predicts in one batch for efficiency. |
| `train_yield_model` | `(training_config) -> ModelTrainingResult` | Retrains on the full historical dataset, evaluates on a held-out split, returns rmse/mae/r2 and writes a new `model_version` artifact. **Admin-only** — never exposed to the conversational agent's tool list. |
| `explain_prediction` | `(field_id, prediction_id) -> PredictionExplanation` | Runs feature importance / SHAP-style attribution against the stored model for that prediction and returns the top contributing features with signed impact. |

---

### 3.5 Research MCP (5 tools) — external web/knowledge lookup, used conditionally

Purpose: bring in outside agricultural knowledge **only when internal data alone can't explain an observation**. Gemini decides when to call this — it is never in the default tool set for every question.

| Tool | Signature | What it actually does |
|---|---|---|
| `search_agricultural_research` | `(query, region?, crop?, limit=5) -> list[ResearchSource]` | General web/knowledge-base search scoped to agriculture, optionally filtered by region/crop. |
| `fetch_research_source` | `(url) -> ResearchDocument` | Fetches and cleans a specific source's full text for closer reading. |
| `search_crop_disease_information` | `(crop, symptoms, region?) -> list[DiseaseCandidate]` | Symptom-based lookup returning candidate diseases/pests with confidence, used when NDVI or crop_health data shows a pattern inconsistent with weather/soil/irrigation causes. |
| `search_agricultural_guidance` | `(crop, issue, region?) -> list[ResearchSource]` | Best-practice / advisory search (e.g. "how to manage nitrogen deficiency in wheat"). |
| `extract_relevant_claims` | `(document_text, question) -> list[ResearchClaim]` | Given a fetched document and the original question, extracts the specific sentence-level claims relevant to answering it — this is what actually gets cited as evidence, not the raw document. |

Important: this server retrieves evidence; **Gemini makes the interpretation.** Store retrieved findings in `research_findings` so future identical questions can reuse them (see caching, §7).

---

### 3.6 Recommendation MCP (5 tools) — deterministic rules that turn conditions into actions

| Tool | Signature | What it actually does |
|---|---|---|
| `calculate_irrigation_requirement` | `(crop, soil_moisture, target_soil_moisture, area_hectares, weather) -> IrrigationRequirement` | Rule/formula based on the moisture deficit, crop water-need coefficient, and area, adjusted for expected evapotranspiration from the weather dict. Returns liters required, urgency tier, and projected post-irrigation moisture. |
| `rank_interventions` | `(field_state, constraints) -> list[Intervention]` | Evaluates a fixed rule set (low soil moisture → irrigation, low N/P/K → fertilizer, high stress score + disease-like NDVI pattern → recommend research/inspection, etc.) against `field_state`, scores each candidate action, and returns them ranked with `reason_codes` explaining why each fired. |
| `calculate_intervention_priority` | `(severity, confidence, expected_impact, cost) -> float` | Single weighted-priority formula used internally by `rank_interventions` but also exposed standalone for the agent to sanity-check or recompute with adjusted inputs. |
| `simulate_rainfall_scenario` | `(field_id, rainfall_change_percent, baseline_features) -> ScenarioResult` | Adjusts the rainfall feature by the given %, re-derives dependent features (e.g. soil moisture trend), and calls ML MCP's `predict_yield` internally to report the projected yield under the scenario. |
| `simulate_irrigation_scenario` | `(field_id, additional_water_liters, baseline_features) -> ScenarioResult` | Same pattern as above but adjusting irrigation input instead of rainfall. |

---

## 4. Full tool inventory (quick index)

```
agriculture.get_field
agriculture.list_fields
agriculture.get_crop_history
agriculture.get_yield_history
agriculture.get_soil_data
agriculture.get_crop_health
agriculture.get_irrigation_history
agriculture.get_fertilizer_history
agriculture.get_field_snapshot
agriculture.compare_fields

weather.get_weather
weather.get_weather_summary
weather.compare_weather_periods
weather.calculate_water_stress_index
weather.get_extreme_weather_events

analytics.calculate_yield_change
analytics.calculate_average
analytics.calculate_correlation
analytics.calculate_moving_average
analytics.calculate_statistics
analytics.detect_anomalies
analytics.calculate_water_efficiency
analytics.calculate_soil_health_score
analytics.calculate_crop_stress_score
analytics.compare_fields

ml.predict_yield
ml.predict_batch_yield
ml.train_yield_model        (admin only, not in agent tool set)
ml.explain_prediction

research.search_agricultural_research
research.fetch_research_source
research.search_crop_disease_information
research.search_agricultural_guidance
research.extract_relevant_claims

recommendation.calculate_irrigation_requirement
recommendation.rank_interventions
recommendation.calculate_intervention_priority
recommendation.simulate_rainfall_scenario
recommendation.simulate_irrigation_scenario
```

~34 tools total. **Gemini never sees all 34 at once** — see §6, tool routing.

---

## 5. Agent Engine (not an MCP server — the orchestration brain)

Lives in `agent/`. Wraps the Gemini API, the MCP client manager, and validation logic.

| Function | Signature | What it actually does |
|---|---|---|
| `create_agent_session` | `(user_id, question) -> AgentSession` | Creates a new session row/object with `RECEIVED` state, stores the raw question. |
| `build_agent_context` | `(session_id) -> AgentContext` | Assembles system prompt + agent policy + tool catalog (filtered per §6) + prior observations + the question into the payload Gemini will see. |
| `plan_investigation` | `(question, context) -> InvestigationPlan` | Asks Gemini to classify the task type (diagnosis/comparison/prediction/anomaly_detection/recommendation/simulation/research) and propose an ordered list of `{goal, server, tool}` steps. This plan is a *starting hypothesis*, not a rigid script — the loop can deviate based on observations. |
| `execute_tool_call` | `(server_name, tool_name, arguments) -> ToolExecutionResult` | Delegates to the MCP Client Manager's `call_tool`, wraps in timeout/retry/error handling (see §8), and records an `Evidence` object. |
| `evaluate_observation` | `(observation, investigation_state) -> ObservationAssessment` | Gemini call: given the latest tool result and everything gathered so far, decide whether it answers part of the question, is unexpected/anomalous, or motivates a further tool call. |
| `should_continue` | `(state) -> bool` | Deterministic guardrail (not Gemini) checking iteration count, time budget, and whether the last N calls added no new evidence — prevents infinite tool-call loops regardless of what Gemini "wants." |
| `validate_conclusion` | `(conclusion, evidence) -> ValidationResult` | Checks every numeric claim in the draft conclusion traces back to an `Evidence` entry, that a hypothesis isn't stated as fact, and that a confidence score is present. Rejects (sends back to `REASONING`) if not. |
| `generate_final_response` | `(question, evidence, conclusion) -> FinalResponse` | Formats the validated conclusion, cited evidence, and confidence into the response object the API returns. |

### 5.1 Agent state machine

```
RECEIVED → UNDERSTANDING → PLANNING → EXECUTING → OBSERVING → REASONING
   → (NEEDS_MORE_DATA → EXECUTING, loop) → VALIDATING → FINALIZING → COMPLETED
                                                                 ↘ FAILED (any stage, on unrecoverable error)
```

### 5.2 Evidence model

Every tool result that materially informs the answer becomes:

```python
Evidence(
    source_server="analytics",
    tool="calculate_correlation",
    input={...},
    result={...},
    timestamp=...,
)
```

The final conclusion must cite evidence IDs (`E12`, `E13`, ...), not just assert numbers. This is what makes the trace auditable instead of a black box.

---

## 6. MCP Client Manager

Lives in `mcp/client/`. This is the only code that actually knows how to speak MCP; the Agent Engine calls it, never the raw MCP SDK directly.

| Function | Signature | What it actually does |
|---|---|---|
| `connect_servers` | `(server_configs) -> MCPConnectionPool` | Opens a connection (stdio locally, Streamable HTTP in deployment) to each configured MCP server and keeps the pool alive for the process lifetime. |
| `list_all_tools` | `() -> list[MCPTool]` | Calls `tools/list` on every connected server and returns the normalized, prefixed (`server.tool`) catalog. |
| `list_server_tools` | `(server_name) -> list[MCPTool]` | Same, scoped to one server — this is what powers §6's task-type filtering. |
| `call_tool` | `(server_name, tool_name, arguments) -> ToolExecutionResult` | Actually invokes the tool over the transport and returns a typed result or a typed error. |
| `read_resource` | `(server_name, uri) -> ResourceResult` | Reads an MCP resource (e.g. `agriculture://field/F102`). |
| `get_server_health` | `() -> list[ServerHealth]` | Liveness/latency check per server, surfaced on a health endpoint. |

### 6.1 Tool routing by task type

Gemini classifies the question first, and only that subset of servers' tools is included in the next call's tool catalog — this is what keeps a 34-tool surface from confusing the model.

| Task type | Servers exposed |
|---|---|
| diagnosis | Agriculture, Weather, Analytics, Research |
| comparison | Agriculture, Analytics |
| prediction | Agriculture, Analytics, ML |
| anomaly_detection | Agriculture, Analytics |
| recommendation / irrigation | Agriculture, Weather, Analytics, Recommendation |
| simulation | Agriculture, Analytics, ML, Recommendation |
| research | Agriculture, Research |

---

## 7. Caching

Cache (short-to-medium TTL, invalidate on write): field metadata, crop/soil-type enums, tool catalogs, research results (also persisted permanently to `research_findings` for reuse across sessions).

Never cache indefinitely: weather, soil, crop_health, irrigation/fertilizer events, predictions — these change as new data arrives.

---

## 8. Error handling contract

Every `call_tool` invocation must apply: timeout, limited retry (idempotent reads only), input validation against the tool's schema, and typed error capture (`TimeoutError`, `ValidationError`, `MCPError`). On failure, the Agent Engine must tell Gemini the tool failed — **never substitute a hallucinated value**. A failed tool call is itself recorded as an `Evidence`-adjacent event so the trace shows it.

---

## 9. FastAPI surface

| Endpoint | Function | Purpose |
|---|---|---|
| `POST /api/agent/sessions` | `create_session` | Start a new agent session for a question. |
| `POST /api/agent/sessions/{id}/run` | `run_agent` | Execute the agent loop for that session to completion (or streamed steps). |
| `GET /api/agent/sessions/{id}` | `get_session` | Session status + final answer once available. |
| `GET /api/agent/sessions/{id}/trace` | `get_agent_trace` | Full list of `AgentEvent`s (tool calls, state transitions) for the execution-trace UI. |
| `GET /api/fields` | `get_fields` | List/filter fields for the dashboard. |
| `GET /api/fields/{field_id}` | `get_field_dashboard` | Aggregated dashboard payload for one field. |
| `POST /api/simulations/rainfall` | `run_rainfall_simulation` | Direct (non-chat) entry point into the rainfall what-if flow. |

---

## 10. Security posture (phase 1)

The system is **read-only**. No tool may write to `fields`, `yield_history`, `soil_measurements`, `crop_health`, or any farmer/crop record. `ml.train_yield_model` is an admin/backend-only operation, never in the agent's callable tool set. Future write actions (`create_irrigation_plan`, `generate_report`) are explicitly out of scope until an approval workflow exists — and actual equipment control is out of scope indefinitely without one.
