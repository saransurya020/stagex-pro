# 00 — Global Market Analysis, Product Concepts & Recommended Strategy

> **Status:** Planning Phase (Pre-Implementation)  
> **Working Product Codename:** **RigGrid Studio** (a deterministic AV & LED Production Engineering Platform)  
> **Scope:** Market intelligence, 3 independent product concepts, strategic selection, USP, and target personas.

---

## 1. Global Market & Competitor Analysis

The global live entertainment, touring, corporate AV, broadcast/XR, and permanent installation market relies on a fragmented toolchain split across four disconnected silos. No single platform connects **spatial design**, **deterministic electrical/signal/structural engineering**, **playback/processor configuration**, and **rental warehouse operations** with auditable math.

### 1.1 Competitive Landscape Matrix

| Category | Representative Tools | Core Strengths | Structural Weaknesses & Workflow Friction |
| :--- | :--- | :--- | :--- |
| **Entertainment CAD & Drafting** | **Vectorworks Spotlight**, AutoCAD | Industry-standard 2D/3D drafting, venue modeling, symbol libraries, MVR export. | Weak/manual electrical phase balancing; no native LED processor port/bit-depth/redundancy validation; steep learning curve (\$3k+ license); disconnects from live rental inventory. |
| **3D Pre-Visualization** | **Depence (Syncronorm)**, **WYSIWYG**, Capture | Photorealistic real-time lighting, lasers, NDI video feeds, stage mood simulation. | Heavy Windows GPU requirement; expensive; treats engineering math (power phases, breaker trips, data-port pixel budgets, rigging WLL) as secondary or absent. |
| **Media Servers & Playback** | **Resolume Arena**, **Disguise (d3)**, **Pixera**, **Dataton Watchout** | Real-time video compositing, projection mapping, multi-output slicing, show control. | Upstream CAD-to-server handoff via MVR/GDTF suffers from UV mapping loss, hierarchy mismatches, and non-bidirectional edits. Servers do not calculate venue power or truss loads. |
| **LED Hardware Processing** | **NovaStar (NovaLCT / SmartLCT)**, **Brompton Technology (Tessera)** | Exact cabinet mapping, color science (HDR, 3D LUTs), shutter sync, port routing. | Hardware-vendor locked; used late in the pipeline; zero awareness of 3-phase venue power, rigging weight, or rental BOMs. |
| **Audio / PA Prediction** | **L-Acoustics Soundvision**, **d&b ArrayCalc**, **Meyer MAPP 3D**, **EASE Focus** | Accurate 3D SPL prediction and array mechanical safety reports (WLL, center of gravity). | Siloed per speaker brand; mechanical/power outputs do not automatically aggregate with LED wall and lighting loads on shared stage trusses or generators. |
| **Rental & Production ERP** | **Rentman**, **Flex Rental Solutions**, **Current RMS** | Warehouse stock, crew scheduling, quotes, barcoding, invoicing. | Blind to 3D geometry, pixel maps, signal redundancy, and electrical phase math. Requires manual CSV/API translation from CAD, causing double-entry errors. |
| **All-in-One Web Studios** | **LEDMapper Pro** (`ledmapper.pro`) | Fast browser access, combines 2D LED mapping, 3D stage pitch links, DMX/PA beta studios, DXF/BOM export. | Trying to be CAD + Pre-Vis + DMX + PA + BOM in one web app risks **engineering shallowness**: pros distrust unverified formulas, opaque 3D abstractions, and mixed conceptual/verified specs on high-liability shows. |

### 1.2 Where Current Tools Create Critical Friction

1. **The "Spreadsheet Tax" Between Design and Site:** Lead LED/video engineers still export counts from Vectorworks into custom Excel sheets to calculate 3-phase amperage, breaker sizing, NovaStar/Brompton Ethernet port pixel budgets, fiber runs, and backup loops. One manual edit in CAD invalidates the spreadsheet.
2. **Conceptual vs. Verified Confusion:** Pitching a client requires fast conceptual approximations; signing off a rig requires exact manufacturer cabinet weights, power draw (peak vs. average), and processor bandwidth at 8-bit/10-bit/12-bit @ 60Hz/120Hz. Existing tools blur these two modes.
3. **Combined Load Blindness:** Audio (Soundvision/ArrayCalc), LED, and Lighting each calculate their own weights and power, but on a festival roof or ballroom truss, **power distros and mothergrids are shared**.
4. **Media Server & Processor Handoff:** Exporting Resolume XMLs, processor port topologies, and 1:1 CAD blueprints from a single source of truth is still largely manual or brittle.

---

## 2. Three Independent Product Concepts

To avoid building a feature-rich clone of existing tools, we evaluated three distinct product directions.

### Concept A — *StageTwin*: Browser-First 3D Show Pre-Vis & Client Pitch Studio
* **Target Users:** Creative Directors, Show Designers, Experiential Agencies, Boutique AV Producers.
* **Core Problem:** High-end pre-vis (Depence, Unreal, WYSIWYG) requires \$3k–\$10k licenses and heavy local GPUs, slowing down client pitches and creative approvals.
* **Unique Workflow:** Drag-and-drop 3D stage builder in the browser with WebGPU/WebGL2 lighting, video playback, camera flythroughs, and instant shareable mobile/WhatsApp 3D pitch links.
* **Competitive Advantage:** Zero-install, rapid sales-pitch velocity, modern UX.
* **Technical Difficulty:** **High.** Real-time volumetric beams, PBR reflections, and multi-stream video textures in a browser hit GPU/memory ceilings quickly.
* **Market Risks:** Competes directly with Depence, Capture, and LEDMapper Pro on visual eye-candy. Low switching moat; senior technical directors dismiss it as a "sales toy" rather than an engineering tool.
* **Monetization Potential:** Medium (\$49–\$149/seat/month). High churn between event seasons.

### Concept B — *RigGrid*: Deterministic AV Engineering, Signal & Power Verification Platform (with 2D/3D Spatial Twin)
* **Target Users:** Lead LED/Video Systems Engineers, Technical Directors (TDs), Master Electricians, Production Managers, AV Rental Engineering Teams.
* **Core Problem:** The **Engineering-to-Execution Gap**. Teams lose hours and risk catastrophic show-site failures (tripped 3-phase breakers, exceeded processor port pixel limits, missing data redundancy, overloaded rigging points, wrong rental BOMs) because CAD, processor software, spreadsheets, and rental ERPs are disconnected.
* **Unique Workflow:** **Constraint-Driven Engineering Workspace.** Users lay out LED walls, processors, power distros, and rigging structures in a precision 2D/3D canvas backed by a **transparent, deterministic calculation kernel**. Every warning, unit, formula, and manufacturer constraint is inspectable. Conceptual estimates are strictly isolated from Verified Engineering. One click exports 1:1 DXF plots, verifiable Power/Phase schedules, Processor Port maps, Resolume XML / pixel maps, and Rentman/Flex-ready BOMs.
* **Competitive Advantage:** **Engineering Trust & Liability Reduction.** Solves the exact math and wiring problems that Vectorworks, Depence, and Rentman leave to fragile spreadsheets.
* **Technical Difficulty:** **Medium-High.** Requires a rock-solid, UI-independent calculation engine, strict unit/precision handling, CAD-grade 2D/3D WebGL viewport, and curated manufacturer hardware profiles.
* **Market Risks:** Slower initial "wow" factor than flashy 3D laser renders; zero tolerance for calculation bugs (one wrong electrical/weight formula damages brand trust).
* **Monetization Potential:** **High (B2B Sticky).** \$99–\$249/seat/mo for Freelance Engineers/TDs; \$499–\$1,500/mo for Production & Rental Houses (shared verified gear libraries, team sign-off, ERP BOM sync).

### Concept C — *AVFlow*: Inventory-First Rental Operations & Quote Validation OS
* **Target Users:** AV Rental House Operations Managers, Warehouse Leads, Account Executives.
* **Core Problem:** Sales teams quote incomplete or incompatible AV systems (e.g., forgetting fiber converters, spare tiles, or power distros) because rental ERPs don't understand signal/power rules.
* **Unique Workflow:** Build a quote from warehouse inventory while a background rule engine auto-suggests required processors, cabling, spares, and distros.
* **Competitive Advantage:** Direct tie to warehouse stock and margins.
* **Technical Difficulty:** **Medium.** Rule engine + ERP/CRM CRUD + accounting integrations.
* **Market Risks:** Rentman, Flex, and Current RMS are deeply entrenched systems of record. Replacing an ERP has a brutal 12–24 month sales cycle.
* **Monetization Potential:** High per-account, but very slow enterprise acquisition.

---

## 3. Recommended Product Strategy (And Challenging Weak Decisions)

### Selected Strategy: **Concept B (*RigGrid*) — Engineering-First Wedge, Expanding to Full Show Infrastructure**

**Why Concept B wins:**
1. **Defensible Category Creation:** We are not building "another LED mapper" or "a cheaper Depence." We are building **the System of Engineering Truth** that sits *between* creative design and physical show execution.
2. **High-Value Wedge First:** Phase 1 focuses 100% on **LED Wall, Video Signal Processing, 3-Phase Power Distribution, Structural Weight Summary, and Technical Dossier/BOM Export**. Once this workflow is trusted on real shows, we expand into DMX/Lighting power & universe routing and PA/Audio load aggregation.
3. **Why we reject building "Everything in Phase 1" (Challenging Weak Decisions):**
   * *Challenge 1 — "Should we add AI-automated DMX light shows and PA acoustic simulation in v1?"* **No.** Half-baked DMX or uncalibrated PA simulation destroys credibility with senior engineers. Better to nail LED + Signal + Power + Rigging Loads at 100% engineering accuracy first.
   * *Challenge 2 — "Should we build a full ERP inventory system?"* **No.** Integrate cleanly with Rentman, Flex, and Current RMS via standardized BOM CSV/JSON exports and webhooks instead of fighting entrenched ERPs.
   * *Challenge 3 — "Should we hide formulas so the UI looks simpler?"* **No.** Professionals trust tools that show their math. Every number (amperage per phase, pixel load per port, total hanging weight) must be click-to-inspect with formula, inputs, and safety margin.

---

## 4. Unique Selling Proposition (USP)

> **"Design once, verify every watt, pixel, and kilogram—and export show-ready CAD, processor maps, and rental BOMs without spreadsheets."**

**Three Pillars of Differentiation:**
1. **Auditable Engineering Kernel:** Every electrical, data-port, thermal, and weight calculation is deterministic, unit-tested, and inspectable—never a black box.
2. **Conceptual vs. Verified Mode:** Clearly separates *Rapid Pitch Estimates* (generic cabinet pitch/size) from *Verified Engineering* (locked to documented manufacturer datasheets with explicit validation gates).
3. **Single Source of Deliverables:** From one project graph, generate 1:1 `.DXF` plots, `.PDF` Engineering Dossiers, Resolume-compatible XML/pixel maps, and Rental-ready BOMs.

---

## 5. Target User Personas

| Persona | Role & Context | Primary Pain Points | What Success Looks Like in RigGrid |
| :--- | :--- | :--- | :--- |
| **1. Elena — Lead LED / Video Systems Engineer** | Freelance or touring video tech (festivals, corporate keynotes, broadcast/XR). | Spends nights in Excel verifying NovaStar/Brompton port capacities, bit-depth limits, and backup loops after CAD changes. | Drops cabinets onto a curved/flat canvas, assigns processors, sees instant port saturation & redundancy status, exports pixel map + Resolume XML in 5 minutes. |
| **2. Marcus — Technical Director (TD) / Master Electrician** | Production company TD responsible for venue power, rigging sign-off, and safety compliance. | Chasing separate weight/power numbers from video, audio, and lighting; fear of unbalanced 3-phase distros or exceeded hoist WLL. | Inspects a unified Power & Load Schedule with explicit formulas, safety factors, and phase balance warnings before truck load-in. |
| **3. Priya — AV Rental Project Manager / Estimator** | Mid-to-large AV rental house (50–500+ cabinets in stock). | Sales quotes miss spare tiles, bumpers, fiber, or distros; CAD changes don't reach warehouse prep lists. | Imports/builds the client's screen layout, gets an accurate BOM with configurable spare % and cabling, exports directly to Rentman/Flex. |
| **4. David — Live Event Producer / Client Stakeholder** | Agency producer or end-client approving stage look and budget. | Cannot read 2D CAD blueprints; needs visual clarity on screen scale, sightlines, and deliverables. | Opens a secure, read-only 3D Stage & Spec link on desktop or tablet to approve dimensions and visual proportions without installing software. |
