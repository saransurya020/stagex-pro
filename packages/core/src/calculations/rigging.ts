import {
  CabinetProfile,
  FormulaTrace,
  LedSurface,
  SurfaceSummary,
  ValidationIssue,
} from '../types.js';

export function evaluateSurfaceGeometryAndRigging(
  surface: LedSurface,
  cab: CabinetProfile
): { summary: SurfaceSummary; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const traces: FormulaTrace[] = [];

  const cabinetCount = surface.columns * surface.rows;
  const resolutionW = surface.columns * cab.pixelsW;
  const resolutionH = surface.rows * cab.pixelsH;
  const totalPixels = resolutionW * resolutionH;
  const physicalWidthMm = surface.columns * cab.widthMm;
  const physicalHeightMm = surface.rows * cab.heightMm;

  const interCabinetAngleDeg =
    surface.columns > 1 ? surface.curveTotalDeg / (surface.columns - 1) : 0;

  const curveKnown = cab.minCurveDeg !== undefined && cab.maxCurveDeg !== undefined;
  const curveTrace: FormulaTrace = {
    id: `curve-${surface.id}`,
    label: `${surface.name} Inter-Cabinet Angle`,
    formula: 'theta_cab = theta_total / max(1, N_cols - 1)',
    inputs: {
      theta_total_deg: surface.curveTotalDeg,
      N_cols: surface.columns,
      min_lock_deg: cab.minCurveDeg ?? 'not supplied',
      max_lock_deg: cab.maxCurveDeg ?? 'not supplied',
    },
    result: Number(interCabinetAngleDeg.toFixed(2)),
    unit: 'deg',
    assumptions: [curveKnown ? `Cabinet mechanical lock range: ${cab.minCurveDeg}° to +${cab.maxCurveDeg}°` : 'Cabinet lock range was not supplied; curvature limit is unverified.'],
    datasheetRef: cab.datasheetUrl,
  };
  traces.push(curveTrace);

  // A flat surface does not exercise the cabinet's curve lock, so missing
  // lock-angle data is only actionable when the design actually has curvature.
  if (!curveKnown && Math.abs(surface.curveTotalDeg) > 0.001) issues.push({
    id: `curve-unknown-${surface.id}`, severity: 'WARN', category: 'GEOMETRY', targetId: surface.id,
    title: `${surface.name}: cabinet curve limit not supplied`,
    detail: `The selected panel specification has no lock-angle data, so the current curve cannot be mechanically verified.`,
  });

  if (
    curveKnown && (interCabinetAngleDeg < cab.minCurveDeg! || interCabinetAngleDeg > cab.maxCurveDeg!)
  ) {
    issues.push({
      id: `curve-limit-${surface.id}`,
      severity: 'FAIL',
      category: 'GEOMETRY',
      targetId: surface.id,
      title: `${surface.name}: Curve angle ${interCabinetAngleDeg.toFixed(2)}° outside cabinet lock range`,
      detail: `${cab.model} supports ${cab.minCurveDeg}° to +${cab.maxCurveDeg}° per joint.`,
      trace: curveTrace,
    });
  }

  const cabWeightTotal = cabinetCount * (cab.weightKg ?? 0);
  const bumperWeight = surface.mounting === 'flown' ? surface.columns * surface.bumperWeightPerColKg : 0;
  const cableWeight = cabinetCount * surface.cableAllowancePerCabKg;
  const totalWeightKg = cabWeightTotal + bumperWeight + cableWeight;

  const effectivePoints = Math.max(1, surface.riggingPoints);
  const pointLoadKg = surface.mounting === 'flown' ? totalWeightKg / effectivePoints : 0;
  const hoistSafeLimitKg = surface.hoistWllKg / Math.max(1, surface.designFactor);

  const weightTrace: FormulaTrace = {
    id: `weight-${surface.id}`,
    label: `${surface.name} Static Total Weight`,
    formula: 'W_total = (N_cab * W_cab) + (N_cols * W_bumper) + (N_cab * W_cable)',
    inputs: {
      N_cab: cabinetCount,
      W_cab_kg: cab.weightKg ?? 'not supplied',
      N_cols: surface.columns,
      W_bumper_kg: surface.bumperWeightPerColKg,
      W_cable_kg: surface.cableAllowancePerCabKg,
    },
    result: Number(totalWeightKg.toFixed(2)),
    unit: 'kg',
    assumptions: [
      `Cable allowance = ${surface.cableAllowancePerCabKg} kg/cabinet`,
      'Static vertical load only; dynamic wind & truss bending require PE/ME sign-off.',
    ],
    datasheetRef: cab.datasheetUrl,
  };
  traces.push(weightTrace);
  if (cab.weightKg === undefined) issues.push({
    id: `weight-unknown-${surface.id}`, severity: 'WARN', category: 'RIGGING', targetId: surface.id,
    title: `${surface.name}: cabinet weight not supplied`,
    detail: `Weight and point-load totals exclude cabinet mass until the cabinet datasheet value is entered.`,
  });

  if (surface.mounting === 'flown') {
    if (cab.maxHangingRows !== undefined && surface.rows > cab.maxHangingRows) {
      issues.push({
        id: `hang-rows-${surface.id}`,
        severity: 'FAIL',
        category: 'RIGGING',
        targetId: surface.id,
        title: `${surface.name}: ${surface.rows} rows exceeds max hanging height (${cab.maxHangingRows})`,
        detail: `${cab.model} maximum vertical hang rating is ${cab.maxHangingRows} cabinets.`,
      });
    }

    if (pointLoadKg > surface.hoistWllKg) {
      issues.push({
        id: `hoist-wll-${surface.id}`,
        severity: 'FAIL',
        category: 'RIGGING',
        targetId: surface.id,
        title: `${surface.name}: Point load ${pointLoadKg.toFixed(1)} kg exceeds hoist WLL (${surface.hoistWllKg} kg)`,
        detail: `Add rigging pickup points or upgrade hoist capacity.`,
        trace: weightTrace,
      });
    } else if (pointLoadKg > hoistSafeLimitKg) {
      issues.push({
        id: `hoist-df-${surface.id}`,
        severity: 'WARN',
        category: 'RIGGING',
        targetId: surface.id,
        title: `${surface.name}: Point load ${pointLoadKg.toFixed(1)} kg exceeds ${surface.designFactor}:1 design limit (${hoistSafeLimitKg.toFixed(1)} kg)`,
        detail: `Static point load is below raw WLL (${surface.hoistWllKg} kg) but exceeds target ${surface.designFactor}:1 design factor.`,
        trace: weightTrace,
      });
    }
  }

  return {
    summary: {
      surfaceId: surface.id,
      name: surface.name,
      cabinetCount,
      resolutionW,
      resolutionH,
      totalPixels,
      physicalWidthMm,
      physicalHeightMm,
      interCabinetAngleDeg: Number(interCabinetAngleDeg.toFixed(2)),
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      pointLoadKg: Number(pointLoadKg.toFixed(2)),
      hoistSafeLimitKg: Number(hoistSafeLimitKg.toFixed(2)),
      powerTypicalW: Math.round(cabinetCount * (cab.powerTypicalW ?? 0)),
      powerMaxW: Math.round(cabinetCount * (cab.powerMaxW ?? 0)),
      traces,
    },
    issues,
  };
}
