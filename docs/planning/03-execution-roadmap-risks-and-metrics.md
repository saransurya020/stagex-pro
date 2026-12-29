# 03 — Phased Development Roadmap, Risk Register & Success Criteria

> **Execution Discipline:** Build **one high-value workflow** (LED Wall + Signal + Power + Rigging Loads + Exports) to 100% professional reliability before expanding to DMX Lighting or PA/Audio aggregation. No fake buttons, no unverified formulas, no claims of readiness without automated test evidence.

---

## 1. Phased Development Roadmap

### Phase 0: Foundation & Engineering Kernel (Weeks 1–4)
* **Scope:** Project scaffolding, CI/CD, pure TypeScript **Engineering Kernel** (`@riggrid/core`), unit/precision system, and curated initial **Verified Hardware Registry** (15–20 real-world documented LED cabinets & processors from manufacturer datasheets).
* **Dependencies:** Verified manufacturer datasheets (NovaStar/Brompton port specs, major rental cabinet specs).
* **Deliverables:**
  * Pure TS calculation modules: Pixel/Port budgeter, 3-Phase Power & Phase Balancer, Static Rigging Weight & Curve Angle validator.
  * JSON Schema + validator for Verified Hardware Profiles.
  * 100% automated unit test suite (including boundary, derating, and regional 50Hz/60Hz cases).
* **Risks:** Ambiguous manufacturer datasheets (e.g., peak vs. average power not clearly stated). *Mitigation:* Store both `power_typical_w` and `power_max_w` as required fields with source URL.
* **Test Requirements:** >95% branch coverage on `@riggrid/core`; property-based tests for phase balancing and pixel totals.
* **Acceptance Criteria:** Every formula passes independent hand-calculated verification spreadsheets within `0.01%` tolerance.

### Phase 1: The Core LED Engineering Workbench — MVP (Weeks 5–12)
* **Scope:** Tri-Pane Workbench UI, 2D Precision Blueprint Canvas, Interactive Processor Port Routing, Live Validation Ledger, and Core Exports (`.PNG` Pixel Map, `.XML` Resolume Arena, `.CSV` Rental BOM, `.PDF` Engineering Dossier).
* **Dependencies:** Phase 0 Engineering Kernel.
* **Deliverables:**
  * Conceptual vs. Verified Mode toggle with explicit banners.
  * Flat & Curved LED wall builder with snap-to-cabinet and facet-angle validation.
  * Drag/auto-route Ethernet port chains with live bit-depth/Hz saturation bars.
  * 3-Phase Power assignment (`L1/L2/L3`) + Validation Ledger with click-to-inspect `ƒx` math popovers.
  * Working, verified exports: PNG Pixel Map, Resolume XML, Rental BOM CSV, Technical PDF.
* **Risks:** Canvas performance degradation on large festival walls (>2,000 cabinets). *Mitigation:* R-tree spatial indexing + viewport culling + offscreen layer caching.
* **Test Requirements:**
  * Playwright E2E tests covering full project creation -> overload trigger -> fix -> export validation.
  * Export parsers in CI verifying generated Resolume XML and CSV schemas are valid.
* **Acceptance Criteria:** A lead LED engineer can build a 1,000-cabinet curved wall, route 2 processors with backup, balance 3-phase power, and export a valid Resolume XML + PDF Dossier in under 10 minutes with zero console errors.

### Phase 2: 3D Spatial Twin, 1:1 DXF CAD Export & Client Review (Weeks 13–18)
* **Scope:** Three.js 3D Spatial Twin (synchronized with 2D state), 1:1 layered `.DXF` CAD export, and secure read-only **Client 3D Review Links** with pinned spatial comments.
* **Dependencies:** Phase 1 stable project schema.
* **Deliverables:**
  * Instanced 3D viewport (stage deck, truss reference, curved/flown LED walls, test-pattern/key-visual texture preview).
  * Layered `.DXF` exporter tested against AutoCAD / Vectorworks / LibreCAD.
  * Tokenized Client 3D Review view (mobile-responsive, read-only).
* **Risks:** 2D/3D coordinate system drift or DXF unit scaling bugs (`mm` vs `inches`). *Mitigation:* Single canonical millimeter coordinate system in `@riggrid/core`; automated DXF bounding-box verification tests.
* **Test Requirements:** Visual regression tests for 3D camera presets; automated DXF entity/layer/scale verification.
* **Acceptance Criteria:** Exported `.DXF` opens in Vectorworks/AutoCAD at exact 1:1 scale; Client 3D link loads in <3s on mobile Safari/Chrome.

### Phase 3: Offline Resilience, Team Collaboration & Rental ERP Bridges (Weeks 19–24)
* **Scope:** IndexedDB offline mode with conflict-diff recovery, organization workspaces & RBAC, custom verified gear library per rental house, and direct API/webhook connectors for **Rentman** and **Flex Rental Solutions**.
* **Dependencies:** Phase 2 cloud persistence & auth.
* **Deliverables:**
  * Offline-first local command log + reconnect diff resolver.
  * Team roles (`Admin`, `Lead Engineer`, `Estimator`, `Viewer`) + immutable "Show-Ready" revision sign-offs.
  * Rentman / Flex BOM mapping & export presets.
* **Risks:** Offline/online merge conflicts on shared electrical/port assignments. *Mitigation:* Revision-locked engineering edits with explicit user-reviewed diff merge.
* **Test Requirements:** Simulated network-drop chaos tests during editing; RBAC authorization penetration tests.
* **Acceptance Criteria:** Full project edits work offline and sync with zero data loss; 100% tenant isolation verified.

### Phase 4: Multi-Discipline Expansion — DMX Power/Universes & PA Load Aggregation (Post-MVP, Weeks 25+)
* **Scope:** Only after Phase 1–3 achieve production adoption: add Lighting Fixture power/DMX universe budgeting and Audio PA array weight/power import (from Soundvision/ArrayCalc CSV/DXF) into the **shared Venue Power & Rigging Load Ledger**.
* **Acceptance Criteria:** Unified show power & truss load schedule across Video + Audio + Lighting.

---

## 2. Risk Register

| ID | Risk | Category | Likelihood | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **R1** | Incorrect electrical or port capacity formula causes show-site failure | Engineering / Liability | Low | **Critical** | Pure TS kernel with >95% unit test coverage; transparent `ƒx` math inspection; explicit separation of Conceptual vs. Verified modes; clear PE/ME sign-off disclaimers. |
| **R2** | Stale or inaccurate manufacturer cabinet/processor specs | Data Integrity | Medium | High | Never fabricate specs; require datasheet URL + revision date on every Verified Profile; allow engineers to inspect and override with audit trail. |
| **R3** | Scope creep into full 3D lighting/audio simulation too early | Product Strategy | High | High | Strict Phase 1–3 gate: nail LED + Signal + Power + Rigging Loads + Exports first. Reject unrelated studio features until core metrics are met. |
| **R4** | 2D/3D viewport lag on large touring rigs (3,000+ panels) | Performance | Medium | High | R-tree spatial indexing, Three.js `InstancedMesh`, and debounced non-blocking validation workers. |
| **R5** | Loss of work on flaky show-site Wi-Fi | Reliability | High | High | IndexedDB command persistence from Phase 1/3 with crash recovery and explicit diff sync. |
| **R6** | Export incompatibility (Resolume XML / DXF fails to open) | Interoperability | Medium | High | Automated schema & round-trip parser tests in CI; manual verification against real Resolume Arena & Vectorworks/LibreCAD builds. |

---

## 3. Measurable Product Success Criteria

### 3.1 Technical & Quality Standards (Non-Negotiable Gates)
* **Calculation Accuracy:** `100%` match against verified reference spreadsheets (`≤ 0.01%` floating-point tolerance) across all unit tests in `@riggrid/core`.
* **Rendering Performance:**
  * 2D Blueprint pan/zoom at `≥ 60 FPS` with `2,500` LED cabinets and `200` data/power runs on mid-tier laptop hardware.
  * 3D Spatial Twin at `≥ 30 FPS` on desktop and `≥ 24 FPS` on mobile for `1,500` instanced cabinets.
* **Data Reliability & Recovery:** `0` data loss on simulated tab crash or network drop; `< 500ms` local state restore from IndexedDB.
* **Security:** `0` critical/high vulnerabilities in auth/RBAC/tenant isolation; all client share links enforce token expiration & read-only scope.
* **Accessibility:** `100%` WCAG 2.1 AA contrast compliance; zero color-only status indicators; full keyboard navigation for inspector & validation ledger.
* **Browser Compatibility:** Full support on latest 2 major versions of **Chrome, Edge, Firefox, and Safari** (desktop) + iOS Safari / Android Chrome (read-only mobile viewer).
* **Export Correctness:** `100%` of CI-generated `.DXF`, `.XML`, `.CSV`, and `.PDF` files pass automated structural & schema validation.

### 3.2 Business & Adoption Metrics (Post-Launch)
* **Time-to-First-Verified-Dossier:** New engineer creates a validated LED wall + power/port plan and exports a dossier in `< 15 minutes`.
* **Repeat Show Usage:** `≥ 60%` of active beta engineers use RigGrid on `2+` real productions within 60 days.
* **Spreadsheet Replacement Rate:** `≥ 75%` of surveyed paid users report eliminating manual Excel pixel/power sheets.
