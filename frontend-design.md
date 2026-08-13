# Frontend Design Direction — Crop Intelligence Agent

Brief, restated: a **minimal, light-themed dashboard** for four screens (Dashboard, Field Explorer, Agent chat, Execution trace). It should read as a real operational tool — the kind an agronomist would trust with real decisions — not a generic AI-wrapper landing page. Modern, quiet, data-forward.

**What to actively avoid:** warm cream (#F4F1EA) + terracotta accent, dark mode + neon accent, gradient hero cards, oversized rounded "AI assistant" bubbles, purple/violet gradients, generic shadow-heavy cards, emoji as icons. These are the current AI-default tells — a real product in this space (think a farm-management SaaS, not a chatbot demo) doesn't look like that.

---

## 1. Token system

### Color — 6 named values, used with discipline

| Name | Hex | Role |
|---|---|---|
| `paper` | `#F8F7F3` | App background. A slightly warm, muted off-white — not stark white, not cream-cliché. |
| `ink` | `#1E2420` | Primary text. A near-black with a faint green undertone, not pure #000. |
| `mist` | `#E7E5DD` | Hairline borders, dividers, subtle field backgrounds. |
| `moss` | `#3B5D46` | Primary accent — the one saturated color used for the agent's active state, primary buttons, and the signature element. A deep, muted field-green, not a bright "eco" green. |
| `clay` | `#B5652F` | Secondary accent, used sparingly — risk/attention indicators (not error). |
| `signal-red` | `#A23B3B` | Reserved exclusively for "critical" risk state and destructive actions. Never decorative. |

Neutral risk scale (derived, not separately named): `healthy = moss`, `at-risk = clay`, `critical = signal-red`. This ties the palette directly to the domain instead of being arbitrary.

Do not introduce a 7th color. If a screen seems to need one, it's a sign to reuse an existing token at a different opacity/weight instead.

### Typography — 3 roles

- **Display / headings:** a grounded, slightly condensed grotesque with real character — e.g. **Söhne** or **General Sans** (fallback: `"Inter Tight", sans-serif`). Used at restrained sizes (headings max ~28px on dashboard cards, ~40px only on the field-detail hero number). No oversized hero type — this isn't a marketing page.
- **Body / UI:** a plain, highly legible grotesque — e.g. **Inter** (fallback: system-ui). This carries 90% of the interface: labels, nav, chat text, table cells.
- **Data / mono:** a monospace for numbers, coordinates, field IDs, and the execution trace — e.g. **IBM Plex Mono** or **JetBrains Mono**. Numbers in a UI like this should feel *measured*, and tabular-lining monospace figures make yield/NDVI/moisture values easy to scan and compare down a column.

Type scale is tight and deliberate: 12 / 13 / 15 / 18 / 24 / 40px. Weight does most of the differentiation (500/600 for emphasis), not size jumps.

### Layout concept

- 12-column grid, generous but not wasteful gutters (24px), max content width ~1280px, with a persistent **left rail** (not a top nav bar) — this is what makes it feel like an operational dashboard rather than a website. Rail width 220px, collapsible to icon-only 64px.
- Cards use **hairline borders (1px `mist`)**, not drop shadows, as the primary separation device. Border-radius small and consistent (6px) — not the rounded-everything pill look.
- Density over whitespace-as-decoration: this is a tool people will use daily, so pack real information into cards rather than one stat per giant tile.

### Signature element: "the row"

Real fields are planted in rows. The one recurring visual motif across the whole product is a **thin horizontal row-of-ticks pattern** — a sequence of short vertical hairlines, evenly spaced, that stands in for a planted row. It shows up in exactly three places, quietly:

1. As the **sparkline/progress-bar style** for metrics (yield, NDVI, soil moisture) on Dashboard and Field Explorer — instead of a rounded progress pill, a row of ticks fills left-to-right, moss-colored up to the current value, mist-colored beyond it.
2. As a **loading/thinking indicator** in the Agent chat — ticks fill in sequence left to right while the agent works, replacing a generic spinner.
3. As a **section divider** between trace steps in the Execution Trace screen — a single row of ticks, not a plain `<hr>`.

That's the one place this design spends its boldness. Everything else stays quiet: no other decorative motif, no icon set beyond a small functional line-icon set (16–18px, 1.5px stroke) for nav and status.

---

## 2. Screen-by-screen

### 2.1 Dashboard

```
┌ rail ┬──────────────────────────────────────────────────┐
│      │  Fields overview                    [region ▾]   │
│      │  ──────────────────────────────────────────────  │
│ Dash │  ┌────────────┬────────────┬────────────┬───────┐│
│ Fldx │  │ Total  120 │ Healthy 83 │ At risk 24 │Crit 13││
│ Agnt │  └────────────┴────────────┴────────────┴───────┘│
│ Trce │                                                    │
│      │  Fields needing attention        sort: severity ▾ │
│      │  ┌──────────────────────────────────────────────┐│
│      │  │ F102  Wheat  Punjab   risk ●●●● critical      ││
│      │  │  yield  ▏▏▏▏▏▁▁▁▁▁  -22.9%                    ││
│      │  │  ndvi   ▏▏▏▏▁▁▁▁▁▁  -18%                      ││
│      │  ├──────────────────────────────────────────────┤│
│      │  │ F087  Cotton  Punjab  risk ●●●○ high          ││
│      │  └──────────────────────────────────────────────┘│
└──────┴────────────────────────────────────────────────────┘
```

- The four summary numbers are plain text stats in a single hairline-divided row — not four separate shadowed cards. Counts in mono type.
- The "needing attention" list is the actual working surface — sorted by severity by default, each row showing the row-of-ticks sparkline described above, colored by risk tier.
- Risk is always shown as a colored word + dot cluster, never a colored background wash across the whole row — keep color functional and small.

### 2.2 Field Explorer

```
┌ rail ┬──────────────────────────────────────────────────┐
│      │  ← Fields    F102 · Ramesh Kumar · Punjab         │
│      │  ──────────────────────────────────────────────  │
│      │  Wheat · 4.8 ha · Drip irrigation      risk CRIT  │
│      │                                                    │
│      │  ┌───────────────┐ ┌────────────────────────────┐│
│      │  │  Yield          │  Yield history (5 seasons)  ││
│      │  │  3.7 t/ha       │  ▁▂▃▅▇▆▃▂  ▏▏▏▏▏▁▁▁         ││
│      │  │  ▏▏▏▏▏▁▁▁▁▁     │                              ││
│      │  └───────────────┘ └────────────────────────────┘│
│      │  ┌───────────────┐ ┌───────────────┐ ┌──────────┐│
│      │  │ NDVI    0.41   │ │ Soil moist 21%│ │ Water str││
│      │  │ ▏▏▏▏▁▁▁▁▁▁     │ │ ▏▏▁▁▁▁▁▁▁▁    │ │ HIGH     ││
│      │  └───────────────┘ └───────────────┘ └──────────┘│
│      │                                                    │
│      │  [Ask the agent about this field →]               │
└──────┴────────────────────────────────────────────────────┘
```

- Metric cards are small, dense, mono numerals, ticks-sparkline underneath — consistent with Dashboard so the visual language is learned once.
- One clear call-to-action at the bottom links straight into the Agent chat, pre-scoped to this field — this is the connective tissue between "browsing" and "investigating."

### 2.3 Agent chat

```
┌ rail ┬──────────────────────────────────────────────────┐
│      │  Agent                                            │
│      │  ──────────────────────────────────────────────  │
│      │  You                                               │
│      │  Why is Field F102 underperforming?                │
│      │                                                    │
│      │  Agent            ▏▏▏▏▁▁▁▁▁▁ investigating…       │
│      │  ┌ trace preview ─────────────────────────────┐   │
│      │  │ ✓ yield history   ✓ weather   ✓ soil        │   │
│      │  │ ✓ crop health     … correlation             │   │
│      │  └──────────────────────────────────────────────┘   │
│      │                                                    │
│      │  Primary suspected cause: Water stress            │
│      │  Confidence 0.86                     [view trace →]│
│      │  • Yield -22.9%  • Rainfall -34%  • Soil -39%     │
│      │                                                    │
│      │  ──────────────────────────────────────────────  │
│      │  [ Ask a question…                          ] Send│
└──────┴────────────────────────────────────────────────────┘
```

- No chat bubbles with rounded pill backgrounds — messages are left-aligned text blocks with a small label (`You` / `Agent`), divided by hairlines. This is the single biggest lever against the "generic AI chat" look.
- While working, the row-of-ticks indicator plus a **collapsed live trace preview** (checkmarks appearing as each tool completes) — this is more honest and more interesting than a spinner, and it's free marketing for what makes the system agentic.
- The final answer always renders as: one-line conclusion, confidence score in mono, then a short bullet list of the evidence that produced it, then a link into the full Execution Trace screen. Never a wall of unstructured prose.

### 2.4 Execution Trace

```
┌ rail ┬──────────────────────────────────────────────────┐
│      │  Trace · session #4821                            │
│      │  ──────────────────────────────────────────────  │
│      │  RECEIVED → PLANNING → EXECUTING → REASONING →    │
│      │  VALIDATING → COMPLETED                            │
│      │  ──────────────────────────────────────────────  │
│      │  agriculture.get_yield_history()        83ms      │
│      │  ▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏  │
│      │  weather.compare_weather_periods()     140ms      │
│      │  ▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏  │
│      │  analytics.calculate_correlation()      31ms      │
│      │  ▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏  │
│      │  ▸ input   {field_id: "F102", ...}                │
│      │  ▸ result  {correlation: 0.78, ...}                │
└──────┴────────────────────────────────────────────────────┘
```

- The state-machine progression is shown as a plain horizontal breadcrumb in mono/uppercase, not a stepper with circles and connecting gradient lines.
- Each tool call is a row: `server.tool()` left, duration right, with the tick-row divider between entries (the signature element doing double duty as a rhythm device down a long list).
- Input/result are collapsed by default (`▸`), expandable — this screen is for people who want to audit, so density and scannability matter more than polish.

---

## 3. Interaction & motion

- Motion is functional only: the tick-row fill during "investigating," a 120ms opacity/height transition when expanding a trace row, nothing else animates on load. No page-load choreography, no hover-lift-and-shadow on cards.
- Focus states: visible 2px `moss` outline on every interactive element, no exceptions.
- Respect `prefers-reduced-motion` — when set, the tick-row indicator becomes a static pulse-free bar instead of a filling animation.

## 4. Writing/copy tone

- Labels name what the user controls or sees, not system internals: "Ask a question," not "Submit query." "Investigating…" not "Processing request."
- Errors state what happened and what to do, in plain terms: "Couldn't reach the weather data — try again in a moment," not "Error 504."
- Confidence and evidence are always shown together — never state a conclusion without the score and the supporting bullets directly beneath it.

## 5. Self-check before building

- Does anything here look like it could be swapped onto an unrelated SaaS product with zero changes? If a card, motif, or copy line reads that generically, it should be re-grounded in the row/field/agronomy vocabulary above.
- Is color doing real work (risk state) everywhere it appears, or is any of it decorative? Cut the decorative uses.
- Is the "row of ticks" the only recurring flourish, or has a second decorative pattern crept in? Keep it to one.
