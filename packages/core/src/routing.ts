import { computePortCapacityPx } from './calculations/pixels.js';
import { getCabinetProfile, getProcessorProfile } from './hardware/registry.js';
import { PortChain, PowerCircuitAssignment, ProjectConfig } from './types.js';

/**
 * Deterministically auto-routes Ethernet port chains (snake column-by-column)
 * without exceeding each processor port's pixel capacity.
 */
export function autoRouteSurfacePorts(
  project: ProjectConfig,
  surfaceId: string,
  processorId: string,
  cableRunMeters = 35
): PortChain[] {
  const surface = project.surfaces.find((s) => s.id === surfaceId);
  const proc = project.processors.find((p) => p.id === processorId);
  if (!surface || !proc) return [];

  const cab = getCabinetProfile(surface.cabinetProfileId);
  const procProfile = getProcessorProfile(proc.profileId);
  const { capacityPx } = computePortCapacityPx(procProfile, proc.bitDepth, proc.frameRate);
  const cabPx = cab.pixelsW * cab.pixelsH;
  const maxCabsPerPort = Math.max(1, Math.floor(capacityPx / cabPx));

  const chains: PortChain[] = [];
  let currentCabs: Array<{ col: number; row: number }> = [];
  let portIdx = 1;

  for (let c = 0; c < surface.columns; c++) {
    // Snake up/down per column
    const rowOrder =
      c % 2 === 0
        ? Array.from({ length: surface.rows }, (_, i) => i)
        : Array.from({ length: surface.rows }, (_, i) => surface.rows - 1 - i);

    for (const r of rowOrder) {
      if (currentCabs.length >= maxCabsPerPort) {
        chains.push({
          id: `${surface.id}-p${portIdx}`,
          processorId: proc.id,
          portIndex: portIdx,
          surfaceId: surface.id,
          cabinets: currentCabs,
          cableRunMeters,
        });
        portIdx += 1;
        currentCabs = [];
      }
      currentCabs.push({ col: c, row: r });
    }
  }

  if (currentCabs.length > 0) {
    chains.push({
      id: `${surface.id}-p${portIdx}`,
      processorId: proc.id,
      portIndex: portIdx,
      surfaceId: surface.id,
      cabinets: currentCabs,
      cableRunMeters,
    });
  }

  return chains;
}

/**
 * Deterministically balances a surface's cabinets across L1 / L2 / L3 power circuits,
 * splitting into multiple circuits per phase when needed to respect breaker derating.
 */
export function autoBalanceSurfacePower(
  project: ProjectConfig,
  surfaceId: string
): PowerCircuitAssignment[] {
  const surface = project.surfaces.find((s) => s.id === surfaceId);
  if (!surface) return [];
  const cab = getCabinetProfile(surface.cabinetProfileId);
  const pf = cab.powerFactor || project.electricalStandard.defaultPowerFactor;
  const maxAmpsPerCab = (cab.powerMaxW ?? 0) / (pf * project.electricalStandard.lineToNeutralV);
  const safeBreakerAmps =
    project.distro.circuitBreakerAmps * project.electricalStandard.continuousBreakerDerating;
  const maxCabsPerCircuit = Math.max(1, Math.floor(safeBreakerAmps / maxAmpsPerCab));

  const total = surface.columns * surface.rows;
  const phases: Array<'L1' | 'L2' | 'L3'> = ['L1', 'L2', 'L3'];
  const base = Math.floor(total / 3);
  const rem = total % 3;

  const circuits: PowerCircuitAssignment[] = [];
  phases.forEach((phase, i) => {
    let remaining = base + (i < rem ? 1 : 0);
    let subIdx = 1;
    while (remaining > 0) {
      const count = Math.min(remaining, maxCabsPerCircuit);
      circuits.push({
        id: `${surface.id}-pwr-${phase}-${subIdx}`,
        label: `${surface.name} ${phase}-${subIdx}`,
        phase,
        surfaceId: surface.id,
        cabinetCount: count,
        breakerAmps: project.distro.circuitBreakerAmps,
      });
      remaining -= count;
      subIdx += 1;
    }
  });

  return circuits;
}
