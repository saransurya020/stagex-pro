import { describe, expect, it } from 'vitest';
import {
  autoBalanceSurfacePower,
  autoRouteSurfacePorts,
  CabinetProfile,
  computePortCapacityPx,
  DEFAULT_DISTRO_PROFILES,
  ELECTRICAL_STANDARDS,
  generateBlueprintDxf,
  generateRentalBomCsv,
  generateResolumeScreenSetupXml,
  getProcessorProfile,
  ProjectConfig,
  registerCustomCabinet,
  validateProject,
} from '../src/index.js';

// Test-only fixture based on the P2.84 500 × 500 mm values supplied for this
// project. It is registered locally for the kernel tests and is not added to
// the shipped cabinet catalog.
const TEST_CABINET: CabinetProfile = {
  id: 'test-user-p2-84-500x500',
  manufacturer: 'User supplied test fixture',
  model: 'P2.84 500×500 mm',
  isVerified: true,
  widthMm: 500,
  heightMm: 500,
  pixelPitchMm: 2.84,
  pixelsW: 176,
  pixelsH: 176,
  weightKg: 9.4,
  powerTypicalW: 150,
  powerMaxW: 190,
  minCurveDeg: -5,
  maxCurveDeg: 5,
};
const TEST_CONCEPT_CABINET: CabinetProfile = {
  ...TEST_CABINET,
  id: 'test-concept-p2-84-500x500',
  isVerified: false,
};

function makeBaseVerifiedProject(): ProjectConfig {
  registerCustomCabinet(TEST_CABINET);
  registerCustomCabinet(TEST_CONCEPT_CABINET);
  const project: ProjectConfig = {
    id: 'proj-test-1',
    name: 'Mainstage Keynote 2026',
    mode: 'verified',
    unitSystem: 'metric',
    electricalStandard: ELECTRICAL_STANDARDS.EU_230_400_50HZ,
    spareCabinetPercent: 10,
    distro: DEFAULT_DISTRO_PROFILES[0], // 63A 3-phase, 16A circuits
    surfaces: [
      {
        id: 'main-wall',
        name: 'Main Center LED',
        cabinetProfileId: TEST_CABINET.id,
        columns: 16,
        rows: 8,
        originXMm: 0,
        originYMm: 0,
        elevationMm: 1000,
        curveTotalDeg: 0,
        mounting: 'flown',
        riggingPoints: 4,
        hoistWllKg: 1000,
        designFactor: 5, // safe limit 200kg/pt -> 4 pts = 800kg -> wait: 128 cabs * 9.4 = 1203kg! Let's use 8 pts for passing
        bumperWeightPerColKg: 5,
        cableAllowancePerCabKg: 0.5,
      },
    ],
    processors: [
      {
        id: 'proc-1',
        name: 'NovaStar MX40 Pro #1',
        profileId: 'novastar-mx40-pro',
        bitDepth: 8,
        frameRate: 60,
        redundancy: 'port_backup',
      },
    ],
    portChains: [],
    powerCircuits: [],
  };

  project.surfaces[0].riggingPoints = 8; // 8 points * 200kg safe = 1600kg > ~1347kg
  project.portChains = autoRouteSurfacePorts(project, 'main-wall', 'proc-1', 30);
  project.powerCircuits = autoBalanceSurfacePower(project, 'main-wall');
  return project;
}

describe('@riggrid/core Engineering Kernel', () => {
  it('computes bit-depth and frame-rate port capacity derating accurately', () => {
    const mx40 = getProcessorProfile('novastar-mx40-pro');
    const c8_60 = computePortCapacityPx(mx40, 8, 60);
    const c10_60 = computePortCapacityPx(mx40, 10, 60);
    const c8_120 = computePortCapacityPx(mx40, 8, 120);

    expect(c8_60.capacityPx).toBe(659722);
    expect(c10_60.capacityPx).toBe(329861);
    expect(c8_120.capacityPx).toBe(329861);
  });

  it('validates a properly balanced verified project with zero failures', () => {
    const project = makeBaseVerifiedProject();
    const summary = validateProject(project);

    expect(summary.counts.fail).toBe(0);
    expect(summary.isExportableForEngineering).toBe(true);
    expect(summary.totalCabinets).toBe(128);
    expect(summary.spareCabinets).toBe(13); // ceil(128 * 0.10)
    expect(summary.surfaces[0].resolutionW).toBe(16 * 176);
    expect(summary.surfaces[0].resolutionH).toBe(8 * 176);
    expect(summary.phaseImbalancePct).toBeLessThan(5);
  });

  it('detects port pixel overload when switching to 10-bit without re-routing', () => {
    const project = makeBaseVerifiedProject();
    // Auto-routed at 8-bit (~21 cabs/port = 650,496 px). Switching to 10-bit halves capacity to 329,861 px.
    project.processors[0].bitDepth = 10;
    const summary = validateProject(project);

    const portFails = summary.issues.filter(
      (i) => i.severity === 'FAIL' && i.category === 'SIGNAL'
    );
    expect(portFails.length).toBeGreaterThan(0);
    expect(summary.isExportableForEngineering).toBe(false);
  });

  it('detects 3-phase imbalance and breaker trip under NA 120V standard', () => {
    const project = makeBaseVerifiedProject();
    project.electricalStandard = ELECTRICAL_STANDARDS.NA_120_208_60HZ;
    // Put all 128 cabinets on a single 20A L1 circuit -> huge overload & imbalance
    project.powerCircuits = [
      {
        id: 'c-overload',
        label: 'Overloaded L1',
        phase: 'L1',
        surfaceId: 'main-wall',
        cabinetCount: 128,
        breakerAmps: 20,
      },
    ];

    const summary = validateProject(project);
    expect(summary.issues.some((i) => i.id === 'breaker-trip-c-overload')).toBe(true);
    expect(summary.issues.some((i) => i.id === 'phase-imbalance')).toBe(true);
    expect(summary.counts.fail).toBeGreaterThan(0);
  });

  it('rejects curve angle exceeding cabinet mechanical lock limits', () => {
    const project = makeBaseVerifiedProject();
    // 16 cols -> 15 joints. ROE BP2 V2 max curve is +5 deg/joint => max 75 deg. Set 120 deg -> 8 deg/joint -> FAIL
    project.surfaces[0].curveTotalDeg = 120;
    const summary = validateProject(project);

    const geomFail = summary.issues.find((i) => i.id === 'curve-limit-main-wall');
    expect(geomFail).toBeDefined();
    expect(geomFail?.severity).toBe('FAIL');
  });

  it('blocks Verified Engineering export if conceptual hardware is used in verified mode', () => {
    const project = makeBaseVerifiedProject();
    project.surfaces[0].cabinetProfileId = TEST_CONCEPT_CABINET.id;
    const summary = validateProject(project);

    expect(summary.isExportableForEngineering).toBe(false);
    expect(summary.issues.some((i) => i.category === 'MODE' && i.severity === 'FAIL')).toBe(true);
  });

  it('generates valid Resolume XML, Rental BOM CSV, and 1:1 DXF exports', () => {
    const project = makeBaseVerifiedProject();

    const xml = generateResolumeScreenSetupXml(project);
    expect(xml).toContain('<Screen name="Main Center LED"');
    expect(xml).toContain('width="2816" height="1408"');

    const csv = generateRentalBomCsv(project);
    expect(csv).toContain('LED_CABINET,User supplied test fixture');
    expect(csv).toContain(',128,13,141,pcs,');

    const dxf = generateBlueprintDxf(project);
    expect(dxf).toContain('STAGEX_SCREENS');
    expect(dxf).toContain('$INSUNITS');
    expect(dxf).toContain('8000.00'); // 16 * 500mm
  });
});
