# Crop Intelligence Agent — Build Plan

This plan sequences the work so the system is always runnable and testable, never a half-finished pile of stubs. Each phase has a clear **exit criterion** — don't move to the next phase until it's met. Full detail on every function/tool referenced here lives in `project-reference.md`; this file is only the *order of operations*.

Do not build everything at once. Do not connect all 6 MCP servers to Gemini before even one of them works standalone.

---

## Phase 0 — Project scaffolding

**Do:**
- Create the repository structure exactly as defined in `project-reference.md` §-adjacent structure (or `instructions.md` if you've placed it there) — `apps/`, `agent/`, `mcp/client/`, `mcp/servers/*`, `data/`, `db/`, `ml/`, `research/`, `evaluation/`, `tests/`, `scripts/`.
- Set up `pyproject.toml`, `.env.example`, `docker-compose.yml` skeleton (Postgres service only for now), `Makefile` with at least `make db-up`, `make seed`, `make test`.
- Pin the MCP Python SDK (current stable v2 line) and confirm `stdio` transport works with a trivial "hello world" MCP server before writing any real tool.

**Exit criterion:** `docker-compose up` brings up an empty Postgres; a throwaway MCP server with one dummy tool can be called from a throwaway Python client script.

---

## Phase 1 — Database + synthetic dataset

**Do:**
- Implement the schema from `project-reference.md` §2 as migrations in `db/migrations/`.
- Build `scripts/generate_dataset.py` to produce synthetic data with **known ground truth**, covering these field archetypes (spec §26):
  - Healthy fields (good rainfall, normal NDVI, good soil moisture, yield near expected)
  - Water-stress fields (low rainfall, low soil moisture, low irrigation, declining NDVI, reduced yield)
  - Heat-stress fields (high temp, low humidity, heat events, crop-health decline)
  - Nutrient-deficiency fields (low N/P/K, normal rainfall, declining growth, reduced yield)
  - Disease-like fields (normal soil/rainfall, rapid NDVI decline, localized anomaly)
- Target scale: ~100 fields, 5 crops, 2–3 seasons, daily weather, periodic soil/crop-health/irrigation/fertilizer records.
- `scripts/seed_database.py` loads the generated data into Postgres via `db/repositories/`.
- Tag each synthetic field in a side table or config (`data/synthetic/ground_truth.json`) with its intended archetype — this becomes the answer key for Phase 9 evaluation.

**Exit criterion:** Postgres contains ~100 fields with multi-season, multi-table history, and you have a ground-truth mapping of `field_id → archetype` for later evaluation.

---

## Phase 2 — Agriculture MCP Server

**Do:**
- Implement all 9 tools listed under Agriculture MCP in `project-reference.md` §3.1, plus the 5 resources.
- Write `tests/mcp/test_agriculture.py` calling each tool directly against the seeded database (no Gemini involved yet).
- Confirm `get_field_snapshot` correctly assembles cross-table "nearest available data" rather than requiring an exact date match.

**Exit criterion:** every Agriculture tool can be called standalone (via a test client) and returns correct data for at least 3 different seeded fields.

---

## Phase 3 — Analytics MCP Server

**Do:**
- Implement all 10 tools in `project-reference.md` §3.3 using pandas/numpy/scipy.
- Unit test each against hand-computed expected values (e.g. feed `calculate_correlation` a known series and check the coefficient, not just "does it run").
- Document the fixed weights/thresholds used inside `calculate_soil_health_score` and `calculate_crop_stress_score` in code comments — these should not silently drift.

**Exit criterion:** `tests/unit/` has passing tests for every Analytics tool with known-answer assertions, not just smoke tests.

---

## Phase 4 — Agent v1 (Gemini + Agriculture + Analytics only)

**Do:**
- Build the MCP Client Manager (`mcp/client/`) with `connect_servers`, `list_all_tools`, `call_tool`.
- Build the Agent Engine loop (`agent/agent.py`) implementing the state machine in `project-reference.md` §5.1, connected to **only** Agriculture + Analytics for now.
- Implement `plan_investigation`, `execute_tool_call`, `evaluate_observation`, `should_continue`, `validate_conclusion`, `generate_final_response`.
- Manually run the question *"Why did F102 underperform?"* end to end and inspect the trace.

**Exit criterion:** the agent produces a coherent, evidence-cited answer using only SQL-backed data and stats — no weather, ML, or research yet. This proves the core loop before adding complexity.

---

## Phase 5 — Weather MCP Server

**Do:** implement all 5 tools from `project-reference.md` §3.2. Add Weather to the agent's connected servers and to the `diagnosis` / `recommendation` / `simulation` routing groups.

**Exit criterion:** the same F102 question now pulls in rainfall/temperature context and `compare_weather_periods` correctly explains a yield-affecting weather shift.

---

## Phase 6 — ML MCP Server

**Do:**
- Implement `train_yield_model` first (admin script, run via `scripts/train_model.py`, not exposed to the agent).
- Train the initial `RandomForestRegressor` on the synthetic dataset's features (rainfall, temperature, soil_moisture, pH, N, P, K, NDVI, irrigation, crop, area).
- Implement `predict_yield`, `predict_batch_yield`, `explain_prediction`.
- Add ML to the `prediction` and `simulation` routing groups only — never to `diagnosis` by default.

**Exit criterion:** `predict_batch_yield` across all fields produces plausible predictions, and `explain_prediction` returns sensible top features (e.g. soil_moisture/NDVI dominate for water-stress fields).

---

## Phase 7 — Research MCP Server

**Do:**
- Implement all 5 tools in `project-reference.md` §3.5.
- Wire the **conditional-use rule**: the agent only calls Research when internal data doesn't fully explain an anomaly (e.g. NDVI drop with no matching weather/soil/irrigation signal) — verify this by testing that a plain water-stress question does *not* trigger a research call, but a disease-like-archetype question does.
- Persist findings to `research_findings` so repeat questions reuse them.

**Exit criterion:** research calls only fire on the disease-like/anomalous archetype questions in your test set, not on every question.

---

## Phase 8 — Recommendation MCP Server

**Do:** implement all 5 tools in `project-reference.md` §3.6. Add Recommendation to the `recommendation`/`irrigation` and `simulation` routing groups. Test the three example workflows from the spec:
1. "Why did F102's yield fall?" (diagnosis)
2. "Which 5 fields should receive irrigation first?" (recommendation)
3. "What if rainfall is 20% lower?" (simulation)

**Exit criterion:** all three workflows run end-to-end with correct tool selection per the routing table and produce cited, validated answers.

---

## Phase 9 — Agent evaluation framework

**Do:**
- Build `evaluation/cases/` with 30–50 scenarios against the ground-truth archetypes from Phase 1 (10 water-stress, 10 nutrient, 10 heat-stress, 10 healthy, plus disease-like cases).
- Each case defines `question`, `expected_cause`, `required_tools` per the format in `project-reference.md`.
- Build `evaluation/runner.py` and `evaluation/metrics.py` measuring: tool selection accuracy, root-cause accuracy, numerical accuracy, evidence coverage, unnecessary tool calls, execution time, token usage.
- Run the full suite and fix systematic misclassifications (wrong tool routing, wrong task-type classification, etc.) before moving on.

**Exit criterion:** the agent correctly identifies the root cause for a clear majority of ground-truth cases, and the metrics report is saved for reference (this becomes your interview evidence).

---

## Phase 10 — FastAPI backend

**Do:** implement the endpoints in `project-reference.md` §9, backed by the Agent Engine and Agriculture MCP for dashboard queries. Add request/response schemas under `apps/api/schemas/`.

**Exit criterion:** all endpoints work via `curl`/Postman, including streaming or polling for a running agent session.

---

## Phase 11 — React dashboard

**Do:** build the 4 screens (see `frontend-design.md` for visual direction):
1. **Dashboard** — field counts by risk tier.
2. **Field Explorer** — single-field detail (yield, NDVI, soil moisture, risk).
3. **Agent chat** — ask questions, see the investigation happen.
4. **Execution trace** — the literal tool-call sequence per session, for demonstrating the agent's reasoning.

**Exit criterion:** a user can go from "open the app" to "ask a question" to "see the cited answer and the trace that produced it" with no manual API calls.

---

## Phase 12 — Docker + deployment polish

**Do:**
- Move from "all MCP servers in one process" to one container per server if you want to demonstrate the production topology (optional — the spec allows keeping them in one process for the whole project if time-constrained).
- Switch transport from `stdio` to Streamable HTTP for any server running in its own container.
- Finalize `docker-compose.yml`: Postgres, FastAPI, MCP servers, frontend.

**Exit criterion:** `docker-compose up` from a clean checkout brings up the entire stack and the dashboard is reachable.

---

## What NOT to do (guardrails for the whole build)

- Don't let Gemini compute anything Python can compute — if you catch yourself writing a prompt like "calculate X", stop and write a tool instead.
- Don't expose all 34 tools to Gemini on every call — always route by task type (`project-reference.md` §6.1).
- Don't call Research MCP on every question — it's conditional.
- Don't add write/mutation tools in phase 1 — the system is read-only until there's an approval workflow.
- Don't skip the evaluation framework (Phase 9) to get to the UI faster — it's the part that proves this is a real agent, not a scripted pipeline.
