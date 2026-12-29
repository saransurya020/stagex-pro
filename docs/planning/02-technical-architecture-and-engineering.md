# 02 — Technical Architecture, Engineering Accuracy & Security Strategy

> **Architectural Principle:** **UI-Independent Engineering Kernel.** All electrical, signal, mechanical, and geometric calculations live in a pure, deterministic TypeScript/Rust-ready core package with zero DOM/browser dependencies. The exact same kernel runs in the browser (for instant 60fps feedback), in automated CI test suites, and on the backend (to verify exports and sign-off snapshots).

---

## 1. Technical Architecture & Trade-Offs

### 1.1 Technology Stack Evaluation & Selection

| Layer | Selected Technology | Alternatives Considered | Why Selected (Trade-Off Analysis) |
| :--- | :--- | :--- | :--- |
| **Engineering Core Kernel** | **Pure TypeScript** (strict mode, branded unit types, optional WASM/Rust hot-path later) | Python backend-only; C++/WASM from Day 1 | Running the kernel client-side gives zero-latency drag/drop validation; pure TS avoids WASM build friction in Phase 1 while keeping 100% unit-testability in Vitest/Node and server-side re-verification. |
| **2D Precision Blueprint** | **HTML5 Canvas 2D + Konva / custom spatial index (R-tree)** | SVG DOM; WebGL-only | SVG chokes past ~2,000 cabinet/wire nodes. Canvas 2D with an R-tree spatial index renders 5,000+ cabinets, snap guides, and Bezier data chains at 60fps with crisp HiDPI text. |
| **3D Spatial Twin** | **Three.js (WebGL2, WebGPU-ready)** via React Three Fiber (isolated viewport) | Babylon.js; Unreal Pixel Streaming | Three.js has the smallest bundle, best ecosystem for CAD-like camera controls, instanced cabinet rendering (1 draw call for 1,000+ tiles), and reliable mobile browser support without cloud-GPU streaming costs. |
| **Frontend Application** | **TypeScript + React + Vite + Zustand/Immer** | Next.js SSR; Angular | An engineering workbench is a stateful client application, not a content website. Vite + React + Zustand gives deterministic undo/redo command history and sub-frame state updates. |
| **Backend & API** | **Node.js (Fastify) or Go + TypeScript shared validation** | Django/Python; Serverless-only | Sharing the exact TypeScript engineering kernel on the server ensures client calculations and server-verified PDF/DXF exports never drift. |
| **Primary Database** | **PostgreSQL** (relational + `jsonb` for versioned project snapshots) | MongoDB; Firebase | Relational integrity is mandatory for multi-tenant RBAC, hardware spec revisions, audit logs, and immutable sign-off snapshots. |
| **Collaboration & Sync** | **CRDTs (Yjs over WebSockets)** for presence/comments + **Optimistic Lock Revisions** for engineering state | Live OT on every numeric field | Simultaneous blind editing of 3-phase power assignments causes dangerous race conditions. Using **branch/lock-aware revisions** for engineering edits + **live Yjs** for cursor presence and client 3D comments balances safety and teamwork. |
| **Offline Functionality** | **IndexedDB (via Dexie) + Service Worker** | Online-only SaaS | Show sites, festival fields, and convention basements frequently lack reliable Wi-Fi. Engineers must be able to open cached projects, inspect pixel/port maps, and make local edits that sync cleanly on reconnect. |
| **Import / Export** | **DXF (`dxf-writer`), PDF (Playwright/PDFKit vector), PNG Pixel Maps (OffscreenCanvas), Resolume XML, Rentman/Flex CSV/JSON** | Cloud-only proprietary formats | Professionals will not adopt a walled garden. Native `.DXF`, `.XML`, and `.CSV` exports make RigGrid immediately useful inside existing Vectorworks/Resolume/Rentman pipelines. |

### 1.2 System Boundary Diagram

```mermaid
flowchart TB
    subgraph Client ["Browser Workbench (Offline-Capable)"]
        UI["Tri-Pane Workbench UI (React)"]
        State["Command History & Project State (Zustand + Yjs)"]
        KernelC["Pure Engineering Kernel (TS)"]
        R2D["2D Blueprint Engine (Canvas + R-Tree)"]
        R3D["3D Spatial Twin (Three.js Instanced)"]
        IDB["IndexedDB Local Cache"]
        UI --> State
        State --> KernelC
        State --> R2D
        State --> R3D
        State <--> IDB
    end

    subgraph Server ["Cloud Platform (Verified & Auditable)"]
        API["API Gateway (Fastify + Auth/RBAC)"]
        KernelS["Shared Engineering Kernel (Re-Verification)"]
        Export["Deterministic Export Workers (DXF / PDF / XML)"]
        DB[("PostgreSQL + Audit Log")]
        S3[("Object Storage: Snapshots & Exports")]
        API --> KernelS
        KernelS --> Export
        API --> DB
        Export --> S3
    end

    State <-->|"HTTPS / WSS"| API
```

---

## 2. Engineering Accuracy Standards

**Zero Black-Box Rule:** Every calculated metric must expose its **Formula**, **Inputs**, **Units**, **Assumptions**, and **Validation Thresholds**.

### 2.1 Conceptual Estimate vs. Verified Engineering

| Attribute | Conceptual Estimate Mode | Verified Engineering Mode |
| :--- | :--- | :--- |
| **Hardware Data Source** | Generic parametric defaults (e.g., `500×500mm`, `~180W max`, `~8.5kg`). | Immutable, versioned **Manufacturer Spec Profile** linked to a published datasheet URL/revision. |
| **Visual & Export Watermark** | Amber `UNVERIFIED ESTIMATE — NOT FOR RIGGING OR ELECTRICAL SIGN-OFF` banner on UI & PDF. | Emerald `VERIFIED SPEC` badge with datasheet revision ID and validation timestamp. |
| **Export Gate** | Allows Concept PDF & 3D Pitch Link; **blocks** signed Engineering Dossier unless explicitly overridden with warning. | Full DXF, Power Schedule, Port Map, and Engineering Dossier unlocked when 0 blocking errors exist. |

### 2.2 Core Documented Formulas & Validation Rules (Phase 1)

1. **Pixel & Processor Port Capacity:**
   * **Cabinet Pixels:** $P_{\text{cab}} = W_{\text{px}} \times H_{\text{px}}$
   * **Port Pixel Load:** $P_{\text{port}} = \sum_{i \in \text{chain}} P_{\text{cab}, i}$
   * **Bit-Depth & Frame-Rate Derating:** Explicitly modeled per processor profile (e.g., a 1GbE port rated at `659,722 px @ 8-bit 60Hz` drops to `~329,861 px @ 10-bit/12-bit 60Hz` or `~329,861 px @ 8-bit 120Hz` per documented NovaStar/Brompton rules).
   * **Validation:**
     * `WARN` if $P_{\text{port}} > 0.90 \times P_{\text{max, mode}}$ (headroom warning).
     * `FAIL` (Blocking) if $P_{\text{port}} > P_{\text{max, mode}}$ or if chain width/height exceeds processor max canvas bounds.

2. **Electrical Power & 3-Phase Distribution:**
   * **Real & Apparent Power:** $S_{\text{VA}} = \frac{P_{\text{W}}}{\text{PF}}$ (default Power Factor $\text{PF} = 0.95$ for modern PFC LED PSUs unless manufacturer specifies otherwise; explicitly displayed as an assumption).
   * **Single-Phase Current:** $I_{\text{1}\phi} = \frac{S_{\text{VA}}}{V_{\text{L-N}}}$ (e.g., `120V` NA or `230V` EU).
   * **3-Phase Balanced Line Current (Wye):** $I_{\text{line}} = \frac{S_{\text{total}}}{\sqrt{3} \times V_{\text{L-L}}}$ (e.g., `208V` NA or `400V` EU).
   * **Phase Imbalance %:** $\Delta_{\text{phase}} = \frac{\max(I_{L1}, I_{L2}, I_{L3}) - \min(I_{L1}, I_{L2}, I_{L3})}{\text{avg}(I_{L1}, I_{L2}, I_{L3})} \times 100\%$
   * **Continuous Load Derating:** Breaker limit = $0.80 \times I_{\text{breaker}}$ (configurable per regional code, e.g., NEC 80% continuous rule).
   * **Validation:**
     * `WARN` if $\Delta_{\text{phase}} > 15\%$ or circuit load $> 80\%$ continuous (when using Peak vs. Typical).
     * `FAIL` (Blocking) if Peak current $> 100\%$ breaker rating or continuous typical $> 80\%$ derated limit.

3. **Mechanical & Rigging Weight Summary:**
   * **Surface Total Weight:** $W_{\text{total}} = (N_{\text{cab}} \times W_{\text{cab}}) + W_{\text{bumpers}} + W_{\text{cable\_allowance}}$ (explicit cable allowance, e.g., `0.5 kg/cabinet` configurable).
   * **Point Load Check:** $W_{\text{point}} = \frac{W_{\text{total}}}{N_{\text{points}} \times \text{distribution\_factor}} \le \frac{\text{WLL}_{\text{hoist}}}{\text{Design\_Factor}}$
   * **Disclaimer & Scope Boundary:** RigGrid calculates **static vertical point loads and equipment weights**; it explicitly states that **certified structural/PE sign-off** is required for dynamic wind loads, complex truss bending moments, and venue roof steel capacity.

4. **Curved Wall Geometry & Mechanical Lock Limits:**
   * **Chord-to-Facet Angle:** Validated against cabinet mechanical lock range (e.g., `-5° to +10°` in `2.5°` steps).
   * `FAIL` if requested curve radius requires an inter-cabinet angle outside the verified cabinet's mechanical lock specification.

---

## 3. Security & Reliability Strategy

* **Authentication & Tenant Isolation:** OIDC/OAuth2 + MFA for organization accounts; strict PostgreSQL Row-Level Security (RLS) isolating rental house gear libraries and client projects per workspace.
* **Client 3D Review Link Security:** Cryptographically random capability tokens (256-bit) with configurable expiration, optional PIN gate, read-only scope (no access to electrical/cost/BOM internals unless explicitly enabled), and instant revocation.
* **Data Integrity & Immutable Sign-Offs:** When an engineer marks a revision "Show-Ready," the server re-runs the engineering kernel, stores an immutable JSON snapshot + SHA-256 hash, and timestamps all exported PDFs/DXFs with the exact revision hash.
* **Offline & Failure Recovery:**
  * Every edit is written to IndexedDB immediately via atomic command logs.
  * On crash or browser reload, the workspace restores the exact unsaved command stack.
  * On reconnect, if a remote revision advanced while offline, the user is presented a **visual Engineering Diff** (never silent overwrite).
* **Supply-Chain & Export Safety:** Strict Content Security Policy (CSP), zero `eval()`, sanitized SVG/XML/DXF generators to prevent injection in downstream CAD/Resolume parsers.
