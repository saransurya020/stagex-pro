import {
  CabinetProfile,
  ElectricalStandard,
  ElectricalStandardId,
  PowerDistroProfile,
  ProcessorProfile,
} from '../types.js';

export const ELECTRICAL_STANDARDS: Record<ElectricalStandardId, ElectricalStandard> = {
  NA_120_208_60HZ: {
    id: 'NA_120_208_60HZ',
    label: 'North America 120/208V 3Φ 60Hz (NEC 80%)',
    lineToNeutralV: 120,
    lineToLineV: 208,
    frequencyHz: 60,
    continuousBreakerDerating: 0.8,
    defaultPowerFactor: 0.95,
  },
  EU_230_400_50HZ: {
    id: 'EU_230_400_50HZ',
    label: 'EU / International 230/400V 3Φ 50Hz',
    lineToNeutralV: 230,
    lineToLineV: 400,
    frequencyHz: 50,
    continuousBreakerDerating: 0.8,
    defaultPowerFactor: 0.95,
  },
  CUSTOM: {
    id: 'CUSTOM',
    label: 'Custom Regional Standard',
    lineToNeutralV: 230,
    lineToLineV: 400,
    frequencyHz: 50,
    continuousBreakerDerating: 0.8,
    defaultPowerFactor: 0.95,
  },
};

export const DEFAULT_DISTRO_PROFILES: PowerDistroProfile[] = [
  {
    id: 'distro-63a-3ph',
    label: '63A 3Φ Distro (12 × 16A Circuits)',
    breakerAmpsPerPhase: 63,
    circuitsPerPhase: 4,
    circuitBreakerAmps: 16,
  },
  {
    id: 'distro-100a-3ph',
    label: '100A 3Φ Camlock Distro (18 × 20A Circuits)',
    breakerAmpsPerPhase: 100,
    circuitsPerPhase: 6,
    circuitBreakerAmps: 20,
  },
  {
    id: 'distro-32a-3ph',
    label: '32A 3Φ Compact Distro (6 × 16A Circuits)',
    breakerAmpsPerPhase: 32,
    circuitsPerPhase: 2,
    circuitBreakerAmps: 16,
  },
];

/**
 * Hardware Cabinet Registry.
 * Conceptual profiles are generic approximations; Verified profiles carry explicit datasheet references.
 */
// Cabinet geometry and native pixel resolution are exactly the values supplied
// in the planner brief. Engineering fields stay empty until a manufacturer
// datasheet or administrator supplies them.
const suppliedCabinetSpecs: Array<[string, number, number, number, number]> = [
  ['1.875 | 500×500 mm', 1.875, 500, 500, 256],
  ['1.9 | 500×500 mm', 1.9, 500, 500, 256],
  ['2.0 | 480×480 mm', 2.0, 480, 480, 240],
  ['2.3 | 500×500 mm', 2.3, 500, 500, 216],
  ['2.3 | 500×1000 mm', 2.3, 500, 1000, 216],
  ['2.5 | 500×500 mm', 2.5, 500, 500, 200],
  ['2.5 | 600×600 mm', 2.5, 600, 600, 240],
  ['2.6 | 500×500 mm', 2.6, 500, 500, 192],
  ['2.6 | 500×1000 mm', 2.6, 500, 1000, 192],
  ['2.9 | 500×500 mm', 2.9, 500, 500, 168],
  ['2.9 | 500×1000 mm', 2.9, 500, 1000, 168],
  ['3.9 | 500×500 mm', 3.9, 500, 500, 128],
  ['3.9 | 500×1000 mm', 3.9, 500, 1000, 128],
  ['4.6 | 500×500 mm', 4.6, 500, 500, 108],
  ['4.6 | 500×1000 mm', 4.6, 500, 1000, 108],
  ['4.8 | 500×500 mm', 4.8, 500, 500, 104],
  ['4.8 | 500×1000 mm', 4.8, 500, 1000, 104],
  ['4.8 | 576×576 mm', 4.8, 576, 576, 120],
  ['5.0 | 960×960 mm', 5.0, 960, 960, 192],
  ['7.8 | 500×500 mm', 7.8, 500, 500, 64],
];

export const CABINET_PROFILES: CabinetProfile[] = suppliedCabinetSpecs.map(
  ([label, pixelPitchMm, widthMm, heightMm, pixels]) => ({
    id: `spec-${label.split(' | ')[0].replace('.', '-')}-${widthMm}x${heightMm}`,
    manufacturer: 'Specification supplied by user',
    model: `P${label}`,
    isVerified: false,
    widthMm,
    heightMm,
    pixelPitchMm,
    pixelsW: pixels,
    pixelsH: pixels * (heightMm / widthMm),
  })
);

export const PROCESSOR_PROFILES: ProcessorProfile[] = [
  {
    id: 'concept-4k-proc',
    manufacturer: 'Generic (Conceptual)',
    model: '4K 16-Port Controller Estimate',
    isVerified: false,
    ethernetPortCount: 16,
    maxPixelsPerPort8Bit60Hz: 650000,
    bitDepth10Factor: 0.5,
    bitDepth12Factor: 0.5,
    frameRate120Factor: 0.5,
    maxTotalPixels: 8800000,
    maxCanvasWidthPx: 8192,
    maxCanvasHeightPx: 8192,
    powerMaxW: 120,
    weightKg: 6.0,
  },
  {
    id: 'novastar-mx40-pro',
    manufacturer: 'NovaStar',
    model: 'MX40 Pro (COEX 20-Port 4K)',
    isVerified: true,
    datasheetUrl: 'https://www.novastar.tech/products/mx40-pro/',
    datasheetRevision: 'V1.2',
    ethernetPortCount: 20,
    maxPixelsPerPort8Bit60Hz: 659722,
    bitDepth10Factor: 0.5,
    bitDepth12Factor: 0.5,
    frameRate120Factor: 0.5,
    maxTotalPixels: 8847360, // 3840x2160 or 4096x2160
    maxCanvasWidthPx: 16384,
    maxCanvasHeightPx: 8192,
    powerMaxW: 115,
    weightKg: 7.2,
  },
  {
    id: 'novastar-mctrl4k',
    manufacturer: 'NovaStar',
    model: 'MCTRL4K (16-Port 4K)',
    isVerified: true,
    datasheetUrl: 'https://www.novastar.tech/products/mctrl4k/',
    datasheetRevision: 'V1.5',
    ethernetPortCount: 16,
    maxPixelsPerPort8Bit60Hz: 650000,
    bitDepth10Factor: 0.5,
    bitDepth12Factor: 0.5,
    frameRate120Factor: 0.5,
    maxTotalPixels: 8847360,
    maxCanvasWidthPx: 7680,
    maxCanvasHeightPx: 7680,
    powerMaxW: 45,
    weightKg: 4.7,
  },
  {
    id: 'brompton-sx40',
    manufacturer: 'Brompton Technology',
    model: 'Tessera SX40 (with XD10)',
    isVerified: true,
    datasheetUrl: 'https://www.bromptontech.com/product/tessera-sx40/',
    datasheetRevision: 'Tessera 3.4',
    ethernetPortCount: 40, // via 4x 10G fiber trunks -> 4x XD10 (10x 1G each)
    maxPixelsPerPort8Bit60Hz: 525000, // Standard 1G output @ 8-bit 60Hz
    bitDepth10Factor: 0.5,
    bitDepth12Factor: 0.5,
    frameRate120Factor: 0.5,
    maxTotalPixels: 8847360,
    maxCanvasWidthPx: 4096,
    maxCanvasHeightPx: 2160,
    powerMaxW: 180,
    weightKg: 7.5,
  },
];

const CUSTOM_CABINET_PROFILES: CabinetProfile[] = [];

export function registerCustomCabinet(profile: CabinetProfile): void {
  const idx = CUSTOM_CABINET_PROFILES.findIndex((c) => c.id === profile.id);
  if (idx >= 0) {
    CUSTOM_CABINET_PROFILES[idx] = profile;
  } else {
    CUSTOM_CABINET_PROFILES.push(profile);
  }
}

export function unregisterCustomCabinet(id: string): void {
  const idx = CUSTOM_CABINET_PROFILES.findIndex((cabinet) => cabinet.id === id);
  if (idx >= 0) CUSTOM_CABINET_PROFILES.splice(idx, 1);
}

export function getAllCabinetProfiles(): CabinetProfile[] {
  return [...CABINET_PROFILES, ...CUSTOM_CABINET_PROFILES];
}

export function getCabinetProfile(id: string): CabinetProfile {
  const found =
    CABINET_PROFILES.find((c) => c.id === id) ??
    CUSTOM_CABINET_PROFILES.find((c) => c.id === id);
  if (!found) {
    throw new Error(`Unknown CabinetProfile id: ${id}`);
  }
  return found;
}

export function getProcessorProfile(id: string): ProcessorProfile {
  const found = PROCESSOR_PROFILES.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Unknown ProcessorProfile id: ${id}`);
  }
  return found;
}
