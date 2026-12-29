import {
  CabinetProfile,
  ElectricalStandard,
  FormulaTrace,
  PhaseId,
  PhaseLoadSummary,
  PowerCircuitAssignment,
  PowerDistroProfile,
  ValidationIssue,
} from '../types.js';

const PHASES: PhaseId[] = ['L1', 'L2', 'L3'];

export function evaluatePowerDistribution(
  circuits: PowerCircuitAssignment[],
  distro: PowerDistroProfile,
  standard: ElectricalStandard,
  getCabProfileForSurface: (surfaceId: string) => CabinetProfile
): {
  phases: PhaseLoadSummary[];
  totalTypicalW: number;
  totalMaxW: number;
  phaseImbalancePct: number;
  issues: ValidationIssue[];
  traces: FormulaTrace[];
} {
  const issues: ValidationIssue[] = [];
  const traces: FormulaTrace[] = [];

  const phaseAccum: Record<
    PhaseId,
    { circuitCount: number; typicalW: number; maxW: number; typicalAmps: number; maxAmps: number }
  > = {
    L1: { circuitCount: 0, typicalW: 0, maxW: 0, typicalAmps: 0, maxAmps: 0 },
    L2: { circuitCount: 0, typicalW: 0, maxW: 0, typicalAmps: 0, maxAmps: 0 },
    L3: { circuitCount: 0, typicalW: 0, maxW: 0, typicalAmps: 0, maxAmps: 0 },
  };

  for (const circuit of circuits) {
    const cab = getCabProfileForSurface(circuit.surfaceId);
    if (cab.powerMaxW === undefined || cab.powerTypicalW === undefined) {
      issues.push({
        id: `power-unknown-${circuit.id}`, severity: 'WARN', category: 'POWER', targetId: circuit.id,
        title: `Circuit ${circuit.label}: cabinet power data not supplied`,
        detail: `${cab.model} has no manufacturer power values in the supplied specification. This circuit is excluded from load totals.`,
      });
      continue;
    }
    const pf = cab.powerFactor || standard.defaultPowerFactor;
    const typW = circuit.cabinetCount * cab.powerTypicalW;
    const maxW = circuit.cabinetCount * cab.powerMaxW;

    const typVA = typW / pf;
    const maxVA = maxW / pf;

    const typAmps = typVA / standard.lineToNeutralV;
    const maxAmps = maxVA / standard.lineToNeutralV;
    const continuousLimitAmps = circuit.breakerAmps * standard.continuousBreakerDerating;

    const circuitTrace: FormulaTrace = {
      id: `circuit-${circuit.id}`,
      label: `Circuit ${circuit.label} (${circuit.phase})`,
      formula: 'I = (N_cab * P_max) / (PF * V_L-N)',
      inputs: {
        N_cab: circuit.cabinetCount,
        P_max_W: cab.powerMaxW,
        PF: pf,
        V_LN: standard.lineToNeutralV,
        Breaker_A: circuit.breakerAmps,
        Derating: standard.continuousBreakerDerating,
      },
      result: Number(maxAmps.toFixed(2)),
      unit: 'A',
      assumptions: [
        `Line-to-Neutral Voltage = ${standard.lineToNeutralV}V (${standard.label})`,
        `Power Factor = ${pf}`,
        `Continuous load derating = ${(standard.continuousBreakerDerating * 100).toFixed(0)}% (${continuousLimitAmps.toFixed(1)}A continuous limit)`,
      ],
      datasheetRef: cab.datasheetUrl,
    };
    traces.push(circuitTrace);

    if (maxAmps > circuit.breakerAmps) {
      issues.push({
        id: `breaker-trip-${circuit.id}`,
        severity: 'FAIL',
        category: 'POWER',
        targetId: circuit.id,
        title: `Circuit ${circuit.label} (${circuit.phase}) exceeds ${circuit.breakerAmps}A breaker`,
        detail: `Peak draw ${maxAmps.toFixed(1)}A > ${circuit.breakerAmps}A breaker rating.`,
        trace: circuitTrace,
      });
    } else if (typAmps > continuousLimitAmps || maxAmps > continuousLimitAmps) {
      issues.push({
        id: `breaker-derate-${circuit.id}`,
        severity: 'WARN',
        category: 'POWER',
        targetId: circuit.id,
        title: `Circuit ${circuit.label} (${circuit.phase}) exceeds ${(standard.continuousBreakerDerating * 100).toFixed(0)}% continuous rating`,
        detail: `Peak ${maxAmps.toFixed(1)}A (Typical ${typAmps.toFixed(1)}A) vs ${continuousLimitAmps.toFixed(1)}A derated limit.`,
        trace: circuitTrace,
      });
    }

    const acc = phaseAccum[circuit.phase];
    acc.circuitCount += 1;
    acc.typicalW += typW;
    acc.maxW += maxW;
    acc.typicalAmps += typAmps;
    acc.maxAmps += maxAmps;
  }

  const deratedPhaseLimit = distro.breakerAmpsPerPhase * standard.continuousBreakerDerating;

  const phases: PhaseLoadSummary[] = PHASES.map((phase) => {
    const acc = phaseAccum[phase];
    const utilizationPct =
      distro.breakerAmpsPerPhase > 0 ? (acc.maxAmps / distro.breakerAmpsPerPhase) * 100 : 0;

    if (acc.maxAmps > distro.breakerAmpsPerPhase) {
      issues.push({
        id: `phase-overload-${phase}`,
        severity: 'FAIL',
        category: 'POWER',
        targetId: phase,
        title: `Phase ${phase} exceeds ${distro.breakerAmpsPerPhase}A distro main`,
        detail: `Total ${phase} peak draw ${acc.maxAmps.toFixed(1)}A > ${distro.breakerAmpsPerPhase}A.`,
      });
    } else if (acc.maxAmps > deratedPhaseLimit) {
      issues.push({
        id: `phase-derate-${phase}`,
        severity: 'WARN',
        category: 'POWER',
        targetId: phase,
        title: `Phase ${phase} above ${(standard.continuousBreakerDerating * 100).toFixed(0)}% continuous distro limit`,
        detail: `Total ${phase} peak draw ${acc.maxAmps.toFixed(1)}A > ${deratedPhaseLimit.toFixed(1)}A derated limit.`,
      });
    }

    return {
      phase,
      circuitCount: acc.circuitCount,
      typicalWatts: Math.round(acc.typicalW),
      maxWatts: Math.round(acc.maxW),
      typicalAmps: Number(acc.typicalAmps.toFixed(2)),
      maxAmps: Number(acc.maxAmps.toFixed(2)),
      deratedLimitAmps: Number(deratedPhaseLimit.toFixed(2)),
      utilizationPct: Number(utilizationPct.toFixed(1)),
    };
  });

  const ampsArr = phases.map((p) => p.maxAmps);
  const avgAmps = (ampsArr[0] + ampsArr[1] + ampsArr[2]) / 3;
  const phaseImbalancePct =
    avgAmps > 0 ? ((Math.max(...ampsArr) - Math.min(...ampsArr)) / avgAmps) * 100 : 0;

  if (avgAmps > 0 && phaseImbalancePct > 15) {
    issues.push({
      id: 'phase-imbalance',
      severity: 'WARN',
      category: 'POWER',
      targetId: distro.id,
      title: `3-Phase imbalance is ${phaseImbalancePct.toFixed(1)}% (> 15%)`,
      detail: `L1=${ampsArr[0].toFixed(1)}A, L2=${ampsArr[1].toFixed(1)}A, L3=${ampsArr[2].toFixed(1)}A. Rebalance circuits to reduce neutral current.`,
    });
  }

  const totalTypicalW = phases.reduce((s, p) => s + p.typicalWatts, 0);
  const totalMaxW = phases.reduce((s, p) => s + p.maxWatts, 0);

  return {
    phases,
    totalTypicalW,
    totalMaxW,
    phaseImbalancePct: Number(phaseImbalancePct.toFixed(1)),
    issues,
    traces,
  };
}
