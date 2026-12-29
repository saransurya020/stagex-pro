import {
  CabinetProfile,
  ColorBitDepth,
  FormulaTrace,
  PortChain,
  PortSummary,
  ProcessorInstance,
  ProcessorProfile,
  RefreshFrameRate,
  ValidationIssue,
} from '../types.js';

export function computePortCapacityPx(
  profile: ProcessorProfile,
  bitDepth: ColorBitDepth,
  frameRate: RefreshFrameRate
): { capacityPx: number; trace: FormulaTrace } {
  const bitFactor =
    bitDepth === 12
      ? profile.bitDepth12Factor
      : bitDepth === 10
        ? profile.bitDepth10Factor
        : 1.0;

  const fpsFactor = frameRate >= 120 ? profile.frameRate120Factor : 1.0;
  const capacityPx = Math.floor(profile.maxPixelsPerPort8Bit60Hz * bitFactor * fpsFactor);

  return {
    capacityPx,
    trace: {
      id: `port-cap-${profile.id}-${bitDepth}-${frameRate}`,
      label: 'Port Pixel Capacity',
      formula: 'P_cap = floor(P_8bit60Hz * k_bit * k_fps)',
      inputs: {
        P_8bit60Hz: profile.maxPixelsPerPort8Bit60Hz,
        bitDepth,
        k_bit: bitFactor,
        frameRateHz: frameRate,
        k_fps: fpsFactor,
      },
      result: capacityPx,
      unit: 'px',
      assumptions: [
        `Base 1GbE port capacity @ 8-bit 60Hz = ${profile.maxPixelsPerPort8Bit60Hz.toLocaleString()} px`,
        bitFactor < 1 ? `Bit-depth derating (${bitDepth}-bit): ×${bitFactor}` : 'No bit-depth derating (8-bit)',
        fpsFactor < 1 ? `High frame-rate derating (${frameRate}Hz): ×${fpsFactor}` : 'Standard frame-rate (<=60Hz)',
      ],
      datasheetRef: profile.datasheetUrl,
    },
  };
}

export function evaluatePortChains(
  chains: PortChain[],
  processors: ProcessorInstance[],
  getProcProfile: (id: string) => ProcessorProfile,
  getCabProfileForSurface: (surfaceId: string) => CabinetProfile
): { summaries: PortSummary[]; issues: ValidationIssue[] } {
  const summaries: PortSummary[] = [];
  const issues: ValidationIssue[] = [];

  for (const chain of chains) {
    const procInst = processors.find((p) => p.id === chain.processorId);
    if (!procInst) {
      issues.push({
        id: `missing-proc-${chain.id}`,
        severity: 'FAIL',
        category: 'SIGNAL',
        targetId: chain.id,
        title: `Orphaned port chain ${chain.id}`,
        detail: `Processor instance "${chain.processorId}" does not exist.`,
      });
      continue;
    }

    const procProfile = getProcProfile(procInst.profileId);
    const cabProfile = getCabProfileForSurface(chain.surfaceId);
    const { capacityPx, trace: capTrace } = computePortCapacityPx(
      procProfile,
      procInst.bitDepth,
      procInst.frameRate
    );

    const cabPx = cabProfile.pixelsW * cabProfile.pixelsH;
    const pixelLoad = chain.cabinets.length * cabPx;
    const utilizationPct = capacityPx > 0 ? (pixelLoad / capacityPx) * 100 : 100;
    const requiresFiber = chain.cableRunMeters > 100;

    const loadTrace: FormulaTrace = {
      id: `port-load-${chain.id}`,
      label: `Port ${chain.portIndex} Pixel Load`,
      formula: 'P_port = N_cab * (W_px * H_px)',
      inputs: {
        N_cab: chain.cabinets.length,
        W_px: cabProfile.pixelsW,
        H_px: cabProfile.pixelsH,
        P_cap: capacityPx,
      },
      result: pixelLoad,
      unit: 'px',
      assumptions: [...capTrace.assumptions],
      datasheetRef: procProfile.datasheetUrl,
    };

    summaries.push({
      chainId: chain.id,
      processorId: procInst.id,
      portIndex: chain.portIndex,
      cabinetCount: chain.cabinets.length,
      pixelLoad,
      portCapacityPx: capacityPx,
      utilizationPct: Number(utilizationPct.toFixed(2)),
      requiresFiber,
      trace: loadTrace,
    });

    if (chain.portIndex > procProfile.ethernetPortCount) {
      issues.push({
        id: `port-index-oob-${chain.id}`,
        severity: 'FAIL',
        category: 'SIGNAL',
        targetId: chain.id,
        title: `Port ${chain.portIndex} exceeds ${procProfile.model} port count`,
        detail: `${procProfile.model} has ${procProfile.ethernetPortCount} Ethernet ports.`,
        trace: loadTrace,
      });
    }

    if (pixelLoad > capacityPx) {
      issues.push({
        id: `port-overload-${chain.id}`,
        severity: 'FAIL',
        category: 'SIGNAL',
        targetId: chain.id,
        title: `Port ${chain.portIndex} pixel overload (${utilizationPct.toFixed(1)}%)`,
        detail: `${pixelLoad.toLocaleString()} px exceeds ${capacityPx.toLocaleString()} px limit at ${procInst.bitDepth}-bit ${procInst.frameRate}Hz.`,
        trace: loadTrace,
      });
    } else if (utilizationPct > 90) {
      issues.push({
        id: `port-headroom-${chain.id}`,
        severity: 'WARN',
        category: 'SIGNAL',
        targetId: chain.id,
        title: `Port ${chain.portIndex} near capacity (${utilizationPct.toFixed(1)}%)`,
        detail: `Less than 10% pixel headroom remaining on ${procInst.name} Port ${chain.portIndex}.`,
        trace: loadTrace,
      });
    }

    if (requiresFiber) {
      issues.push({
        id: `fiber-req-${chain.id}`,
        severity: 'WARN',
        category: 'SIGNAL',
        targetId: chain.id,
        title: `Fiber conversion required on Port ${chain.portIndex}`,
        detail: `Cable run (${chain.cableRunMeters}m) exceeds 100m Cat6/1000BASE-T limit. Use fiber converter.`,
      });
    }
  }

  return { summaries, issues };
}
