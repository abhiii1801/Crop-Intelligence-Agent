# Instructions for the Build Agent

You are building the **Crop Intelligence Agent**. Before writing any code, read these three files in this order:

1. `project-reference.md` — what every function, tool, table, and endpoint is supposed to do. This is the spec. If your implementation and this file disagree, this file wins unless the user explicitly tells you otherwise.
2. `plan.md` — the phase order. Work through phases sequentially. Do not start Phase N+1 until Phase N's exit criterion is met.
3. `frontend-design.md` — only relevant once you reach Phase 11.

## How to work

- **One phase at a time.** At the start of each phase, restate the phase's goal and exit criterion in your own words before touching code, so it's clear what "done" means.
- **Test as you go, not at the end.** Each MCP server phase (2, 3, 5, 6, 7, 8) ends with tests calling the tools directly, independent of Gemini. Don't wire a server into the agent loop until its own tests pass standalone.
- **Never invent a tool signature that isn't in `project-reference.md`.** If you find you need a tool that isn't documented there, stop and add it to `project-reference.md` first — with its purpose, signature, and what it actually computes — then implement it. The reference file must never fall behind the code.
- **Keep the reasoning/computation boundary sharp.** Any time you're about to write a prompt instruction telling Gemini to "calculate," "average," "correlate," "score," or "rank" something — stop. That's a tool, not a prompt instruction. Gemini's job is choosing which tool to call and interpreting what comes back, never doing the arithmetic itself.
- **Evidence discipline.** Every tool result that ends up supporting the final answer must be captured as an `Evidence` object (see `project-reference.md` §5.2) with the source server, tool, input, and result. The final response's claims must be traceable to specific evidence IDs. If you can't trace a claim back to a tool call, the conclusion isn't ready — send it back through validation rather than shipping it.
- **Read-only until told otherwise.** No tool you write in phases 0–12 may write to `fields`, `yield_history`, `soil_measurements`, `crop_health`, `irrigation_events`, or `fertilizer_events`. `ml.train_yield_model` is the one exception, and it must only be reachable via `scripts/train_model.py`, never from the conversational agent's tool list.
- **Tool routing, not a tool dump.** Never register all ~34 tools with Gemini in a single call. Classify the task type first (`project-reference.md` §6.1) and only pass that subset's tool catalog. If you're unsure which group a new tool belongs to, add it to the narrowest group that makes sense and note the reasoning in a comment.
- **Research is conditional, not default.** Don't call any `research.*` tool unless internal data (Agriculture/Weather/Analytics) leaves a real gap — e.g. an NDVI anomaly with no matching weather, soil, or irrigation explanation. If you find the agent reaching for Research on straightforward water-stress questions, that's a bug — fix the planning prompt, don't just leave it.
- **Errors are errors, not hallucinations.** When a tool call fails (timeout, validation error, MCP error), the agent must surface that the tool failed and reason with the data it has — it must never invent a plausible-looking replacement value. Cover this with at least one deliberate failure-injection test.
- **Prefer small, verifiable steps over large rewrites.** When implementing an MCP server, write and test one tool at a time rather than all of a server's tools in one untested pass — errors compound fast across 5–10 tools per server.
- **Keep `project-reference.md` and the code in sync.** If a signature, return shape, or business rule changes during implementation, update the reference file in the same change. This file is what a future session (human or AI) uses to re-orient — treat it as part of the deliverable, not incidental documentation.

## When something is ambiguous

The build spec deliberately leaves some things as implementation details (exact weighting formulas in `calculate_soil_health_score`, exact thresholds for `get_extreme_weather_events`, etc.). When you hit one of these:

1. Make a reasonable, documented choice.
2. Write it down as a code comment and, if it's load-bearing for correctness, in `project-reference.md` too.
3. Don't block on asking for clarification unless the choice would change the system's architecture (e.g. which server owns a capability, or whether something should be read-only).

## Definition of done for the whole project

- All phases in `plan.md` complete with their exit criteria met.
- `evaluation/runner.py` produces a metrics report showing the agent correctly identifies root causes across the ground-truth test scenarios (Phase 9).
- The dashboard (Phase 11) lets a user ask a question and see both the cited answer and the underlying execution trace.
- `docker-compose up` from a clean checkout brings up the full stack.
