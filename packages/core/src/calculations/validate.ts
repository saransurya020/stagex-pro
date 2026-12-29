import { getCabinetProfile, getProcessorProfile } from '../hardware/registry.js';
import {
  ProjectConfig,
  ProjectEngineeringSummary,
  SurfaceSummary,
  ValidationIssue,
} from '../types.js';
import { evaluatePortChains } from './pixels.js';
import { evaluatePowerDistribution } from './power.js';
import { evaluateSurfaceGeometryAndRigging } from './rigging.js';

export function validateProject(project: ProjectConfig): ProjectEngineeringSummary {
  const issues: ValidationIssue[] = [];
  const surfaces: SurfaceSummary[] = [];

  const surfaceCabMap = new Map<string, ReturnType<typeof getCabinetProfile>>();

  for (const surface of project.surfaces) {
    const cab = getCabinetProfile(surface.cabinetProfileId);
    surfaceCabMap.set(surface.id, cab);

    if (project.mode === 'verified' && !cab.isVerified) {
      issues.push({
        id: `unverified-cab-${surface.id}`,
        severity: 'FAIL',
        category: 'MODE',
        targetId: surface.id,
        title: `${surface.name} uses unverified conceptual cabinet`,
        detail: `Verified Engineering Mode requires a documented manufacturer profile instead of "${cab.model}".`,
      });
    }

    const res = evaluateSurfaceGeometryAndRigging(surface, cab);
    surfaces.push(res.summary);
    issues.push(...res.issues);
  }

  for (const proc of project.processors) {
    const procProfile = getProcessorProfile(proc.profileId);
    if (project.mode === 'verified' && !procProfile.isVerified) {
      issues.push({
        id: `unverified-proc-${proc.id}`,
        severity: 'FAIL',
        category: 'MODE',
        targetId: proc.id,
        title: `${proc.name} uses unverified conceptual processor`,
        detail: `Verified Engineering Mode requires a documented processor profile instead of "${procProfile.model}".`,
      });
    }
  }

  const getCabForSurface = (surfaceId: string) => {
    const cached = surfaceCabMap.get(surfaceId);
    if (cached) return cached;
    const surf = project.surfaces.find((s) => s.id === surfaceId);
    if (!surf) throw new Error(`Unknown surfaceId: ${surfaceId}`);
    return getCabinetProfile(surf.cabinetProfileId);
  };

  const portResult = evaluatePortChains(
    project.portChains,
    project.processors,
    getProcessorProfile,
    getCabForSurface
  );
  issues.push(...portResult.issues);

  const powerResult = evaluatePowerDistribution(
    project.powerCircuits,
    project.distro,
    project.electricalStandard,
    getCabForSurface
  );
  issues.push(...powerResult.issues);

  // Check if all cabinets on surfaces are covered by power & data
  const totalCabinets = surfaces.reduce((s, x) => s + x.cabinetCount, 0);
  const poweredCabinets = project.powerCircuits.reduce((s, c) => s + c.cabinetCount, 0);
  if (totalCabinets > 0 && poweredCabinets < totalCabinets) {
    issues.push({
      id: 'unpowered-cabinets',
      severity: 'WARN',
      category: 'POWER',
      targetId: project.id,
      title: `${totalCabinets - poweredCabinets} cabinet(s) not assigned to a power circuit`,
      detail: `Assigned ${poweredCabinets} of ${totalCabinets} cabinets to 3-phase distro circuits.`,
    });
  }

  const dataMappedCabinets = project.portChains.reduce((s, c) => s + c.cabinets.length, 0);
  if (totalCabinets > 0 && dataMappedCabinets < totalCabinets) {
    issues.push({
      id: 'unmapped-data-cabinets',
      severity: 'WARN',
      category: 'SIGNAL',
      targetId: project.id,
      title: `${totalCabinets - dataMappedCabinets} cabinet(s) not routed to a processor port`,
      detail: `Routed ${dataMappedCabinets} of ${totalCabinets} cabinets.`,
    });
  }

  if (project.mode === 'conceptual') {
    issues.push({
      id: 'conceptual-mode-notice',
      severity: 'WARN',
      category: 'MODE',
      targetId: project.id,
      title: 'Conceptual Estimate Mode Active',
      detail: 'Calculations use conceptual assumptions and are NOT valid for rigging or electrical sign-off.',
    });
  }

  const spareCabinets = Math.ceil((totalCabinets * project.spareCabinetPercent) / 100);
  const totalPixels = surfaces.reduce((s, x) => s + x.totalPixels, 0);
  const totalWeightKg = Number(surfaces.reduce((s, x) => s + x.totalWeightKg, 0).toFixed(2));

  const failCount = issues.filter((i) => i.severity === 'FAIL').length;
  const warnCount = issues.filter((i) => i.severity === 'WARN').length;
  const passCount = failCount === 0 ? Math.max(1, surfaces.length + portResult.summaries.length) : 0;

  return {
    mode: project.mode,
    isExportableForEngineering: project.mode === 'verified' && failCount === 0,
    totalCabinets,
    spareCabinets,
    totalPixels,
    totalWeightKg,
    totalPowerTypicalW: powerResult.totalTypicalW,
    totalPowerMaxW: powerResult.totalMaxW,
    phaseImbalancePct: powerResult.phaseImbalancePct,
    surfaces,
    ports: portResult.summaries,
    phases: powerResult.phases,
    issues,
    counts: {
      pass: passCount,
      warn: warnCount,
      fail: failCount,
    },
    traces: [
      ...surfaces.flatMap((s) => s.traces),
      ...portResult.summaries.map((p) => p.trace),
      ...powerResult.traces,
    ],
  };
}
