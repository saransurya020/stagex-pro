/**
 * Canonical types for @riggrid/core — UI-independent AV & LED Engineering Kernel.
 * All spatial dimensions use millimeters (mm); masses use kilograms (kg);
 * electrical quantities use Watts (W), Volts (V), Amperes (A), and Volt-Amperes (VA).
 */

export type EngineeringMode = 'conceptual' | 'verified';

export type UnitSystem = 'metric' | 'imperial';

export type ElectricalStandardId = 'NA_120_208_60HZ' | 'EU_230_400_50HZ' | 'CUSTOM';

export type PhaseId = 'L1' | 'L2' | 'L3';

export type ColorBitDepth = 8 | 10 | 12;

export type RefreshFrameRate = 24 | 30 | 50 | 60 | 120;

export type RedundancyMode = 'none' | 'port_backup' | 'dual_processor';

export type ValidationSeverity = 'PASS' | 'WARN' | 'FAIL';

export type ValidationCategory = 'SIGNAL' | 'POWER' | 'RIGGING' | 'GEOMETRY' | 'MODE';

export interface ElectricalStandard {
  id: ElectricalStandardId;
  label: string;
  lineToNeutralV: number;
  lineToLineV: number;
  frequencyHz: 50 | 60;
  continuousBreakerDerating: number; // e.g. 0.80 for NEC 80% rule
  defaultPowerFactor: number;        // e.g. 0.95 for PFC LED PSUs
}

export interface FormulaTrace {
  id: string;
  label: string;
  formula: string;
  inputs: Record<string, string | number>;
  result: number;
  unit: string;
  assumptions: string[];
  datasheetRef?: string;
}

export interface CabinetProfile {
  id: string;
  manufacturer: string;
  model: string;
  isVerified: boolean;
  datasheetUrl?: string;
  datasheetRevision?: string;
  widthMm: number;
  heightMm: number;
  depthMm?: number;
  pixelPitchMm: number;
  pixelsW: number;
  pixelsH: number;
  /** Optional until entered from the manufacturer's datasheet. */
  weightKg?: number;
  powerTypicalW?: number;
  powerMaxW?: number;
  powerFactor?: number;
  minCurveDeg?: number; // negative = concave
  maxCurveDeg?: number; // positive = convex
  maxHangingRows?: number;
}

export interface ProcessorProfile {
  id: string;
  manufacturer: string;
  model: string;
  isVerified: boolean;
  datasheetUrl?: string;
  datasheetRevision?: string;
  ethernetPortCount: number;
  maxPixelsPerPort8Bit60Hz: number;
  bitDepth10Factor: number; // e.g. 0.50 (halves port capacity at 10/12-bit)
  bitDepth12Factor: number;
  frameRate120Factor: number; // e.g. 0.50 (halves port capacity at 120Hz)
  maxTotalPixels: number;
  maxCanvasWidthPx: number;
  maxCanvasHeightPx: number;
  powerMaxW: number;
  weightKg: number;
}

export interface PowerDistroProfile {
  id: string;
  label: string;
  breakerAmpsPerPhase: number; // e.g., 32A or 63A or 100A
  circuitsPerPhase: number;
  circuitBreakerAmps: number;  // e.g., 16A or 20A
}

export interface CurvatureSection {
  id: string;
  label: string;
  columns: number;
  curveDeg: number;
  locked?: boolean;
}

export interface LedSurface {
  id: string;
  name: string;
  cabinetProfileId: string;
  columns: number;
  rows: number;
  originXMm: number;
  originYMm: number;
  elevationMm: number;
  /** Total curve arc angle in degrees (0 = flat, negative = concave, positive = convex) */
  curveTotalDeg: number;
  /** Optional multi-section curvature divisions (e.g. A, B, C) */
  sections?: CurvatureSection[];
  /** Optional per-surface checkerboard base color hex */
  baseColorHex?: string;
  mounting: 'flown' | 'ground_stacked';
  riggingPoints: number;
  hoistWllKg: number;
  designFactor: number; // e.g. 5 or 8 or 10
  bumperWeightPerColKg: number;
  cableAllowancePerCabKg: number;
  /** 2D planning canvas presentation scale; does not affect physical calculations. */
  visualScale?: number;
}

export interface PortChain {
  id: string;
  processorId: string;
  portIndex: number; // 1-based
  surfaceId: string;
  /** Ordered list of cabinet coordinates { col, row } (0-based) on that surface */
  cabinets: Array<{ col: number; row: number }>;
  cableRunMeters: number;
}

export interface ProcessorInstance {
  id: string;
  name: string;
  profileId: string;
  bitDepth: ColorBitDepth;
  frameRate: RefreshFrameRate;
  redundancy: RedundancyMode;
}

export interface PowerCircuitAssignment {
  id: string;
  label: string;
  phase: PhaseId;
  surfaceId: string;
  cabinetCount: number;
  breakerAmps: number;
}

export interface ProjectConfig {
  id: string;
  name: string;
  mode: EngineeringMode;
  unitSystem: UnitSystem;
  electricalStandard: ElectricalStandard;
  spareCabinetPercent: number; // e.g. 5 or 10
  distro: PowerDistroProfile;
  surfaces: LedSurface[];
  processors: ProcessorInstance[];
  portChains: PortChain[];
  powerCircuits: PowerCircuitAssignment[];
}

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  category: ValidationCategory;
  targetId: string;
  title: string;
  detail: string;
  trace?: FormulaTrace;
}

export interface SurfaceSummary {
  surfaceId: string;
  name: string;
  cabinetCount: number;
  resolutionW: number;
  resolutionH: number;
  totalPixels: number;
  physicalWidthMm: number;
  physicalHeightMm: number;
  interCabinetAngleDeg: number;
  totalWeightKg: number;
  pointLoadKg: number;
  hoistSafeLimitKg: number;
  powerTypicalW: number;
  powerMaxW: number;
  traces: FormulaTrace[];
}

export interface PortSummary {
  chainId: string;
  processorId: string;
  portIndex: number;
  cabinetCount: number;
  pixelLoad: number;
  portCapacityPx: number;
  utilizationPct: number;
  requiresFiber: boolean;
  trace: FormulaTrace;
}

export interface PhaseLoadSummary {
  phase: PhaseId;
  circuitCount: number;
  typicalWatts: number;
  maxWatts: number;
  typicalAmps: number;
  maxAmps: number;
  deratedLimitAmps: number;
  utilizationPct: number;
}

export interface ProjectEngineeringSummary {
  mode: EngineeringMode;
  isExportableForEngineering: boolean;
  totalCabinets: number;
  spareCabinets: number;
  totalPixels: number;
  totalWeightKg: number;
  totalPowerTypicalW: number;
  totalPowerMaxW: number;
  phaseImbalancePct: number;
  surfaces: SurfaceSummary[];
  ports: PortSummary[];
  phases: PhaseLoadSummary[];
  issues: ValidationIssue[];
  counts: {
    pass: number;
    warn: number;
    fail: number;
  };
  traces: FormulaTrace[];
}
