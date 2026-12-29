import React, { useEffect, useRef, useState } from 'react';
import {
  generateResolumeScreenSetupXml,
  getCabinetProfile,
} from '@riggrid/core';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  CopyPlus,
  Download,
  FileCode2,
  Hand,
  Link2,
  Magnet,
  Maximize2,
  MousePointer2,
  Pencil,
  Plus,
  SplitSquareHorizontal,
  Trash2,
  Redo2,
  Undo2,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SurfaceDirection, useProjectStore } from '../store/useProjectStore';

const PORT_COLORS = [
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
  '#f97316',
];

type CanvasDrag =
  | { mode: 'pan'; x: number; y: number }
  | { mode: 'surface'; surfaceId: string; startX: number; startY: number; originX: number; originY: number };

export const BlueprintCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {
    project,
    summary,
    selectedSurfaceId,
    setSelectedSurfaceId,
    updateSurface,
    setEditingSurfaceId,
    addSurfaceAdjacent,
    duplicateSurface,
    removeSurface,
    activeView,
    pixelMapSettings,
    updatePixelMapSettings,
    setUnitSystem,
    autoRouteAll,
    setExportModalOpen,
    ledgerExpanded,
    setLedgerExpanded,
    undo,
    redo,
    pastProjects,
    futureProjects,
  } = useProjectStore();

  const zoom = 0.065;
  const [pan, setPan] = useState({ x: 520, y: 210 });
  const [toolMode, setToolMode] = useState<'pan' | 'select'>('select');
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [dragging, setDragging] = useState<CanvasDrag | null>(null);
  const [hoveredSurfaceId, setHoveredSurfaceId] = useState<string | null>(null);
  const [brandLogo, setBrandLogo] = useState<HTMLImageElement | null>(null);
  const canUndo = pastProjects.length > 0;
  const canRedo = futureProjects.length > 0;

  const selectedSurface =
    project.surfaces.find((s) => s.id === selectedSurfaceId) ?? project.surfaces[0];
  const selectedSummary = summary.surfaces.find((s) => s.surfaceId === selectedSurface?.id);
  const selectedCab = selectedSurface ? getCabinetProfile(selectedSurface.cabinetProfileId) : null;
  const selectedTopRightScreen =
    selectedSurface && selectedCab && activeView !== '3d-twin'
      ? {
          x: pan.x + (selectedSurface.originXMm + selectedSurface.columns * selectedCab.widthMm / 2 + selectedSurface.columns * selectedCab.widthMm * (selectedSurface.visualScale ?? 1) / 2) * zoom,
          y: pan.y + (selectedSurface.originYMm + selectedSurface.rows * selectedCab.heightMm / 2 - selectedSurface.rows * selectedCab.heightMm * (selectedSurface.visualScale ?? 1) / 2) * zoom,
        }
      : null;

  useEffect(() => {
    const source = pixelMapSettings.logoDataUrl;
    if (!source) { setBrandLogo(null); return; }
    const image = new Image();
    let active = true;
    image.onload = () => { if (active) setBrandLogo(image); };
    image.onerror = () => { if (active) setBrandLogo(null); };
    image.src = source;
    return () => { active = false; };
  }, [pixelMapSettings.logoDataUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = window.devicePixelRatio || 1;
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // Subtle dark architectural background grid (1000mm = 1m)
    const gridStepPx = 1000 * zoom;
    if (gridStepPx > 12) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      const offsetX = pan.x % gridStepPx;
      const offsetY = pan.y % gridStepPx;
      ctx.beginPath();
      for (let x = offsetX; x < width; x += gridStepPx) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = offsetY; y < height; y += gridStepPx) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    }

    if (activeView === '3d-twin') {
      ctx.save();
      ctx.translate(width / 2 + 120, height * 0.68);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.6)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-340, 0);
      ctx.lineTo(340, 0);
      ctx.lineTo(260, 120);
      ctx.lineTo(-260, 120);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (const surface of project.surfaces) {
        const cab = getCabinetProfile(surface.cabinetProfileId);
        const wPx = surface.columns * cab.widthMm * zoom * 0.7;
        const hPx = surface.rows * cab.heightMm * zoom * 0.7;
        const xPx = surface.originXMm * zoom * 0.7;
        const elevPx = surface.elevationMm * zoom * 0.7;
        const isSel = surface.id === selectedSurfaceId;

        ctx.fillStyle = isSel ? 'rgba(37, 99, 235, 0.45)' : 'rgba(16, 185, 129, 0.25)';
        ctx.strokeStyle = isSel ? '#38bdf8' : '#10b981';
        ctx.lineWidth = isSel ? 2 : 1;
        ctx.fillRect(xPx - wPx / 2, -elevPx - hPx, wPx, hPx);
        ctx.strokeRect(xPx - wPx / 2, -elevPx - hPx, wPx, hPx);

        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.fillText(surface.name, xPx - wPx / 2 + 6, -elevPx - hPx - 8);
      }
      ctx.restore();
      return;
    }

    // 2D Pixel Map & Signal/Power View
    ctx.save();
    ctx.translate(pan.x, pan.y);

    for (const surface of project.surfaces) {
      const cab = getCabinetProfile(surface.cabinetProfileId);
      const sx = surface.originXMm * zoom;
      const sy = surface.originYMm * zoom;
      const cabW = cab.widthMm * zoom;
      const cabH = cab.heightMm * zoom;
      const totalW = surface.columns * cabW;
      const totalH = surface.rows * cabH;
      const isSelected = surface.id === selectedSurfaceId;
      const isHovered = surface.id === hoveredSurfaceId;
      const visualScale = Math.max(0.1, Math.min(3, surface.visualScale ?? 1));

      // Scale this display group around its centre. The grid and sibling displays
      // are drawn outside this transform and remain fixed.
      ctx.save();
      ctx.translate(sx + totalW / 2, sy + totalH / 2);
      ctx.scale(visualScale, visualScale);
      ctx.translate(-(sx + totalW / 2), -(sy + totalH / 2));

      // Center Axis vertical dashed green line for primary/selected screen
      if (isSelected && pixelMapSettings.showCenterAxis) {
        const axisX = sx + totalW / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(axisX, sy - 90);
        ctx.lineTo(axisX, sy + totalH + 90);
        ctx.stroke();
        ctx.setLineDash([]);

        // CENTER AXIS pill
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.beginPath();
        ctx.roundRect(axisX - 42, sy - 68, 84, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#10b981';
        ctx.font = '700 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CENTER AXIS', axisX, sy - 55);
        ctx.restore();
      }

      // Port mapping lookup
      const cabPortMap = new Map<string, number>();
      for (const chain of project.portChains) {
        if (chain.surfaceId !== surface.id) continue;
        for (const c of chain.cabinets) {
          cabPortMap.set(`${c.col},${c.row}`, chain.portIndex);
        }
      }

      // Draw checkerboard cabinets + cabinet numbers
      let cabNum = 1;
      for (let r = 0; r < surface.rows; r++) {
        for (let c = 0; c < surface.columns; c++) {
          const x = sx + c * cabW;
          const y = sy + r * cabH;
          const isEven = (c + r) % 2 === 0;
          const portIdx = cabPortMap.get(`${c},${r}`);
          const portColor =
            portIdx !== undefined ? PORT_COLORS[(portIdx - 1) % PORT_COLORS.length] : '#334155';

          if (activeView === 'signal-power' || pixelMapSettings.skin === 'signal-ports') {
            ctx.fillStyle = portIdx !== undefined ? `${portColor}${isEven ? '55' : '33'}` : '#1e293b';
          } else if (surface.baseColorHex) {
            ctx.fillStyle = isEven ? surface.baseColorHex : shadeHex(surface.baseColorHex, -22);
          } else {
            ctx.fillStyle = isEven ? pixelMapSettings.primaryHueHex : pixelMapSettings.secondaryHueHex;
          }
          ctx.fillRect(x, y, cabW, cabH);

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 0.75;
          ctx.strokeRect(x, y, cabW, cabH);

          if (pixelMapSettings.showCabinetNumbers && cabW > 18) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.font = `600 ${Math.max(8, Math.min(11, cabW * 0.28))}px JetBrains Mono, monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(cabNum).padStart(2, '0'), x + cabW / 2, y + cabH / 2);
          }
          cabNum += 1;
        }
      }

      // Calibration circles & diagonal crosshairs
      if (pixelMapSettings.showCalibrationCircles && pixelMapSettings.skin !== 'clean-grid') {
        const cx = sx + totalW / 2;
        const cy = sy + totalH / 2;
        const minDim = Math.min(totalW, totalH);

        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, sy, totalW, totalH);
        ctx.clip();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + totalW, sy + totalH);
        ctx.moveTo(sx + totalW, sy);
        ctx.lineTo(sx, sy + totalH);
        ctx.stroke();

        // Solid inner circle
        ctx.beginPath();
        ctx.arc(cx, cy, minDim * 0.48, 0, Math.PI * 2);
        ctx.stroke();

        // Dashed outer calibration ring
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, minDim * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Data wiring snakes
      if (pixelMapSettings.showDataWiring || activeView === 'signal-power') {
        for (const chain of project.portChains) {
          if (chain.surfaceId !== surface.id || chain.cabinets.length < 2) continue;
          const color = PORT_COLORS[(chain.portIndex - 1) % PORT_COLORS.length];
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          chain.cabinets.forEach((pt, idx) => {
            const cx = sx + (pt.col + 0.5) * cabW;
            const cy = sy + (pt.row + 0.5) * cabH;
            if (idx === 0) ctx.moveTo(cx, cy);
            else ctx.lineTo(cx, cy);
          });
          ctx.stroke();
        }
      }

      // Outer dashed border
      ctx.save();
      ctx.strokeStyle = isSelected ? '#e2e8f0' : isHovered ? '#10b981' : '#64748b';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = isSelected || isHovered ? 1.5 : 1;
      ctx.strokeRect(sx, sy, totalW, totalH);
      ctx.restore();

      if (pixelMapSettings.showMeasurementGuides) {
        const guideY = sy + totalH + 28;
        const guideX = sx + totalW + 28;
        ctx.save();
        ctx.strokeStyle = 'rgba(56,189,248,.72)';
        ctx.fillStyle = '#7dd3fc';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, guideY); ctx.lineTo(sx + totalW, guideY);
        ctx.moveTo(sx, guideY - 4); ctx.lineTo(sx, guideY + 4);
        ctx.moveTo(sx + totalW, guideY - 4); ctx.lineTo(sx + totalW, guideY + 4);
        ctx.moveTo(guideX, sy); ctx.lineTo(guideX, sy + totalH);
        ctx.moveTo(guideX - 4, sy); ctx.lineTo(guideX + 4, sy);
        ctx.moveTo(guideX - 4, sy + totalH); ctx.lineTo(guideX + 4, sy + totalH);
        ctx.stroke();
        ctx.font = '600 9px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${(surface.columns * cab.widthMm / 1000).toFixed(2)} m`, sx + totalW / 2, guideY - 3);
        ctx.translate(guideX + 4, sy + totalH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textBaseline = 'top';
        ctx.fillText(`${(surface.rows * cab.heightMm / 1000).toFixed(2)} m`, 0, 0);
        ctx.restore();
      }

      // Edge Crosshairs (+)
      if (isHovered) {
        drawGreenCrosshair(ctx, sx + totalW / 2, sy - 14);
        drawGreenCrosshair(ctx, sx + totalW / 2, sy + totalH + 14);
        drawGreenCrosshair(ctx, sx - 14, sy + totalH / 2);
        drawGreenCrosshair(ctx, sx + totalW + 14, sy + totalH / 2);
      }

      // Top-left & Top-right Edge Badges
      if (pixelMapSettings.showAreaTag || pixelMapSettings.showPanelTag) {
        const wMeters = (surface.columns * cab.widthMm) / 1000;
        const hMeters = (surface.rows * cab.heightMm) / 1000;
        const areaM2 = (wMeters * hMeters).toFixed(0);

        // Top-left Area badge
        if (pixelMapSettings.showAreaTag) {
        ctx.fillStyle = 'rgba(11, 14, 20, 0.88)';
        ctx.fillRect(sx, sy, Math.min(130, totalW * 0.45), 22);
        ctx.fillStyle = '#10b981';
        ctx.font = '700 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${areaM2} m²  ${wMeters} × ${hMeters} m`, sx + 7, sy + 11);

        }
        // Top-right Pitch badge
        if (pixelMapSettings.showPanelTag) {
        const badgeW = Math.min(124, totalW * 0.45);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(sx + totalW - badgeW, sy, badgeW, 22);
        ctx.fillStyle = '#080b10';
        ctx.font = '700 11px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(
          `P${cab.pixelPitchMm}  ${cab.widthMm / 10} × ${cab.heightMm / 10} cm`,
          sx + totalW - 7,
          sy + 11
        );
        }
      }

      // Bold Center Overlay Label + Resolution Pill
      if (pixelMapSettings.skin !== 'clean-grid' && totalW > 120 && (pixelMapSettings.showScreenName || pixelMapSettings.showResolution || pixelMapSettings.showLogo)) {
        const cx = sx + totalW / 2;
        const cy = sy + totalH / 2;
        const resW = surface.columns * cab.pixelsW;
        const resH = surface.rows * cab.pixelsH;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (pixelMapSettings.showScreenName) {
          ctx.font = `800 ${Math.max(16, Math.min(34, totalW * 0.085))}px Inter, sans-serif`;
          ctx.shadowColor = 'rgba(0,0,0,0.65)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(surface.name.toUpperCase(), cx, cy - 10);
        }

        // Resolution black pill
        if (pixelMapSettings.showResolution) {
          ctx.shadowBlur = 0;
          const pillText = `W ${resW} x H ${resH}`;
          ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
          ctx.beginPath();
          ctx.roundRect(cx - 58, cy + 12, 116, 20, 4);
          ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.font = '700 10px JetBrains Mono, monospace';
          ctx.fillText(pillText, cx, cy + 22);
        }
        if (pixelMapSettings.showLogo) {
          if (brandLogo?.complete && brandLogo.naturalWidth > 0) {
            const logoScale = Math.min(totalW * 0.32 / brandLogo.naturalWidth, totalH * 0.16 / brandLogo.naturalHeight);
            const logoWidth = brandLogo.naturalWidth * logoScale;
            const logoHeight = brandLogo.naturalHeight * logoScale;
            ctx.drawImage(brandLogo, cx - logoWidth / 2, cy + 29, logoWidth, logoHeight);
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    ctx.restore();
  }, [project, summary, selectedSurfaceId, hoveredSurfaceId, activeView, pixelMapSettings, brandLogo, zoom, pan]);

  const adjustSelectedVisualScale = (factor: number) => {
    if (!selectedSurface) return;
    const current = selectedSurface.visualScale ?? 1;
    updateSurface(selectedSurface.id, { visualScale: Math.max(0.1, Math.min(3, current * factor)) });
  };

  const zoomSelectedToFit = () => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedSurface) return;
    const cab = getCabinetProfile(selectedSurface.cabinetProfileId);
    const width = selectedSurface.columns * cab.widthMm * zoom;
    const height = selectedSurface.rows * cab.heightMm * zoom;
    const availableWidth = Math.max(120, canvas.clientWidth - 380);
    const availableHeight = Math.max(120, canvas.clientHeight - 150);
    const scale = Math.max(0.1, Math.min(3, Math.min(availableWidth / width, availableHeight / height) * 0.82));
    updateSurface(selectedSurface.id, { visualScale: scale });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (!selectedSurface || activeView === '3d-twin') return;
      const rect = canvas.getBoundingClientRect();
      const worldX = (event.clientX - rect.left - pan.x) / zoom;
      const worldY = (event.clientY - rect.top - pan.y) / zoom;
      const cabinet = getCabinetProfile(selectedSurface.cabinetProfileId);
      const width = selectedSurface.columns * cabinet.widthMm;
      const height = selectedSurface.rows * cabinet.heightMm;
      const scale = selectedSurface.visualScale ?? 1;
      const centerX = selectedSurface.originXMm + width / 2;
      const centerY = selectedSurface.originYMm + height / 2;
      const overSelectedDisplay = Math.abs(worldX - centerX) <= width * scale / 2 && Math.abs(worldY - centerY) <= height * scale / 2;
      if (!overSelectedDisplay) return;
      event.preventDefault();
      event.stopPropagation();
      adjustSelectedVisualScale(Math.exp(-event.deltaY * 0.0012));
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [selectedSurface, activeView, pan.x, pan.y, zoom]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = (e.clientX - rect.left - pan.x) / zoom;
    const my = (e.clientY - rect.top - pan.y) / zoom;

    if (toolMode === 'select') {
      const hit = [...project.surfaces].reverse().find((s) => {
        const cab = getCabinetProfile(s.cabinetProfileId);
        const w = s.columns * cab.widthMm;
        const h = s.rows * cab.heightMm;
        const scale = s.visualScale ?? 1;
        const centerX = s.originXMm + w / 2;
        const centerY = s.originYMm + h / 2;
        return Math.abs(mx - centerX) <= w * scale / 2 && Math.abs(my - centerY) <= h * scale / 2;
      });
      if (hit) {
        setSelectedSurfaceId(hit.id);
        setHoveredSurfaceId(hit.id);
        setDragging({ mode: 'surface', surfaceId: hit.id, startX: e.clientX, startY: e.clientY, originX: hit.originXMm, originY: hit.originYMm });
      }
      return;
    }
    setDragging({ mode: 'pan', x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleWorkspaceHover = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragging) return;
    const target = e.target;
    if (target instanceof Element && target.closest('[data-display-add], [data-display-actions]')) return;
    const canvas = canvasRef.current;
    if (!canvas || activeView === '3d-twin') return;
    const rect = canvas.getBoundingClientRect();
    const worldX = (e.clientX - rect.left - pan.x) / zoom;
    const worldY = (e.clientY - rect.top - pan.y) / zoom;
    const hit = [...project.surfaces].reverse().find((surface) => {
      const cabinet = getCabinetProfile(surface.cabinetProfileId);
      const width = surface.columns * cabinet.widthMm;
      const height = surface.rows * cabinet.heightMm;
      const scale = surface.visualScale ?? 1;
      return Math.abs(worldX - surface.originXMm - width / 2) <= width * scale / 2 &&
        Math.abs(worldY - surface.originYMm - height / 2) <= height * scale / 2;
    });
    if (hit) {
      if (hoveredSurfaceId !== hit.id) setHoveredSurfaceId(hit.id);
      if (selectedSurfaceId !== hit.id) setSelectedSurfaceId(hit.id);
      return;
    }
    if (hoveredSurfaceId) {
      const previous = project.surfaces.find((surface) => surface.id === hoveredSurfaceId);
      if (previous) {
        const cabinet = getCabinetProfile(previous.cabinetProfileId);
        const width = previous.columns * cabinet.widthMm;
        const height = previous.rows * cabinet.heightMm;
        const scale = previous.visualScale ?? 1;
        const margin = 46 / zoom;
        const centerX = previous.originXMm + width / 2;
        const centerY = previous.originYMm + height / 2;
        if (Math.abs(worldX - centerX) <= width * scale / 2 + margin &&
            Math.abs(worldY - centerY) <= height * scale / 2 + margin) return;
      }
    }
    setHoveredSurfaceId(null);
  };

  useEffect(() => {
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleHistoryShortcut);
    return () => window.removeEventListener('keydown', handleHistoryShortcut);
  }, [undo, redo]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    if (dragging.mode === 'pan') {
      setPan({ x: e.clientX - dragging.x, y: e.clientY - dragging.y });
      return;
    }
    const surface = project.surfaces.find((item) => item.id === dragging.surfaceId);
    if (!surface) return;
    const cabinet = getCabinetProfile(surface.cabinetProfileId);
    const rawX = dragging.originX + (e.clientX - dragging.startX) / zoom;
    const rawY = dragging.originY + (e.clientY - dragging.startY) / zoom;
    updateSurface(dragging.surfaceId, {
      originXMm: snapToGrid ? Math.round(rawX / cabinet.widthMm) * cabinet.widthMm : rawX,
      originYMm: snapToGrid ? Math.round(rawY / cabinet.heightMm) * cabinet.heightMm : rawY,
    });
  };

  const handleWorkspaceMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragging) handleMouseMove(e);
    else handleWorkspaceHover(e);
  };

  const totalAreaM2 = summary.surfaces.reduce(
    (acc, s) => acc + (s.physicalWidthMm / 1000) * (s.physicalHeightMm / 1000),
    0
  );

  const downloadResolumeXml = () => {
    const xml = generateResolumeScreenSetupXml(project);
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-resolume.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      onMouseMove={handleWorkspaceMouseMove}
      onMouseUp={() => setDragging(null)}
      onMouseLeave={() => { setHoveredSurfaceId(null); setDragging(null); }}
      style={{ flex: 1, position: 'relative', backgroundColor: '#0b0e14', overflow: 'hidden' }}
    >
      {/* Top Floating Canvas Toolbar */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 316,
          right: 16,
          zIndex: 15,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        {/* Left HUD: TOTAL PIXELS | TOTAL AREA */}
        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: 'rgba(15, 20, 30, 0.92)',
            backdropFilter: 'blur(10px)',
            border: '1px solid #1e293b',
            borderRadius: 10,
            padding: '7px 14px',
          }}
        >
          <div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', letterSpacing: '0.05em' }}>
              TOTAL PIXELS
            </div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
              {selectedSummary ? `${selectedSummary.resolutionW} × ${selectedSummary.resolutionH}` : '—'}{' '}
              <span style={{ fontSize: 11, color: '#38bdf8' }}>px</span>
            </div>
          </div>

          <div style={{ width: 1, height: 26, backgroundColor: '#1e293b' }} />

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 9, fontWeight: 700, color: '#64748b', letterSpacing: '0.05em' }}>
                TOTAL AREA
              </span>
              <button
                type="button"
                onClick={() => setUnitSystem(project.unitSystem === 'metric' ? 'imperial' : 'metric')}
                className="mono"
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  padding: '1px 5px',
                  borderRadius: 3,
                  border: '1px solid rgba(56,189,248,0.4)',
                  backgroundColor: 'rgba(56,189,248,0.14)',
                  color: '#38bdf8',
                  cursor: 'pointer',
                }}
              >
                {project.unitSystem === 'metric' ? 'M' : 'FT'}
              </button>
            </div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
              {project.unitSystem === 'metric'
                ? `${totalAreaM2.toFixed(1)} m²`
                : `${(totalAreaM2 * 10.7639).toFixed(1)} ft²`}
              {selectedSummary && (
                <span style={{ fontSize: 11, color: '#38bdf8', marginLeft: 6 }}>
                  ({(selectedSummary.physicalWidthMm / 1000).toFixed(1)} ×{' '}
                  {(selectedSummary.physicalHeightMm / 1000).toFixed(1)} m)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Floating Action Pills */}
        <div style={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" title="Undo (Ctrl/Cmd+Z)" aria-label="Undo" disabled={!canUndo} onClick={undo} style={{ ...toolbarStandaloneBtn, padding: '7px 9px', opacity: canUndo ? 1 : 0.45, cursor: canUndo ? 'pointer' : 'not-allowed' }}>
            <Undo2 size={14} />
          </button>
          <button type="button" title="Redo (Ctrl/Cmd+Shift+Z)" aria-label="Redo" disabled={!canRedo} onClick={redo} style={{ ...toolbarStandaloneBtn, padding: '7px 9px', opacity: canRedo ? 1 : 0.45, cursor: canRedo ? 'pointer' : 'not-allowed' }}>
            <Redo2 size={14} />
          </button>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(15, 20, 30, 0.92)',
              border: '1px solid #1e293b',
              borderRadius: 10,
              padding: '4px 6px',
              gap: 4,
            }}
          >
            <button
              type="button"
              onClick={() =>
                updatePixelMapSettings({ liveSymmetry: !pixelMapSettings.liveSymmetry })
              }
              style={{
                ...toolbarPillBtn,
                color: pixelMapSettings.liveSymmetry ? '#f8fafc' : '#64748b',
              }}
            >
              <SplitSquareHorizontal size={13} color="#38bdf8" />
              Mirror
            </button>
            <span style={{ fontSize: 11, color: pixelMapSettings.liveSymmetry ? '#10b981' : '#64748b', paddingRight: 6 }}>
              • Live Symmetry
            </span>
          </div>

          <button type="button" onClick={autoRouteAll} style={toolbarStandaloneBtn}>
            Pack 4K <span className="mono" style={{ fontSize: 10, color: '#38bdf8' }}>AUTO</span>
          </button>

          <button type="button" onClick={downloadResolumeXml} style={toolbarStandaloneBtn}>
            <FileCode2 size={13} /> Canvas &amp; XML
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            style={{
              ...toolbarStandaloneBtn,
              borderColor: 'rgba(56, 189, 248, 0.45)',
              color: '#f8fafc',
            }}
          >
            <Download size={13} color="#38bdf8" /> Export 2D
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseUp={() => setDragging(null)}
        onMouseLeave={() => { if (dragging?.mode === 'surface') return; setDragging(null); }}
        style={{
          display: 'block',
          cursor: dragging ? 'grabbing' : toolMode === 'pan' ? 'grab' : 'crosshair',
        }}
      />

      {activeView !== '3d-twin' && project.surfaces.map((surface) => {
        const cabinet = getCabinetProfile(surface.cabinetProfileId);
        const scale = surface.visualScale ?? 1;
        const width = surface.columns * cabinet.widthMm * zoom * scale;
        const height = surface.rows * cabinet.heightMm * zoom * scale;
        const centerX = pan.x + (surface.originXMm + surface.columns * cabinet.widthMm / 2) * zoom;
        const centerY = pan.y + (surface.originYMm + surface.rows * cabinet.heightMm / 2) * zoom;
        const isHovered = hoveredSurfaceId === surface.id;
        const addButton = (direction: SurfaceDirection, left: number, top: number) => (
          <button
            key={direction}
            type="button"
            data-display-add="true"
            aria-label={`Add LED display ${direction} of ${surface.name}`}
            title={`Add display ${direction}`}
            tabIndex={isHovered ? 0 : -1}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const displayId = `surf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
              addSurfaceAdjacent(
                surface.id,
                direction,
                surface.cabinetProfileId,
                `${surface.name} ${direction[0].toUpperCase()}${direction.slice(1)}`,
                surface.columns,
                surface.rows,
                surface.baseColorHex ?? pixelMapSettings.primaryHueHex,
                0,
                displayId
              );
              setSelectedSurfaceId(displayId);
              setEditingSurfaceId(displayId);
            }}
            style={{
              position: 'absolute', left, top, width: 30, height: 30,
              display: 'grid', placeItems: 'center', padding: 0,
              borderRadius: 9, border: '1px solid #34d399',
              color: '#04130f', background: 'linear-gradient(160deg,#34d399,#10b981)',
              boxShadow: '0 0 12px rgba(16,185,129,.5), 0 0 24px rgba(16,185,129,.2)',
              cursor: 'pointer', pointerEvents: isHovered ? 'auto' : 'none',
              opacity: isHovered ? 1 : 0, transform: `scale(${isHovered ? 1 : 0.82})`,
              transition: 'opacity 160ms ease, transform 160ms ease',
            }}
          ><Plus size={17} strokeWidth={3} /></button>
        );
        return (
          <div
            key={`add-controls-${surface.id}`}
            data-display-add="true"
            aria-hidden={!isHovered}
            style={{
              position: 'absolute', left: centerX - width / 2, top: centerY - height / 2,
              width, height, pointerEvents: 'none', zIndex: 17,
            }}
          >
            {addButton('top', width / 2 - 15, -40)}
            {addButton('bottom', width / 2 - 15, height + 10)}
            {addButton('left', -40, height / 2 - 15)}
            {addButton('right', width + 10, height / 2 - 15)}
          </div>
        );
      })}


      {/* Selected Surface 4-Button Floating Action Bar (Image 1) */}
      {selectedSurface && selectedTopRightScreen && hoveredSurfaceId === selectedSurface.id && (
        <div
          data-display-actions="true"
          style={{
            position: 'absolute',
            left: Math.max(320, selectedTopRightScreen.x - 166),
            top: Math.max(70, selectedTopRightScreen.y + 28),
            zIndex: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <button
            type="button"
            title="Duplicate & Offset Screen"
            onClick={() => duplicateSurface(selectedSurface.id, 4500)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#10b981',
              color: '#080b10',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 16px rgba(16,185,129,0.4)',
            }}
          >
            <CopyPlus size={16} />
          </button>
          <button
            type="button"
            title="Duplicate In Place"
            onClick={() => duplicateSurface(selectedSurface.id, 500)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid rgba(56,189,248,0.6)',
              backgroundColor: 'rgba(37, 99, 235, 0.85)',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
            }}
          >
            <Copy size={15} />
          </button>
          <button
            type="button"
            title="Edit LED Display"
            onClick={() => setEditingSurfaceId(selectedSurface.id)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid rgba(45, 212, 191, 0.65)',
              backgroundColor: 'rgba(20, 184, 166, 0.88)',
              color: '#080b10',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
            }}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            title="Delete Screen"
            disabled={project.surfaces.length <= 1}
            onClick={() => removeSurface(selectedSurface.id)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid rgba(239, 68, 68, 0.55)',
              backgroundColor: 'rgba(127, 29, 29, 0.85)',
              color: project.surfaces.length <= 1 ? '#64748b' : '#fecaca',
              cursor: project.surfaces.length <= 1 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}

      {/* Right Vertical Floating Tool Dock */}
      <div
        style={{
          position: 'absolute',
          right: 16,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 15,
          backgroundColor: 'rgba(15, 20, 30, 0.94)',
          border: '1px solid #1e293b',
          borderRadius: 12,
          padding: '8px 6px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
        }}
      >
        <DockIconBtn
          active={toolMode === 'pan'}
          title="Pan Tool"
          onClick={() => setToolMode('pan')}
          icon={<Hand size={15} />}
        />
        <DockIconBtn
          active={toolMode === 'select'}
          title="Select Surface"
          onClick={() => setToolMode('select')}
          icon={<MousePointer2 size={15} />}
        />
        <DockIconBtn
          active={snapToGrid}
          title={snapToGrid ? 'Snap to LED panel grid: on' : 'Snap to LED panel grid: off'}
          onClick={() => setSnapToGrid((enabled) => !enabled)}
          icon={<Magnet size={15} />}
        />
        <DockIconBtn
          active={pixelMapSettings.showDataWiring}
          title="Toggle Data Wiring Overlay"
          onClick={() =>
            updatePixelMapSettings({ showDataWiring: !pixelMapSettings.showDataWiring })
          }
          icon={<Link2 size={15} />}
        />
        <div style={{ width: 20, height: 1, backgroundColor: '#1e293b', margin: '2px 0' }} />
        <DockIconBtn
          active={false}
          title="Zoom In"
          onClick={() => adjustSelectedVisualScale(1.18)}
          icon={<ZoomIn size={15} />}
        />
        <DockIconBtn
          active={false}
          title="Fit Screen"
          onClick={zoomSelectedToFit}
          icon={<Maximize2 size={15} />}
        />
        <DockIconBtn
          active={false}
          title="Zoom Out"
          onClick={() => adjustSelectedVisualScale(0.85)}
          icon={<ZoomOut size={15} />}
        />
        <span className="mono" style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
          {Math.round((selectedSurface?.visualScale ?? 1) * 100)}%
        </span>
      </div>

      {/* Bottom-Center Selection Pill */}
      {selectedSurface && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 14,
            transform: 'translateX(-50%)',
            zIndex: 15,
            backgroundColor: 'rgba(15, 20, 30, 0.94)',
            border: '1px solid #1e293b',
            borderRadius: 10,
            padding: '6px 14px',
            fontSize: 11,
            fontWeight: 600,
            color: '#cbd5e1',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#10b981' }} />
          <span>1 Display selected ({selectedSurface.name})</span>
        </div>
      )}

      {/* Bottom-Right Validation Status Pill */}
      <button
        type="button"
        onClick={() => setLedgerExpanded(!ledgerExpanded)}
        style={{
          position: 'absolute',
          right: 16,
          bottom: 14,
          zIndex: 15,
          backgroundColor: 'rgba(15, 20, 30, 0.94)',
          border: `1px solid ${summary.counts.fail > 0 ? 'var(--status-critical)' : '#1e293b'}`,
          borderRadius: 10,
          padding: '7px 12px',
          color: '#f1f5f9',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 11,
          fontWeight: 600,
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        }}
      >
        {summary.counts.fail > 0 ? (
          <XCircle size={14} color="var(--status-critical)" />
        ) : summary.counts.warn > 0 ? (
          <AlertTriangle size={14} color="var(--status-warning)" />
        ) : (
          <CheckCircle2 size={14} color="var(--status-verified)" />
        )}
        <span className="mono">
          {summary.counts.fail} FAIL | {summary.counts.warn} WARN
        </span>
        <span style={{ color: '#64748b' }}>• Validation Ledger</span>
      </button>
    </div>
  );
};

function shadeHex(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + percent));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
  const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function drawGreenCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x + 7, y);
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x, y + 7);
  ctx.stroke();
  ctx.restore();
}

const toolbarPillBtn: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  padding: '4px 8px',
};

const toolbarStandaloneBtn: React.CSSProperties = {
  backgroundColor: 'rgba(15, 20, 30, 0.92)',
  border: '1px solid #1e293b',
  borderRadius: 10,
  padding: '7px 11px',
  color: '#cbd5e1',
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

const DockIconBtn: React.FC<{
  active: boolean;
  title: string;
  onClick: () => void;
  icon: React.ReactNode;
}> = ({ active, title, onClick, icon }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    style={{
      width: 32,
      height: 32,
      borderRadius: 8,
      border: active ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid transparent',
      backgroundColor: active ? 'rgba(56, 189, 248, 0.16)' : 'transparent',
      color: active ? '#38bdf8' : '#94a3b8',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    {icon}
  </button>
);
