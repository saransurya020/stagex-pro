# 01 — Complete Product Workflow & Original UI/UX Strategy

> **Design Philosophy:** An **Industrial Engineering Workbench**, not a generic SaaS dashboard. Inspired by the precision of CAD/EDA tools (Vectorworks, Altium, Figma's canvas speed) and modern hardware control surfaces (Brompton Tessera, DaVinci Resolve)—dark-calibrated for low-light production environments, high-contrast for outdoor/FOH readability, and keyboard-first for speed.

---

## 1. End-to-End Product Workflow (User Journey)

The platform enforces a structured, non-linear yet traceable engineering lifecycle across **6 connected stages**:

```mermaid
flowchart LR
    S1["1. Project & Standards Setup"] --> S2["2. Spatial & Screen Layout (2D/3D)"]
    S2 --> S3["3. Signal & Processor Topology"]
    S3 --> S4["4. Power, Phase & Rigging Validation"]
    S4 --> S5["5. Client 3D Review & Sign-Off"]
    S5 --> S6["6. Show-Site & Rental Deliverables"]
    S4 -. "Constraint Warning" .-> S2
    S4 -. "Port / Phase Overload" .-> S3
```

### Stage 1: Project & Standards Setup
* **Action:** User creates a project, selects **Region Electrical Standard** (`NA 120/208V 3-Phase 60Hz`, `EU/Intl 230/400V 3-Phase 50Hz`, or `Custom`), **Unit System** (`Metric mm/kg` or `Imperial ft/lbs`), and **Engineering Mode**:
  * **Conceptual Estimate Mode:** Uses generic parametric cabinet templates (flagged visibly as *UNVERIFIED ESTIMATE* on all views and exports).
  * **Verified Engineering Mode:** Locks all components to documented manufacturer spec profiles (cabinet dimensions, weight, peak/avg watts, max receiving-card pixel capacity, IP rating).

### Stage 2: Spatial & Screen Layout (2D Engineering + 3D Twin)
* **Action:** User places stage reference geometry (venue floor, stage deck, truss spans) and builds LED surfaces:
  * Flat walls, multi-wing/totem arrays, concave/convex curved walls (with exact facet angle validation against cabinet lock limits), and flown/ground-stacked configurations.
  * **Instant Telemetry:** Live HUD displays total resolution (`W × H px`), physical dimensions, aspect ratio, total pixel count, and total surface weight.

### Stage 3: Signal & Processor Topology
* **Action:** User assigns LED Processors (e.g., documented 4K/2K controller profiles) and configures signal parameters:
  * Frame rate (`24/30/50/60/120 Hz`), color bit-depth (`8-bit`, `10-bit`, `12-bit`), and redundancy (`None`, `Port-Level Backup`, `Dual-Processor Failover`).
  * **Interactive Port Routing:** Auto-route or manually draw Ethernet data chains across cabinets. Each port displays live pixel load vs. documented port capacity (e.g., `582,400 / 659,722 px — 88.3%`), cable hop count, and fiber-converter requirements for runs >100m.

### Stage 4: Power, Phase & Rigging Validation
* **Action:** User assigns Power Distribution Units (PDUs / Distros) and Rigging Pickup Points:
  * Cabinets and processors are assigned to `L1 / L2 / L3` phases.
  * **Live Phase Balancer:** Visualizes amperage per phase, neutral load, inrush/peak vs. typical draw, and breaker headroom (enforcing configurable continuous-load derating, e.g., 80% NEC rule).
  * **Rigging Load Summary:** Aggregates cabinet weight + bumper/header bar weight + estimated cabling allowance against hoist/truss WLL and safety factor.
  * **Engineering Inspector:** Any violation (e.g., *Port 4 exceeds 10-bit pixel limit*, *L2 exceeds 80% breaker rating*, *Curve angle 7.5° exceeds cabinet max 5°*) appears in a persistent **Validation Ledger** with exact formula breakdown.

### Stage 5: Client 3D Review & Sign-Off
* **Action:** User switches to **Presentation Twin** and generates a time-limited, permission-scoped **Review Link** (with optional watermark/PIN).
* **Experience:** Clients inspect the 3D stage on desktop or mobile, toggle pre-loaded test patterns or uploaded key-visual mockups, view approved dimensions, and leave pinned spatial comments.

### Stage 6: Show-Site & Rental Deliverables
* **Action:** Once Validation Ledger has zero blocking errors (or user explicitly signs off overrides with audit reason), user exports:
  1. **1:1 CAD Plot (`.DXF`):** Layered (Screens, Dimensions, Data Wiring, Power Circuits, Rigging Points).
  2. **Technical Engineering Dossier (`.PDF`):** Cover sheet, pixel map, port/wiring diagrams, 3-phase power schedule, rigging load table, and assumption/formula appendix.
  3. **Playback & Pixel Maps:** PNG pixel map (with cabinet coordinates, port colors, test crosshairs) + Resolume Arena `.xml` screen/slice setup.
  4. **Rental BOM (`.CSV` / `.JSON`):** Grouped by Cabinets (+ configurable spare %), Processors, Fiber/Cat6, Power Distros/Socapex/True1, Rigging Bumpers—ready for Rentman/Flex/Current RMS import.

---

## 2. Original UI/UX Strategy & Design System

### 2.1 Workspace Architecture: The "Tri-Pane Engineering Workbench"
Unlike generic SaaS apps with top navbars, marketing cards, and floating modals, RigGrid uses a **full-viewport, zero-waste precision workbench**:

1. **Top Command & Mode Bar (40px height):**
   * Project title, Mode Pill (`CONCEPTUAL` amber vs. `VERIFIED` emerald), Global Undo/Redo, Live Validation Status Badge (`0 Errors | 2 Warnings`), and `Export Dossier` action.
2. **Left Tool & Library Rail (260px collapsible):**
   * Tabbed: `Hardware Library` (verified cabinets, processors, distros), `Project Tree` (surfaces, layers, groups), `Templates`.
3. **Center Infinite Canvas (Flex-fill):**
   * Instant toggle between **2D Engineering Blueprint**, **Signal/Power Schematic**, and **3D Spatial Twin**—all backed by the exact same underlying project state.
   * Floating bottom-center **Context Pill** for snap/grid/unit/layer toggles.
4. **Right Precision Inspector & Validation Drawer (320px collapsible):**
   * Contextual properties for selected object(s).
   * **Click-to-Inspect Math Popover:** Every calculated value has a subtle `ƒx` indicator; clicking it reveals the exact formula, inputs, and manufacturer datasheet reference.
   * Bottom-docked **Validation Ledger** (filterable by Signal, Power, Mechanical, Thermal).

### 2.2 Color System (Calibrated for Dark Production Rooms & FOH)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0B0E14` | Primary 2D/3D viewport background (reduces eye strain in dark control rooms) |
| `--bg-panel` | `#121721` | Sidebars, inspector, command bar |
| `--bg-elevated` | `#1A2130` | Cards, popovers, active toolbars |
| `--border-subtle` | `#263042` | 1px structural hairlines |
| `--text-primary` | `#F1F5F9` | Primary labels and headings (contrast > 13:1) |
| `--text-secondary` | `#94A3B8` | Units, secondary metadata |
| `--accent-engineering` | `#38BDF8` | Active selection, dimension lines, primary focus (Cyan-Blue) |
| `--status-verified` | `#10B981` | Verified specs, passing checks, balanced phase |
| `--status-warning` | `#F59E0B` | Conceptual mode, headroom >75%, soft warnings |
| `--status-critical` | `#EF4444` | Overloaded port, tripped breaker, WLL violation |
| `--phase-l1 / l2 / l3` | `#EF4444` / `#EAB308` / `#3B82F6` | Configurable per regional standard (e.g., Brown/Black/Grey EU or Black/Red/Blue NA) |

### 2.3 Typography & Spacing
* **UI Sans:** `Inter` (13px base, `1.4` line-height) for clean legibility at high information density.
* **Technical / Numeric Mono:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` for **all** coordinates, pixel counts, amperages, weights, and port IDs so numbers never jitter during live dragging.
* **Spacing Scale:** Strict `4px` base grid (`4, 8, 12, 16, 24, 32px`). Dense `8px`–`12px` padding inside inspector panels; generous viewport breathing room on canvas.

### 2.4 Interaction Patterns & Accessibility
* **Keyboard-First:** `V` Select, `W` Draw Wall, `R` Route Data, `P` Assign Power, `Space+Drag` Pan, `Cmd/Ctrl+K` Command Palette (jump to any screen, port, or validation error).
* **High-Contrast / FOH Outdoor Mode:** Optional high-luminance theme toggle for bright outdoor festival load-ins.
* **Accessibility (WCAG 2.1 AA):**
  * Never rely on color alone for L1/L2/L3 or Pass/Warn/Fail—always pair with explicit text badges (`[PASS]`, `[WARN]`, `[FAIL]`, `L1`, `L2`, `L3`) and distinct iconography.
  * Full keyboard navigation for Validation Ledger, Inspector inputs, and Command Palette; `aria-live="polite"` for calculation status updates.
* **Responsive Rules:**
  * **Desktop/Laptop (>=1280px):** Full Tri-Pane Workbench.
  * **Tablet (768px–1279px):** Collapsible sidebars, touch-friendly pan/zoom, optimized for show-site floor/rigging checks.
  * **Mobile (<768px):** Read-only **Client 3D Review & Show-Site Pocket Viewer** (inspect pixel maps, port tables, and power schedules on-site; editing disabled to prevent accidental fat-finger changes).
