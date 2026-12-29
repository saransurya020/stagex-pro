import React from 'react';
import {
  generateBlueprintDxf,
  generateRentalBomCsv,
  generateResolumeScreenSetupXml,
  getCabinetProfile,
} from '@riggrid/core';
import { Download, FileCode2, FileSpreadsheet, FileText, Image as ImageIcon, X } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

function triggerDownload(filename: string, content: string | Blob, mimeType?: string) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType ?? 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

export const ExportModal: React.FC = () => {
  const { project, summary, exportModalOpen, setExportModalOpen } = useProjectStore();
  if (!exportModalOpen) return null;

  const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const handleDownloadPixelMapPng = () => {
    const surf = project.surfaces[0];
    if (!surf) return;
    const cab = getCabinetProfile(surf.cabinetProfileId);
    const w = surf.columns * cab.pixelsW;
    const h = surf.rows * cab.pixelsH;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, w, h);

    for (let c = 0; c < surf.columns; c++) {
      for (let r = 0; r < surf.rows; r++) {
        const x = c * cab.pixelsW;
        const y = r * cab.pixelsH;
        ctx.fillStyle = (c + r) % 2 === 0 ? '#1e293b' : '#0f172a';
        ctx.fillRect(x, y, cab.pixelsW, cab.pixelsH);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, cab.pixelsW - 2, cab.pixelsH - 2);
        ctx.fillStyle = '#f1f5f9';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(`C${c + 1}:R${r + 1}`, x + 12, y + 32);
      }
    }

    canvas.toBlob((blob) => {
      if (blob) triggerDownload(`${slug}-pixelmap.png`, blob);
    }, 'image/png');
  };

  const quoteCsv = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const handleDownloadCalculationCsv = () => {
    const rows = [
      ['Project', project.name],
      ['Screen', 'Cabinet', 'Cabinet size (mm)', 'Cabinet resolution', 'Columns', 'Rows', 'Cabinets', 'Actual width (mm)', 'Actual height (mm)', 'Area (m²)', 'Resolution', 'Total pixels', 'Weight (kg)', 'Max power (W)'],
      ...project.surfaces.map((surface) => {
        const cabinet = getCabinetProfile(surface.cabinetProfileId);
        const calculated = summary.surfaces.find((item) => item.surfaceId === surface.id);
        return [surface.name, cabinet.model, `${cabinet.widthMm} × ${cabinet.heightMm}`, `${cabinet.pixelsW} × ${cabinet.pixelsH}`, surface.columns, surface.rows, surface.columns * surface.rows, calculated?.physicalWidthMm ?? 0, calculated?.physicalHeightMm ?? 0, ((calculated?.physicalWidthMm ?? 0) * (calculated?.physicalHeightMm ?? 0) / 1_000_000).toFixed(3), `${calculated?.resolutionW ?? 0} × ${calculated?.resolutionH ?? 0}`, calculated?.totalPixels ?? 0, cabinet.weightKg ?? 'Not supplied', cabinet.powerMaxW ?? 'Not supplied'];
      }),
    ];
    const csv = rows.map((row) => row.map(quoteCsv).join(',')).join('\r\n');
    triggerDownload(`${slug}-calculation-summary.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handlePrintReport = () => {
    const sections = project.surfaces.map((surface) => {
      const cabinet = getCabinetProfile(surface.cabinetProfileId);
      const calculated = summary.surfaces.find((item) => item.surfaceId === surface.id);
      return `<section><h2>${escapeHtml(surface.name)}</h2><table><tbody>
        <tr><th>Panel</th><td>${escapeHtml(cabinet.model)}</td></tr><tr><th>Cabinet size</th><td>${cabinet.widthMm} × ${cabinet.heightMm} mm</td></tr>
        <tr><th>Cabinet resolution</th><td>${cabinet.pixelsW} × ${cabinet.pixelsH} px</td></tr><tr><th>Panel layout</th><td>${surface.columns} × ${surface.rows} (${calculated?.cabinetCount ?? 0} panels)</td></tr>
        <tr><th>Actual screen size</th><td>${((calculated?.physicalWidthMm ?? 0) / 1000).toFixed(3)} m × ${((calculated?.physicalHeightMm ?? 0) / 1000).toFixed(3)} m</td></tr>
        <tr><th>Area</th><td>${(((calculated?.physicalWidthMm ?? 0) * (calculated?.physicalHeightMm ?? 0)) / 1_000_000).toFixed(3)} m²</td></tr>
        <tr><th>Resolution</th><td>${calculated?.resolutionW ?? 0} × ${calculated?.resolutionH ?? 0} px (${(calculated?.totalPixels ?? 0).toLocaleString()} total pixels)</td></tr>
        <tr><th>Weight / max power</th><td>${cabinet.weightKg ?? 'Not supplied'} kg / ${cabinet.powerMaxW ?? 'Not supplied'} W per cabinet</td></tr>
      </tbody></table></section>`;
    }).join('');
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) return;
    reportWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(project.name)} — LED Calculation Report</title><style>body{font:14px Arial,sans-serif;color:#111;padding:32px;max-width:900px;margin:auto}h1{margin:0 0 6px}h2{margin:24px 0 8px;color:#075985}p{color:#475569}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px;border:1px solid #cbd5e1}th{width:32%;background:#f1f5f9}@media print{body{padding:0}}</style></head><body><h1>${escapeHtml(project.name)}</h1><p>LED screen calculation report · ${new Date().toLocaleDateString()}</p>${sections}<script>window.onload=()=>window.print()</script></body></html>`);
    reportWindow.document.close();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <div
        style={{
          width: 520,
          backgroundColor: 'var(--bg-panel)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 8,
          padding: 18,
          display: 'grid',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Export Production Deliverables</span>
          <button
            type="button"
            onClick={() => setExportModalOpen(false)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>

        {!summary.isExportableForEngineering && (
          <div
            style={{
              padding: 10,
              borderRadius: 4,
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid var(--status-warning)',
              color: 'var(--status-warning)',
              fontSize: 12,
            }}
          >
            Notice: Project has {summary.counts.fail} blocking failure(s) or is in Conceptual Mode. Exports are marked unverified.
          </div>
        )}

        <div style={{ display: 'grid', gap: 8 }}>
          <ExportRow
            icon={<ImageIcon size={16} />}
            title="PNG Pixel Map (1:1 Native Resolution)"
            subtitle="Cabinet coordinates & grid borders for primary surface"
            onClick={handleDownloadPixelMapPng}
          />
          <ExportRow
            icon={<FileCode2 size={16} />}
            title="Resolume Arena Screen Setup (.XML)"
            subtitle="Composition slices mapped per LED surface"
            onClick={() =>
              triggerDownload(`${slug}-resolume.xml`, generateResolumeScreenSetupXml(project), 'application/xml')
            }
          />
          <ExportRow
            icon={<FileSpreadsheet size={16} />}
            title="Rental House BOM (.CSV)"
            subtitle={`Includes ${project.spareCabinetPercent}% spare cabinets (${summary.spareCabinets} pcs), processors & trunks`}
            onClick={() => triggerDownload(`${slug}-bom.csv`, generateRentalBomCsv(project), 'text/csv')}
          />
          <ExportRow icon={<FileSpreadsheet size={16} />} title="Calculation Summary (Excel CSV)" subtitle="Screen dimensions, cabinet counts, resolution and supplied engineering data" onClick={handleDownloadCalculationCsv} />
          <ExportRow icon={<FileText size={16} />} title="Print Calculation Report / Save as PDF" subtitle="Open a clean report for printing or saving as PDF" onClick={handlePrintReport} />
          <ExportRow
            icon={<FileText size={16} />}
            title="1:1 Millimeter CAD Blueprint (.DXF)"
            subtitle="Layered STAGEX_SCREENS & STAGEX_LABELS for Vectorworks/AutoCAD"
            onClick={() => triggerDownload(`${slug}-blueprint.dxf`, generateBlueprintDxf(project), 'application/dxf')}
          />
        </div>
      </div>
    </div>
  );
};

const ExportRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 12px',
      borderRadius: 6,
      backgroundColor: 'var(--bg-elevated)',
      border: '1px solid var(--border-subtle)',
      color: 'var(--text-primary)',
      cursor: 'pointer',
      textAlign: 'left',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ color: 'var(--accent-engineering)' }}>{icon}</span>
      <div>
        <div style={{ fontWeight: 600, fontSize: 12 }}>{title}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{subtitle}</div>
      </div>
    </div>
    <Download size={14} color="var(--text-secondary)" />
  </button>
);
