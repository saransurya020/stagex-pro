import { getCabinetProfile, getProcessorProfile } from '../hardware/registry.js';
import { ProjectConfig } from '../types.js';

export interface BomLineItem {
  category: 'LED_CABINET' | 'PROCESSOR' | 'POWER_DISTRO' | 'DATA_CABLE' | 'RIGGING';
  manufacturer: string;
  model: string;
  quantity: number;
  spareQuantity: number;
  totalQuantity: number;
  unit: 'pcs' | 'run';
  notes: string;
}

export function generateRentalBom(project: ProjectConfig): BomLineItem[] {
  const items: BomLineItem[] = [];

  // Aggregate cabinets by profile
  const cabCounts = new Map<string, number>();
  let totalBumpers = 0;
  for (const s of project.surfaces) {
    cabCounts.set(s.cabinetProfileId, (cabCounts.get(s.cabinetProfileId) ?? 0) + s.columns * s.rows);
    if (s.mounting === 'flown') {
      totalBumpers += s.columns;
    }
  }

  for (const [profileId, qty] of cabCounts.entries()) {
    const cab = getCabinetProfile(profileId);
    const spares = Math.ceil((qty * project.spareCabinetPercent) / 100);
    items.push({
      category: 'LED_CABINET',
      manufacturer: cab.manufacturer,
      model: cab.model,
      quantity: qty,
      spareQuantity: spares,
      totalQuantity: qty + spares,
      unit: 'pcs',
      notes: cab.isVerified ? `Verified (${cab.datasheetRevision ?? 'datasheet'})` : 'CONCEPTUAL ESTIMATE',
    });
  }

  // Aggregate processors
  const procCounts = new Map<string, number>();
  for (const p of project.processors) {
    procCounts.set(p.profileId, (procCounts.get(p.profileId) ?? 0) + 1);
  }
  for (const [profileId, qty] of procCounts.entries()) {
    const proc = getProcessorProfile(profileId);
    items.push({
      category: 'PROCESSOR',
      manufacturer: proc.manufacturer,
      model: proc.model,
      quantity: qty,
      spareQuantity: 0,
      totalQuantity: qty,
      unit: 'pcs',
      notes: proc.isVerified ? 'Verified Processor' : 'CONCEPTUAL ESTIMATE',
    });
  }

  // Distro
  items.push({
    category: 'POWER_DISTRO',
    manufacturer: 'Standard',
    model: project.distro.label,
    quantity: 1,
    spareQuantity: 0,
    totalQuantity: 1,
    unit: 'pcs',
    notes: `${project.electricalStandard.label}`,
  });

  // Data runs
  const copperRuns = project.portChains.filter((c) => c.cableRunMeters <= 100).length;
  const fiberRuns = project.portChains.filter((c) => c.cableRunMeters > 100).length;
  if (copperRuns > 0) {
    items.push({
      category: 'DATA_CABLE',
      manufacturer: 'Standard',
      model: 'EtherCON Cat6A Data Run (<=100m)',
      quantity: copperRuns,
      spareQuantity: Math.max(1, Math.ceil(copperRuns * 0.1)),
      totalQuantity: copperRuns + Math.max(1, Math.ceil(copperRuns * 0.1)),
      unit: 'run',
      notes: 'Primary processor-to-wall trunks',
    });
  }
  if (fiberRuns > 0) {
    items.push({
      category: 'DATA_CABLE',
      manufacturer: 'Standard',
      model: 'OpticalCON / Tactical Fiber Trunk + Media Converters (>100m)',
      quantity: fiberRuns,
      spareQuantity: 1,
      totalQuantity: fiberRuns + 1,
      unit: 'run',
      notes: 'Required for runs >100m',
    });
  }

  if (totalBumpers > 0) {
    items.push({
      category: 'RIGGING',
      manufacturer: 'Standard',
      model: 'LED Hanging Bumper / Header Bar (1-col)',
      quantity: totalBumpers,
      spareQuantity: 0,
      totalQuantity: totalBumpers,
      unit: 'pcs',
      notes: 'Flown surfaces',
    });
  }

  return items;
}

function csvCell(val: string | number): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateRentalBomCsv(project: ProjectConfig): string {
  const rows = generateRentalBom(project);
  const header = ['Category', 'Manufacturer', 'Model', 'BaseQty', 'SpareQty', 'TotalQty', 'Unit', 'Notes'];
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        csvCell(r.category),
        csvCell(r.manufacturer),
        csvCell(r.model),
        r.quantity,
        r.spareQuantity,
        r.totalQuantity,
        r.unit,
        csvCell(r.notes),
      ].join(',')
    ),
  ];
  return lines.join('\n') + '\n';
}
