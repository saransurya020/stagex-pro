import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  CurvatureSection,
  getAllCabinetProfiles,
  getCabinetProfile,
  LedSurface,
} from '@riggrid/core';
import {
  Box,
  Copy,
  Lock,
  Plus,
  RotateCcw,
  Spline,
  SlidersHorizontal,
  SplitSquareHorizontal,
  Star,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

const LiveLedPreview3D = lazy(() =>
  import('./LiveLedPreview3D').then((module) => ({ default: module.LiveLedPreview3D }))
);

type DimensionInputMode = 'pixels' | 'mm' | 'cm' | 'meters' | 'ft' | 'panels';
type PreviewAngle = '3d' | 'front' | 'top' | 'rear';

const BASE_COLOR_SWATCHES = ['#2563eb', '#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'];

function labelSections(sections: CurvatureSection[]): CurvatureSection[] {
  return sections.map((section, index) => ({
    ...section,
    label: String.fromCharCode(65 + index),
  }));
}

function resizeCurvatureSections(sections: CurvatureSection[], totalColumns: number): CurvatureSection[] {
  const count = Math.min(sections.length, totalColumns);
  const kept = sections.slice(0, count).map((section) => ({ ...section }));
  for (let index = count; index < sections.length; index += 1) {
    const last = kept[kept.length - 1];
    last.curveDeg = Math.round(
      (last.curveDeg * last.columns + sections[index].curveDeg * sections[index].columns) /
        (last.columns + sections[index].columns)
    );
    last.columns += sections[index].columns;
  }

  const originalColumns = kept.map((section) => section.columns);
  const allocated = kept.map(() => 1);
  for (let remaining = totalColumns - count; remaining > 0; remaining -= 1) {
    const index = originalColumns.reduce((best, columns, candidate) =>
      columns / allocated[candidate] > originalColumns[best] / allocated[best] ? candidate : best, 0);
    allocated[index] += 1;
  }

  return labelSections(kept.map((section, index) => ({
    ...section,
    columns: allocated[index],
    curveDeg: section.curveDeg,
  })));
}

function splitCurvatureSection(sections: CurvatureSection[]): CurvatureSection[] | null {
  if (sections.length >= 6) return null;
  const splitIndex = sections.reduce(
    (best, section, index) => section.columns > sections[best].columns ? index : best,
    0
  );
  const section = sections[splitIndex];
  if (section.columns < 2) return null;
  const firstColumns = Math.floor(section.columns / 2);
  const secondColumns = section.columns - firstColumns;
  const next = [...sections];
  next.splice(splitIndex, 1,
    { ...section, id: `${section.id}-a`, columns: firstColumns },
    { ...section, id: `${section.id}-b`, columns: secondColumns }
  );
  return labelSections(next);
}

function removeCurvatureSection(sections: CurvatureSection[], id: string): CurvatureSection[] {
  const index = sections.findIndex((section) => section.id === id);
  if (index < 0 || sections.length < 2) return sections;
  const mergeIndex = index > 0 ? index - 1 : 1;
  const merged: CurvatureSection = {
    ...sections[mergeIndex],
    columns: sections[mergeIndex].columns + sections[index].columns,
    curveDeg: Math.round(
      (sections[mergeIndex].curveDeg * sections[mergeIndex].columns +
        sections[index].curveDeg * sections[index].columns) /
        (sections[mergeIndex].columns + sections[index].columns)
    ),
    locked: sections[mergeIndex].locked && sections[index].locked,
  };
  const next = sections.filter((section) => section.id !== id);
  next[mergeIndex > index ? mergeIndex - 1 : mergeIndex] = merged;
  return labelSections(next);
}

function getCurvatureTotal(sections: CurvatureSection[]) {
  const internalTurns = sections.reduce(
    (sum, section) => sum + Math.max(0, section.columns - 1) * section.curveDeg,
    0
  );
  const boundaryTurns = sections.slice(0, -1).reduce(
    (sum, section, index) => sum + (section.curveDeg + sections[index + 1].curveDeg) / 2,
    0
  );
  return internalTurns + boundaryTurns;
}

function buildCurvedPath(sections: CurvatureSection[], moduleWidth: number) {
  const totalArcDeg = getCurvatureTotal(sections);
  let angle = (totalArcDeg * Math.PI) / 360;
  let x = 0;
  let z = 0;
  const edges = [{ x, z }];
  const moduleAngles: number[] = [];
  let globalColumn = 0;
  const totalColumns = sections.reduce((sum, section) => sum + section.columns, 0);
  for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex += 1) {
    const section = sections[sectionIndex];
    const nextSection = sections[sectionIndex + 1];
    for (let column = 0; column < section.columns; column += 1) {
      moduleAngles.push(angle);
      x += Math.cos(angle) * moduleWidth;
      z += Math.sin(angle) * moduleWidth;
      edges.push({ x, z });
      globalColumn += 1;
      if (globalColumn < totalColumns) {
        const turnDeg = column < section.columns - 1 || !nextSection
          ? section.curveDeg
          : (section.curveDeg + nextSection.curveDeg) / 2;
        angle -= (turnDeg * Math.PI) / 180;
      }
    }
  }
  return { edges, moduleAngles, totalArcDeg };
}

function getPhysicalFootprint(sections: CurvatureSection[], moduleWidth: number) {
  const { edges } = buildCurvedPath(sections, moduleWidth);
  const xs = edges.map((point) => point.x);
  const zs = edges.map((point) => point.z);
  return {
    width: Math.max(...xs) - Math.min(...xs),
    depth: Math.max(...zs) - Math.min(...zs),
  };
}

function dimensionToPanels(value: number, mode: DimensionInputMode, cabinetMm: number, cabinetPixels: number) {
  if (mode === 'panels') return value;
  if (mode === 'pixels') return value / cabinetPixels;
  const factorToMm = mode === 'mm' ? 1 : mode === 'cm' ? 10 : mode === 'meters' ? 1000 : 304.8;
  return (value * factorToMm) / cabinetMm;
}

function panelCountToDimension(count: number, mode: DimensionInputMode, cabinetMm: number, cabinetPixels: number) {
  if (mode === 'panels') return count;
  if (mode === 'pixels') return count * cabinetPixels;
  const mm = count * cabinetMm;
  const value = mode === 'mm' ? mm : mode === 'cm' ? mm / 10 : mode === 'meters' ? mm / 1000 : mm / 304.8;
  return Number(value.toFixed(mode === 'mm' ? 0 : 2));
}

const DIMENSION_LABEL: Record<DimensionInputMode, string> = {
  pixels: 'px', mm: 'mm', cm: 'cm', meters: 'm', ft: 'ft', panels: 'panels',
};

export const EditLedDisplayModal: React.FC = () => {
  const {
    project,
    editingSurfaceId,
    setEditingSurfaceId,
    commitPendingSurface,
    cancelSurfaceEdit,
    setMyPanelsOpen,
    customCabinets,
    updateSurface,
    removeSurface,
    pixelMapSettings,
    updatePixelMapSettings,
  } = useProjectStore();

  const sourceSurface = project.surfaces.find((s) => s.id === editingSurfaceId);
  const [draft, setDraft] = useState<LedSurface | null>(null);
  const [dimMode, setDimMode] = useState<DimensionInputMode>('pixels');
  const [previewAngle, setPreviewAngle] = useState<PreviewAngle>('3d');
  const [cameraResetKey, setCameraResetKey] = useState(0);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [pendingWidth, setPendingWidth] = useState<number | null>(null);
  const [pendingHeight, setPendingHeight] = useState<number | null>(null);

  const curveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (sourceSurface) {
      setDraft((current) => current?.id === sourceSurface.id
        ? { ...current, cabinetProfileId: sourceSurface.cabinetProfileId }
        : {
            ...sourceSurface,
            sections: sourceSurface.sections ? sourceSurface.sections.map((s) => ({ ...s })) : undefined,
          }
      );
      setColorPickerOpen(false);
    } else {
      setDraft(null);
    }
  }, [sourceSurface]);

  // Helper to get active sections (either 1 unified Section A or 3 sections A/B/C)
  const getActiveSections = (d: LedSurface): CurvatureSection[] => {
    if (d.sections && d.sections.length > 0) return d.sections;
    return [{
      id: 'sec-a',
      label: 'A',
      columns: d.columns,
      curveDeg: d.columns > 1 ? d.curveTotalDeg / (d.columns - 1) : 0,
      locked: false,
    }];
  };

  // Draw Top-View 3D Physical Curvature diagram (supports 1 or 3 sections A/B/C)
  useEffect(() => {
    const canvas = curveCanvasRef.current;
    if (!canvas || !draft) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cab = getCabinetProfile(draft.cabinetProfileId);
    const sections = getActiveSections(draft);
    const totalCols = sections.reduce((s, x) => s + x.columns, 0);
    const totalArcDeg = getCurvatureTotal(sections);

    // Subtle center vertical dashed line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 16);
    ctx.lineTo(w / 2, h - 16);
    ctx.stroke();
    ctx.setLineDash([]);

    // Build per-module positions across all sections
    const segLen = Math.min(26, (w - 70) / Math.max(1, totalCols));
    const path = buildCurvedPath(sections, segLen);
    const mods: Array<{ x: number; y: number; angle: number; secLabel: string }> = [];
    let moduleIndex = 0;
    for (const sec of sections) {
      for (let i = 0; i < sec.columns; i++) {
        const first = path.edges[moduleIndex];
        const second = path.edges[moduleIndex + 1];
        mods.push({
          x: (first.x + second.x) / 2,
          y: (first.z + second.z) / 2,
          angle: path.moduleAngles[moduleIndex],
          secLabel: sec.label,
        });
        moduleIndex += 1;
      }
    }

    const minX = Math.min(...mods.map((m) => m.x));
    const maxX = Math.max(...mods.map((m) => m.x));
    const minY = Math.min(...mods.map((m) => m.y));
    const maxY = Math.max(...mods.map((m) => m.y));
    const offsetX = w / 2 - (minX + maxX) / 2;
    const offsetY = h / 2 - 30 - (minY + maxY) / 2;

    // Draw each cabinet module bar
    mods.forEach((m) => {
      ctx.save();
      ctx.translate(m.x + offsetX, m.y + offsetY);
      ctx.rotate(m.angle);
      ctx.fillStyle = m.secLabel === 'B' ? '#0ea5e9' : '#38bdf8';
      ctx.strokeStyle = '#0b0e14';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-segLen / 2, -4, segLen, 8);
      ctx.strokeRect(-segLen / 2, -4, segLen, 8);
      ctx.restore();
    });

    // Draw Section labels (A, B, C)
    let modIdx = 0;
    sections.forEach((sec) => {
      const slice = mods.slice(modIdx, modIdx + sec.columns);
      modIdx += sec.columns;
      if (slice.length === 0) return;
      const mid = slice[Math.floor(slice.length / 2)];
      const secWidthM = (sec.columns * cab.widthMm) / 1000;

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${secWidthM.toFixed(2)}m • ${sec.curveDeg}°`,
        mid.x + offsetX,
        mid.y + offsetY - 16
      );

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 13px Inter, sans-serif';
      ctx.fillText(sec.label, mid.x + offsetX, mid.y + offsetY + 20);
    });

    // Endpoint gold markers
    if (mods.length > 0) {
      const first = mods[0];
      const last = mods[mods.length - 1];
      [
        { x: first.x + offsetX - segLen / 2 - 8, y: first.y + offsetY },
        { x: last.x + offsetX + segLen / 2 + 8, y: last.y + offsetY },
      ].forEach((pt) => {
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '600 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    const footprint = getPhysicalFootprint(sections, cab.widthMm / 1000);
    const dimensionY = Math.min(h - 64, maxY + offsetY + 30);
    const dimensionLeft = minX + offsetX;
    const dimensionRight = maxX + offsetX;
    ctx.strokeStyle = 'rgba(56,189,248,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(dimensionLeft, dimensionY);
    ctx.lineTo(dimensionRight, dimensionY);
    ctx.moveTo(dimensionLeft, dimensionY - 4);
    ctx.lineTo(dimensionLeft, dimensionY + 4);
    ctx.moveTo(dimensionRight, dimensionY - 4);
    ctx.lineTo(dimensionRight, dimensionY + 4);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 8px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${footprint.width.toFixed(2)}m W  ↕ ${footprint.depth.toFixed(2)}m D`, w / 2, dimensionY + 15);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼ TOWARDS AUDIENCE ▼', w / 2, h - 12);
  }, [draft]);


  if (!draft || !sourceSurface) return null;

  const allCabs = getAllCabinetProfiles();
  const cab = getCabinetProfile(draft.cabinetProfileId);
  const resW = draft.columns * cab.pixelsW;
  const resH = draft.rows * cab.pixelsH;
  const widthM = (draft.columns * cab.widthMm) / 1000;
  const heightM = (draft.rows * cab.heightMm) / 1000;
  const areaM2 = widthM * heightM;
  const sections = getActiveSections(draft);
  const netArcDeg = getCurvatureTotal(sections);
  const angleValid = sections.every(
    (section) => cab.minCurveDeg === undefined || cab.maxCurveDeg === undefined ||
      (section.curveDeg >= cab.minCurveDeg && section.curveDeg <= cab.maxCurveDeg)
  );
  const footprint = getPhysicalFootprint(sections, cab.widthMm / 1000);
  const activeBaseColor = draft.baseColorHex ?? pixelMapSettings.primaryHueHex;

  const handleWidthInput = (val: number) => {
    if (!Number.isFinite(val) || val <= 0) return;
    setPendingWidth(val);
  };

  const acceptWidthInput = (val: number) => {
    setPendingWidth(null);
    const nextCols = Math.max(1, Math.round(dimensionToPanels(val, dimMode, cab.widthMm, cab.pixelsW)));
    const nextSections = draft.sections ? resizeCurvatureSections(draft.sections, nextCols) : undefined;
    setDraft({
      ...draft,
      columns: nextCols,
      sections: nextSections,
      curveTotalDeg: nextSections
        ? getCurvatureTotal(nextSections)
        : Math.round((netArcDeg * Math.max(0, nextCols - 1)) / Math.max(1, draft.columns - 1)),
    });
  };

  const handleHeightInput = (val: number) => {
    if (!Number.isFinite(val) || val <= 0) return;
    setPendingHeight(val);
  };

  const acceptHeightInput = (val: number) => {
    setPendingHeight(null);
    const nextRows = Math.max(1, Math.round(dimensionToPanels(val, dimMode, cab.heightMm, cab.pixelsH)));
    setDraft({ ...draft, rows: nextRows });
  };

  const updateSectionAngle = (secId: string, newDeg: number) => {
    if (!draft.sections) {
      setDraft({ ...draft, curveTotalDeg: newDeg * Math.max(0, draft.columns - 1) });
      return;
    }
    const next = draft.sections.map((s) => ({ ...s }));
    const target = next.find((s) => s.id === secId);
    if (!target || target.locked) return;
    target.curveDeg = newDeg;

    const targetIndex = next.findIndex((section) => section.id === secId);
    if (pixelMapSettings.liveSymmetry && (targetIndex === 0 || targetIndex === next.length - 1)) {
      const mirrorIndex = targetIndex === 0 ? next.length - 1 : 0;
      const mirrorSec = next[mirrorIndex];
      if (mirrorSec && !mirrorSec.locked) {
        mirrorSec.curveDeg = newDeg;
      }
    }
    const total = getCurvatureTotal(next);
    setDraft({ ...draft, sections: next, curveTotalDeg: total });
  };

  const toggleSectionLock = (secId: string) => {
    const next = getActiveSections(draft).map((s) =>
      s.id === secId ? { ...s, locked: !s.locked } : s
    );
    setDraft({
      ...draft,
      sections: next,
      curveTotalDeg: getCurvatureTotal(next),
    });
  };

  const widthDisplay = panelCountToDimension(draft.columns, dimMode, cab.widthMm, cab.pixelsW);
  const heightDisplay = panelCountToDimension(draft.rows, dimMode, cab.heightMm, cab.pixelsH);

  const handleSave = () => {
    commitPendingSurface(draft);
    setEditingSurfaceId(null);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(4, 7, 12, 0.8)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: 'min(1480px, calc(100vw - 32px))',
          maxHeight: '94vh',
          backgroundColor: '#0c111b',
          border: '1px solid #1e293b',
          borderRadius: 14,
          boxShadow: '0 24px 64px rgba(0,0,0,0.75)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '13px 18px',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SlidersHorizontal size={16} color="#38bdf8" />
            <span style={{ fontWeight: 700, fontSize: 15 }}>Edit LED Display</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 5,
                backgroundColor: 'rgba(56, 189, 248, 0.14)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.35)',
              }}
            >
              {draft.name.toUpperCase()}
            </span>
          </div>
          <button
            type="button"
            onClick={cancelSurfaceEdit}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: '1px solid #1e293b',
              backgroundColor: '#131a29',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* 3-Column Body */}
        <div
          className="led-editor-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.95fr) minmax(0, 1.05fr) minmax(320px, 1.05fr)',
            gap: 14,
            padding: 16,
            overflowY: 'auto',
            minHeight: 0,
          }}
        >
          {/* COLUMN 1: Display Name, Base Color Picker, Panel Specs, Total Dimensions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 10, position: 'relative' }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={labelCapStyle}>DISPLAY NAME</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  style={darkInputStyle}
                />
              </label>

              <div style={{ display: 'grid', gap: 4 }}>
                <span style={labelCapStyle}>BASE COLOR</span>
                <button
                  type="button"
                  onClick={() => setColorPickerOpen(!colorPickerOpen)}
                  title="Change Display Base Color"
                  style={{
                    height: 34,
                    borderRadius: 8,
                    border: '1px solid #38bdf8',
                    cursor: 'pointer',
                    background: `linear-gradient(135deg, ${activeBaseColor} 50%, ${shadeColor(activeBaseColor, -24)} 50%)`,
                  }}
                />
              </div>

              {colorPickerOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 58,
                    right: 0,
                    zIndex: 30,
                    width: 220,
                    backgroundColor: '#111724',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    padding: 10,
                    boxShadow: '0 12px 32px rgba(0,0,0,0.7)',
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={labelCapStyle}>DISPLAY COLOR</span>
                    <input
                      type="color"
                      value={activeBaseColor}
                      onChange={(e) => setDraft({ ...draft, baseColorHex: e.target.value })}
                      style={{ width: 28, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {BASE_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setDraft({ ...draft, baseColorHex: hex });
                          setColorPickerOpen(false);
                        }}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 6,
                          border: activeBaseColor === hex ? '2px solid #fff' : '1px solid #334155',
                          backgroundColor: hex,
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(118px, 0.72fr) minmax(0, 1.28fr)', gap: 10, minWidth: 0 }}>
              {/* PANEL SPECS */}
              <div style={{ ...cardBoxStyle, minWidth: 0 }}>
                <div style={labelCapStyle}>PANEL SPECS</div>
                <select
                  value={draft.cabinetProfileId}
                  onChange={(e) => setDraft({ ...draft, cabinetProfileId: e.target.value })}
                  style={{ ...darkInputStyle, marginTop: 6, width: '100%', minWidth: 0, fontSize: 11 }}
                >
                  {allCabs.map((c) => (
                    <option key={c.id} value={c.id}>
                      P{c.pixelPitchMm} | {c.widthMm / 10}×{c.heightMm / 10}cm ({c.manufacturer})
                    </option>
                  ))}
                  {customCabinets.length === 0 && false}
                </select>
                <div
                  className="mono"
                  style={{
                    marginTop: 8,
                    padding: '6px 8px',
                    borderRadius: 6,
                    backgroundColor: '#090d14',
                    fontSize: 10,
                    color: '#94a3b8',
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ whiteSpace: 'nowrap' }}>{cab.weightKg === undefined ? 'Weight not supplied' : `${cab.weightKg} kg`} • {cab.powerMaxW === undefined ? 'Power not supplied' : `${cab.powerMaxW} W max`}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <span>{cab.minCurveDeg === undefined || cab.maxCurveDeg === undefined ? 'Curve range not supplied' : `${cab.minCurveDeg}°..+${cab.maxCurveDeg}°`}</span>
                    <button
                      type="button"
                      onClick={() => setMyPanelsOpen(true)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#38bdf8',
                        fontSize: 10,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        padding: 0,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Star size={10} /> My panels
                    </button>
                  </div>
                </div>
                <div style={{ textAlign: 'center', marginTop: 10 }}>
                  <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: '#cbd5e1' }}>
                    {cab.pixelsW} px
                  </div>
                  <div
                    style={{
                      width: 58,
                      height: 58,
                      margin: '6px auto',
                      borderRadius: 6,
                      border: '1.5px solid #38bdf8',
                      backgroundColor: 'rgba(56,189,248,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span className="mono" style={{ fontSize: 10, color: '#38bdf8' }}>
                      {cab.pixelsH}px
                    </span>
                  </div>
                </div>
              </div>

              {/* TOTAL DIMENSIONS */}
              <div style={{ ...cardBoxStyle, minWidth: 0 }}>
                <div style={labelCapStyle}>TOTAL DIMENSIONS</div>
                <select value={dimMode} onChange={(e) => { setDimMode(e.target.value as DimensionInputMode); setPendingWidth(null); setPendingHeight(null); }} style={{ ...darkInputStyle, marginTop: 6, padding: '5px 8px', fontSize: 10 }} aria-label="Dimension input unit">
                  <option value="pixels">Pixels (px)</option><option value="mm">Millimetres (mm)</option>
                  <option value="cm">Centimetres (cm)</option><option value="meters">Metres (m)</option>
                  <option value="ft">Feet (ft)</option><option value="panels">Panel count</option>
                </select>

                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 6, marginTop: 10 }}>
                  <label style={{ display: 'grid', gap: 3, minWidth: 0 }}>
                    <span style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>WIDTH</span>
                    <input
                      type="number"
                      step={dimMode === 'meters' || dimMode === 'ft' || dimMode === 'cm' ? 0.1 : 1}
                      value={pendingWidth ?? widthDisplay}
                      onChange={(e) => handleWidthInput(Number(e.target.value))}
                      className="mono"
                      style={{ ...darkInputStyle, width: '100%', minWidth: 0, textAlign: 'center', fontWeight: 700, padding: '6px 4px' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 3, minWidth: 0 }}>
                    <span style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>HEIGHT</span>
                    <input
                      type="number"
                      step={dimMode === 'meters' || dimMode === 'ft' || dimMode === 'cm' ? 0.1 : 1}
                      value={pendingHeight ?? heightDisplay}
                      onChange={(e) => handleHeightInput(Number(e.target.value))}
                      className="mono"
                      style={{ ...darkInputStyle, width: '100%', minWidth: 0, textAlign: 'center', fontWeight: 700, padding: '6px 4px' }}
                    />
                  </label>
                </div>

                {(pendingWidth !== null || pendingHeight !== null) && (
                  <div style={{ marginTop: 8, padding: 8, borderRadius: 7, border: '1px solid #7c5a19', background: 'rgba(245,158,11,.08)', display: 'grid', gap: 6 }}>
                    <span style={{ color: '#fbbf24', fontSize: 10, fontWeight: 700 }}>PANEL SIZE ADJUSTMENT — review before applying</span>
                    {pendingWidth !== null && (() => {
                      const count = Math.max(1, Math.round(dimensionToPanels(pendingWidth, dimMode, cab.widthMm, cab.pixelsW)));
                      const actual = panelCountToDimension(count, dimMode, cab.widthMm, cab.pixelsW);
                      return <span className="mono" style={{ color: '#cbd5e1', fontSize: 10 }}>Width: requested {pendingWidth} → {actual} {DIMENSION_LABEL[dimMode]}; {count} panels ({actual - pendingWidth >= 0 ? '+' : ''}{Number((actual - pendingWidth).toFixed(2))} {DIMENSION_LABEL[dimMode]}) <button type="button" onClick={() => acceptWidthInput(pendingWidth)} style={{ marginLeft: 5, color: '#38bdf8', border: '1px solid #1e5870', borderRadius: 5, background: '#0b1820', padding: '2px 6px', cursor: 'pointer' }}>Accept</button></span>;
                    })()}
                    {pendingHeight !== null && (() => {
                      const count = Math.max(1, Math.round(dimensionToPanels(pendingHeight, dimMode, cab.heightMm, cab.pixelsH)));
                      const actual = panelCountToDimension(count, dimMode, cab.heightMm, cab.pixelsH);
                      return <span className="mono" style={{ color: '#cbd5e1', fontSize: 10 }}>Height: requested {pendingHeight} → {actual} {DIMENSION_LABEL[dimMode]}; {count} panels ({actual - pendingHeight >= 0 ? '+' : ''}{Number((actual - pendingHeight).toFixed(2))} {DIMENSION_LABEL[dimMode]}) <button type="button" onClick={() => acceptHeightInput(pendingHeight)} style={{ marginLeft: 5, color: '#38bdf8', border: '1px solid #1e5870', borderRadius: 5, background: '#0b1820', padding: '2px 6px', cursor: 'pointer' }}>Accept</button></span>;
                    })()}
                  </div>
                )}

                <div
                  style={{
                    marginTop: 12,
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: '#090d14',
                    border: '1px solid #1e293b',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>CALCULATED AREA</div>
                    <div className="mono" style={{ fontSize: 11, color: '#cbd5e1' }}>
                      {widthM.toFixed(1)} × {heightM.toFixed(1)} m
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#38bdf8' }}>
                    {areaM2.toFixed(0)} m²
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto' }}>
              <button
                type="button"
                disabled={project.surfaces.length <= 1}
                onClick={() => {
                  removeSurface(draft.id);
                  setEditingSurfaceId(null);
                }}
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid rgba(239,68,68,0.45)',
                  backgroundColor: 'rgba(127,29,29,0.35)',
                  color: '#fca5a5',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: project.surfaces.length <= 1 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Trash2 size={13} /> Delete Display
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={cancelSurfaceEdit}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: '1px solid #1e293b',
                    backgroundColor: '#131a29',
                    color: '#cbd5e1',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          {/* COLUMN 2: 3D Physical Curvature (Multi-section A/B/C + Live Symmetry) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 13, color: '#f1f5f9', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <Spline size={16} color="#38bdf8" />
                  3D Physical Curvature
                </span>
                <span className="mono" style={pillBadgeStyle}>
                  ±15°
                </span>
              </div>
            </div>

            <div style={{ ...cardBoxStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={labelCapStyle}>TOP VIEW</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() =>
                      updatePixelMapSettings({ liveSymmetry: !pixelMapSettings.liveSymmetry })
                    }
                    style={{
                      ...pillBadgeStyle,
                      cursor: 'pointer',
                      borderColor: pixelMapSettings.liveSymmetry ? '#38bdf8' : '#1e293b',
                      color: pixelMapSettings.liveSymmetry ? '#38bdf8' : '#64748b',
                    }}
                  >
                    <SplitSquareHorizontal size={11} /> LIVE SYMMETRY
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSections = splitCurvatureSection(getActiveSections(draft));
                      if (!nextSections) return;
                      setDraft({ ...draft, sections: nextSections });
                    }}
                    disabled={sections.length >= Math.min(6, draft.columns)}
                    style={{
                      ...pillBadgeStyle,
                      cursor: 'pointer',
                      color: '#e2e8f0',
                      borderColor: '#1e293b',
                    }}
                  >
                    <Plus size={11} /> ADD DIVISION
                  </button>
                </div>
              </div>

              <canvas
                ref={curveCanvasRef}
                width={360}
                height={310}
                style={{ width: '100%', height: 'clamp(250px, 45vh, 390px)', backgroundColor: '#090d14', borderRadius: 8, display: 'block' }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'grid', gap: 3, minWidth: 0 }}>
                  <span className="mono" style={{ fontSize: 10, color: '#94a3b8' }}>
                    Total: {widthM.toFixed(2)}m ({draft.columns} mods)
                  </span>
                  <span className="mono" style={{ fontSize: 10, color: angleValid ? '#94a3b8' : '#f87171' }}>
                    Physical space: {footprint.width.toFixed(2)}m W × {footprint.depth.toFixed(2)}m D
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    title="Reset Curvature to Flat 0°"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        curveTotalDeg: 0,
                        sections: draft.sections
                          ? draft.sections.map((s) => ({ ...s, curveDeg: 0 }))
                          : undefined,
                      })
                    }
                    style={{ ...pillBadgeStyle, cursor: 'pointer', padding: '5px 7px' }}
                  >
                    <RotateCcw size={12} />
                  </button>
                  <button
                    type="button"
                    title="Copy curvature layout"
                    onClick={() => navigator.clipboard?.writeText(JSON.stringify(sections.map(({ label, columns, curveDeg }) => ({ label, columns, curveDeg })) ))}
                    style={{ ...pillBadgeStyle, cursor: 'pointer', padding: '5px 7px' }}
                  >
                    <Copy size={12} />
                  </button>
                </div>
              </div>
            </div>

            {/* Section Sliders (1 or 3 divisions) */}
            <div style={{ display: 'grid', gap: 6, maxHeight: 155, overflowY: 'auto' }}>
              {sections.map((sec) => {
                const secWidthM = (sec.columns * cab.widthMm) / 1000;
                return (
                  <div key={sec.id} style={{ ...cardBoxStyle, padding: '8px 10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 700 }}>
                        SECTION {sec.label}{' '}
                        <span className="mono" style={{ color: '#38bdf8' }}>
                          {secWidthM.toFixed(2)}m
                        </span>{' '}
                        <span style={{ fontSize: 10, color: '#64748b' }}>({sec.columns} mods)</span>
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {draft.sections && draft.sections.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextSections = removeCurvatureSection(draft.sections ?? [], sec.id);
                              const total = getCurvatureTotal(nextSections);
                              setDraft({
                                ...draft,
                                sections: nextSections.length > 1 ? nextSections : undefined,
                                curveTotalDeg: total,
                              });
                            }}
                            style={{ ...pillBadgeStyle, cursor: 'pointer', padding: '1px 5px', color: '#f87171' }}
                            title="Remove section and merge its panels into the adjacent section"
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleSectionLock(sec.id)}
                          style={{
                            ...pillBadgeStyle,
                            cursor: 'pointer',
                            padding: '2px 6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: sec.locked ? '#f59e0b' : '#38bdf8',
                          }}
                          title={sec.locked ? 'Unlock Section' : 'Lock Section'}
                        >
                          {sec.locked ? <Unlock size={10} /> : <Lock size={10} />}
                          <span className="mono">{sec.curveDeg}°</span>
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="mono" style={{ fontSize: 10, color: '#64748b', minWidth: 24 }}>-15°</span>
                      <input
                        type="range"
                        min={-15}
                        max={15}
                        step={1}
                        disabled={sec.locked}
                        value={Math.max(-15, Math.min(15, sec.curveDeg))}
                        onChange={(e) => updateSectionAngle(sec.id, Number(e.target.value))}
                        style={{ width: '100%', accentColor: '#38bdf8', direction: 'ltr' }}
                      />
                      <span className="mono" style={{ fontSize: 10, color: '#64748b', minWidth: 24, textAlign: 'right' }}>+15°</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* COLUMN 3: Live 3D Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                <Box size={14} color="#38bdf8" />
                <span style={{ fontWeight: 700, fontSize: 13 }}>Live 3D Preview</span>
                <span className="mono" style={{ ...pillBadgeStyle, whiteSpace: 'nowrap' }}>
                  {netArcDeg === 0 ? 'Flat 0°' : `Arc ${netArcDeg}°`}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
                {(['3d', 'front', 'top', 'rear'] as const).map((ang) => (
                  <button
                    key={ang}
                    type="button"
                    onClick={() => setPreviewAngle(ang)}
                    style={{
                      ...pillBadgeStyle,
                      padding: '2px 5px',
                      fontSize: 9,
                      cursor: 'pointer',
                      borderColor: previewAngle === ang ? '#38bdf8' : '#1e293b',
                      color: previewAngle === ang ? '#38bdf8' : '#94a3b8',
                    }}
                  >
                    {ang.toUpperCase()}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setPreviewAngle('3d');
                    setCameraResetKey((value) => value + 1);
                  }}
                  style={{ ...pillBadgeStyle, padding: '2px 5px', cursor: 'pointer' }}
                  title="Reset Camera"
                >
                  <RotateCcw size={10} />
                </button>
              </div>
            </div>

            <div
              style={{
                ...cardBoxStyle,
                flex: 1,
                position: 'relative',
                padding: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Suspense fallback={<div style={{ height: 'clamp(240px, 52vh, 520px)', background: '#070a10' }} />}>
                <LiveLedPreview3D
                  surface={draft}
                  cabinet={cab}
                  sections={sections}
                  previewAngle={previewAngle}
                  resetKey={cameraResetKey}
                  baseColor={activeBaseColor}
                  onOrbitStart={() => setPreviewAngle('3d')}
                />
              </Suspense>
              <div
                className="mono"
                style={{
                  position: 'absolute',
                  left: 12,
                  bottom: 42,
                  padding: '6px 9px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(2,6,12,0.88)',
                  color: '#38bdf8',
                  fontSize: 10,
                  fontWeight: 700,
                  lineHeight: 1.55,
                  pointerEvents: 'none',
                }}
              >
                <div>3D Footprint: {footprint.width.toFixed(2)}m W × {footprint.depth.toFixed(2)}m D · Height {heightM.toFixed(2)}m</div>
                <div style={{ color: '#94a3b8', fontSize: 9 }}>
                  {draft.columns}×{draft.rows} panels · Net Arc: {netArcDeg.toFixed(0)}° · Audience Front
                </div>
              </div>
              <div
                className="mono"
                style={{
                  padding: '8px 10px',
                  borderTop: '1px solid #1e293b',
                  backgroundColor: '#090d14',
                  fontSize: 10,
                  color: '#94a3b8',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span>
                  {footprint.width.toFixed(2)}m W × {footprint.depth.toFixed(2)}m D · {heightM.toFixed(2)}m H
                </span>
                <span>Drag to orbit • Scroll to zoom</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function shadeColor(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + percent));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
  const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const labelCapStyle: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: '0.05em',
  color: '#64748b',
};

const darkInputStyle: React.CSSProperties = {
  backgroundColor: '#090d14',
  color: '#f8fafc',
  border: '1px solid #1e293b',
  borderRadius: 8,
  padding: '7px 10px',
  fontSize: 12,
};

const cardBoxStyle: React.CSSProperties = {
  backgroundColor: '#111724',
  border: '1px solid #1e293b',
  borderRadius: 10,
  padding: 12,
};

const pillBadgeStyle: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  padding: '2px 7px',
  borderRadius: 6,
  backgroundColor: '#131a29',
  border: '1px solid #1e293b',
  color: '#94a3b8',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
};
