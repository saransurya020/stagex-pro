import React, { useState } from 'react';
import {
  getAllCabinetProfiles,
  ColorBitDepth,
  DEFAULT_DISTRO_PROFILES,
  PROCESSOR_PROFILES,
  RefreshFrameRate,
  LedSurface,
} from '@riggrid/core';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Layers,
  Palette,
  Plus,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { PixelMapSkin, useProjectStore } from '../store/useProjectStore';

const COLOR_PRESETS = [
  { label: 'Royal Blue', primary: '#1d4ed8', secondary: '#2563eb' },
  { label: 'Cyan Tech', primary: '#0e7490', secondary: '#0891b2' },
  { label: 'Emerald Pro', primary: '#047857', secondary: '#059669' },
  { label: 'Violet Stage', primary: '#6d28d9', secondary: '#7c3aed' },
  { label: 'Stealth Dark', primary: '#1e293b', secondary: '#0f172a' },
];

export const PixelMapInspector: React.FC = () => {
  const {
    project,
    summary,
    selectedSurfaceId,
    pixelMapSettings,
    setSelectedSurfaceId,
    updateSurface,
    addSurface,
    updateProcessor,
    setDistroProfile,
    updatePixelMapSettings,
    autoRouteAll,
    autoBalanceAllPower,
  } = useProjectStore();

  const [collapsed, setCollapsed] = useState(false);
  const [openSection, setOpenSection] = useState<number>(1);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [editingTarget, setEditingTarget] = useState<string>('individual');
  const [templateSaved, setTemplateSaved] = useState(false);

  const surface = project.surfaces.find((s) => s.id === selectedSurfaceId) ?? project.surfaces[0];
  const surfSummary = summary.surfaces.find((s) => s.surfaceId === surface?.id);
  const proc = project.processors[0];
  const cabinetProfiles = getAllCabinetProfiles();

  const applySurfacePatch = (patch: Partial<LedSurface>) => {
    if (editingTarget === 'global') {
      project.surfaces.forEach((item) => updateSurface(item.id, patch));
    } else if (surface) {
      updateSurface(surface.id, patch);
    }
  };

  const handleCopySpecs = () => {
    if (!surface || !surfSummary) return;
    const text = `${surface.name}: ${surfSummary.resolutionW}x${surfSummary.resolutionH}px | ${surface.columns}x${surface.rows} cabs | ${surfSummary.totalWeightKg}kg | ${(surfSummary.powerMaxW / 1000).toFixed(2)}kW`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 1500);
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          zIndex: 20,
          backgroundColor: '#111622',
          border: '1px solid #1e293b',
          borderRadius: 10,
          padding: '8px 12px',
          color: '#f1f5f9',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 600,
          fontSize: 12,
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        }}
      >
        <Sliders size={14} color="#38bdf8" />
        LED Parameters
      </button>
    );
  }

  return (
    <aside
      style={{
        position: 'absolute',
        top: 14,
        left: 14,
        bottom: 14,
        width: 288,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none',
      }}
    >
      {/* Main Top Floating Card */}
      <div
        style={{
          pointerEvents: 'auto',
          backgroundColor: 'rgba(15, 20, 30, 0.94)',
          backdropFilter: 'blur(12px)',
          border: '1px solid #1e293b',
          borderRadius: 12,
          padding: 12,
          boxShadow: '0 12px 32px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                backgroundColor: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
              }}
            >
              <Sliders size={14} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13 }}>LED Parameters</div>
              <div style={{ fontSize: 10, color: '#64748b' }}>2D &amp; 3D Pixel Map Inspector</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              onClick={handleCopySpecs}
              style={miniBtnStyle}
              title="Copy surface specs"
            >
              <Copy size={11} />
              {copiedMsg ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              style={miniBtnStyle}
              title="Collapse Inspector"
            >
              TAB ^
            </button>
          </div>
        </div>

        {/* Editing Target */}
        <div>
          <div style={eyebrowStyle}>EDITING TARGET</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <select
              aria-label="Editing Target Surface"
              value={editingTarget === 'global' ? 'global' : surface?.id ?? ''}
              onChange={(e) => {
                if (e.target.value === 'global') setEditingTarget('global');
                else { setEditingTarget('individual'); setSelectedSurfaceId(e.target.value); }
              }}
              style={{ ...selectStyle, flex: 1 }}
            >
              <option value="global">Global Master (all screens)</option>
              {project.surfaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.columns}×{s.rows})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => addSurface()}
              style={{
                ...miniBtnStyle,
                padding: '0 8px',
                color: '#38bdf8',
                borderColor: 'rgba(56,189,248,0.35)',
              }}
              title="Add New LED Screen"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        {/* Active Template / Skin */}
        <div>
          <div style={eyebrowStyle}>ACTIVE TEMPLATE / SKIN</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <select
                aria-label="Active Pixel Map Skin"
                value={pixelMapSettings.skin}
                onChange={(e) => {
                  const skin = e.target.value as PixelMapSkin;
                  try {
                    const saved = localStorage.getItem(`riggrid_skin_${skin}`);
                    updatePixelMapSettings(saved ? { ...JSON.parse(saved), skin } : { skin });
                  } catch { updatePixelMapSettings({ skin }); }
                }}
                style={{ ...selectStyle, width: '100%', paddingLeft: 26 }}
              >
                <option value="full-technical">Full Technical</option>
                <option value="clean-grid">Clean Grid</option>
                <option value="signal-ports">Signal Ports</option>
                <option value="power-phases">Power Phases</option>
              </select>
              <Sparkles
                size={12}
                color="#38bdf8"
                style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <button type="button" onClick={() => setOpenSection(0)} style={{ ...miniBtnStyle, flex: 1, justifyContent: 'center' }}>Collapse All</button>
            <button type="button" onClick={() => { try { localStorage.setItem(`riggrid_skin_${pixelMapSettings.skin}`, JSON.stringify(pixelMapSettings)); setTemplateSaved(true); window.setTimeout(() => setTemplateSaved(false), 1500); } catch { setTemplateSaved(false); } }} style={{ ...miniBtnStyle, flex: 1, justifyContent: 'center', color: '#38bdf8' }}>{templateSaved ? 'Template Saved' : 'Save Template'}</button>
          </div>
        </div>
      </div>

      {/* Scrollable Accordion Cards */}
      <div
        style={{
          pointerEvents: 'auto',
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          paddingRight: 2,
        }}
      >
        {/* 1. LAYERS & GUIDES */}
        <AccordionCard
          title="1. LAYERS & GUIDES (ON / OFF)"
          icon={<Layers size={13} />}
          open={openSection === 1}
          onToggle={() => setOpenSection(openSection === 1 ? 0 : 1)}
        >
          <ToggleRow
            label="Center Axis & Edge Crosshairs (+)"
            checked={pixelMapSettings.showCenterAxis}
            onChange={(v) => updatePixelMapSettings({ showCenterAxis: v })}
          />
          <ToggleRow
            label="Calibration Circles & Crosshairs"
            checked={pixelMapSettings.showCalibrationCircles}
            onChange={(v) => updatePixelMapSettings({ showCalibrationCircles: v })}
          />
          <ToggleRow
            label="Measurement Guides"
            checked={pixelMapSettings.showMeasurementGuides}
            onChange={(v) => updatePixelMapSettings({ showMeasurementGuides: v })}
          />
          <ToggleRow
            label="Cabinet Numbers (01, 02...)"
            checked={pixelMapSettings.showCabinetNumbers}
            onChange={(v) => updatePixelMapSettings({ showCabinetNumbers: v })}
          />
          <ToggleRow
            label="Logo / Branding"
            checked={pixelMapSettings.showLogo}
            onChange={(v) => updatePixelMapSettings({ showLogo: v })}
          />
          <div style={{ display: 'flex', gap: 5, padding: '2px 0 5px 18px' }}>
            <label style={{ ...miniBtnStyle, cursor: 'pointer', color: '#38bdf8' }}>
              Upload PNG
              <input type="file" accept="image/png" hidden onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (file.type !== 'image/png' || file.size > 2_000_000) { event.target.value = ''; return; }
                const reader = new FileReader();
                reader.onload = () => updatePixelMapSettings({ logoDataUrl: typeof reader.result === 'string' ? reader.result : null });
                reader.readAsDataURL(file);
                event.target.value = '';
              }} />
            </label>
            {pixelMapSettings.logoDataUrl && <button type="button" onClick={() => updatePixelMapSettings({ logoDataUrl: null })} style={miniBtnStyle}>Remove Logo</button>}
          </div>
          <ToggleRow
            label="Area & Physical Size"
            checked={pixelMapSettings.showAreaTag}
            onChange={(v) => updatePixelMapSettings({ showAreaTag: v })}
          />
          <ToggleRow
            label="Pitch & Cabinet Tag"
            checked={pixelMapSettings.showPanelTag}
            onChange={(v) => updatePixelMapSettings({ showPanelTag: v })}
          />
          <ToggleRow
            label="Screen Name Text"
            checked={pixelMapSettings.showScreenName}
            onChange={(v) => updatePixelMapSettings({ showScreenName: v })}
          />
          <ToggleRow
            label="Pixel Resolution (W × H)"
            checked={pixelMapSettings.showResolution}
            onChange={(v) => updatePixelMapSettings({ showResolution: v })}
          />
          <ToggleRow
            label="Data Wiring Snakes"
            checked={pixelMapSettings.showDataWiring}
            onChange={(v) => updatePixelMapSettings({ showDataWiring: v })}
          />
        </AccordionCard>

        {/* 2. DIMENSIONS, CABINETS & RIGGING */}
        {surface && surfSummary && (
          <AccordionCard
            title="2. DIMENSIONS, CABINETS & RIGGING"
            icon={<Sliders size={13} />}
            open={openSection === 2}
            onToggle={() => setOpenSection(openSection === 2 ? 0 : 2)}
            rightHint={`${surface.columns}×${surface.rows}`}
          >
            <div style={{ display: 'grid', gap: 8 }}>
              <label style={fieldLabelStyle}>
                <span>Surface Name</span>
                <input
                  type="text"
                  value={surface.name}
                  onChange={(e) => applySurfacePatch({ name: e.target.value })}
                  style={selectStyle}
                />
              </label>
              <label style={fieldLabelStyle}>
                <span>Cabinet Hardware</span>
                <select
                  value={surface.cabinetProfileId}
                  onChange={(e) => applySurfacePatch({ cabinetProfileId: e.target.value })}
                  style={selectStyle}
                >
                  {cabinetProfiles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.isVerified ? '✓ ' : '⚠ '} {c.manufacturer} {c.model}
                    </option>
                  ))}
                </select>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <label style={fieldLabelStyle}>
                  <span>Cols (W)</span>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={surface.columns}
                    onChange={(e) =>
                      applySurfacePatch({ columns: Math.max(1, Number(e.target.value)) })
                    }
                    className="mono"
                    style={selectStyle}
                  />
                </label>
                <label style={fieldLabelStyle}>
                  <span>Rows (H)</span>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={surface.rows}
                    onChange={(e) =>
                      applySurfacePatch({ rows: Math.max(1, Number(e.target.value)) })
                    }
                    className="mono"
                    style={selectStyle}
                  />
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <label style={fieldLabelStyle}>
                  <span>Curve Arc (°)</span>
                  <input
                    type="number"
                    value={surface.curveTotalDeg}
                    onChange={(e) => applySurfacePatch({ curveTotalDeg: Number(e.target.value) })}
                    className="mono"
                    style={selectStyle}
                  />
                </label>
                <label style={fieldLabelStyle}>
                  <span>Rigging Points</span>
                  <input
                    type="number"
                    min={1}
                    value={surface.riggingPoints}
                    onChange={(e) =>
                      applySurfacePatch({ riggingPoints: Math.max(1, Number(e.target.value)) })
                    }
                    className="mono"
                    style={selectStyle}
                  />
                </label>
              </div>
              <div className="mono" style={{ fontSize: 10, color: '#94a3b8' }}>
                Weight: {surfSummary.totalWeightKg.toFixed(1)} kg • Point: {surfSummary.pointLoadKg.toFixed(1)} kg/pt
              </div>
            </div>
          </AccordionCard>
        )}

        {/* 3. SIGNAL, PROCESSOR & POWER */}
        <AccordionCard
          title="3. SIGNAL, PROCESSOR & POWER"
          icon={<Zap size={13} />}
          open={openSection === 3}
          onToggle={() => setOpenSection(openSection === 3 ? 0 : 3)}
          rightHint={`${summary.phaseImbalancePct}% imbal`}
        >
          {proc && (
            <div style={{ display: 'grid', gap: 8 }}>
              <select
                value={proc.profileId}
                onChange={(e) => updateProcessor(proc.id, { profileId: e.target.value })}
                style={selectStyle}
              >
                {PROCESSOR_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.manufacturer} {p.model}
                  </option>
                ))}
              </select>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <select
                  value={proc.bitDepth}
                  onChange={(e) =>
                    updateProcessor(proc.id, { bitDepth: Number(e.target.value) as ColorBitDepth })
                  }
                  className="mono"
                  style={selectStyle}
                >
                  <option value={8}>8-bit</option>
                  <option value={10}>10-bit</option>
                  <option value={12}>12-bit</option>
                </select>
                <select
                  value={proc.frameRate}
                  onChange={(e) =>
                    updateProcessor(proc.id, { frameRate: Number(e.target.value) as RefreshFrameRate })
                  }
                  className="mono"
                  style={selectStyle}
                >
                  <option value={50}>50 Hz</option>
                  <option value={60}>60 Hz</option>
                  <option value={120}>120 Hz</option>
                </select>
              </div>
              <select
                value={project.distro.id}
                onChange={(e) => setDistroProfile(e.target.value)}
                style={selectStyle}
              >
                {DEFAULT_DISTRO_PROFILES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" onClick={autoRouteAll} style={{ ...miniBtnStyle, flex: 1, justifyContent: 'center' }}>
                  Auto-Route Ports
                </button>
                <button type="button" onClick={autoBalanceAllPower} style={{ ...miniBtnStyle, flex: 1, justifyContent: 'center' }}>
                  Balance Phases
                </button>
              </div>
            </div>
          )}
        </AccordionCard>

        {/* 4. MULTI-COLOR, HUE & DARK */}
        <AccordionCard
          title="4. MULTI-COLOR, HUE & DARK"
          icon={<Palette size={13} />}
          open={openSection === 4}
          onToggle={() => setOpenSection(openSection === 4 ? 0 : 4)}
          rightDot={pixelMapSettings.secondaryHueHex}
        >
          <div style={{ display: 'grid', gap: 6 }}>
            {COLOR_PRESETS.map((preset) => {
              const active = pixelMapSettings.primaryHueHex === preset.primary;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    {
                      updatePixelMapSettings({
                        primaryHueHex: preset.primary,
                        secondaryHueHex: preset.secondary,
                      });
                      if (editingTarget === 'global') {
                        project.surfaces.forEach((item) => updateSurface(item.id, { baseColorHex: preset.primary }));
                      } else if (surface) {
                        updateSurface(surface.id, { baseColorHex: preset.primary });
                      }
                    }
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: `1px solid ${active ? '#38bdf8' : '#1e293b'}`,
                    backgroundColor: active ? 'rgba(56, 189, 248, 0.1)' : '#0b0e14',
                    color: '#f1f5f9',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  <span>{preset.label}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: preset.primary }} />
                    <span style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: preset.secondary }} />
                  </div>
                </button>
              );
            })}
          </div>
        </AccordionCard>
      </div>
    </aside>
  );
};

const AccordionCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  rightHint?: string;
  rightDot?: string;
  children: React.ReactNode;
}> = ({ title, icon, open, onToggle, rightHint, rightDot, children }) => (
  <div
    style={{
      backgroundColor: 'rgba(15, 20, 30, 0.94)',
      backdropFilter: 'blur(12px)',
      border: '1px solid #1e293b',
      borderRadius: 10,
      overflow: 'hidden',
    }}
  >
    <button
      type="button"
      onClick={onToggle}
      style={{
        width: '100%',
        padding: '9px 11px',
        background: 'transparent',
        border: 'none',
        color: '#e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.02em',
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <span style={{ color: '#94a3b8' }}>{icon}</span>
        {title}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {rightHint && (
          <span className="mono" style={{ fontSize: 10, color: '#94a3b8' }}>
            {rightHint}
          </span>
        )}
        {rightDot && (
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: rightDot,
              border: '1px solid rgba(255,255,255,0.4)',
            }}
          />
        )}
        {open ? <ChevronDown size={13} color="#64748b" /> : <ChevronRight size={13} color="#64748b" />}
      </span>
    </button>
    {open && (
      <div style={{ padding: '0 11px 11px 11px', borderTop: '1px solid #1e293b', paddingTop: 9 }}>
        {children}
      </div>
    )}
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '4px 0',
      fontSize: 11,
      color: checked ? '#f1f5f9' : '#94a3b8',
      cursor: 'pointer',
    }}
  >
    <span>{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      style={{ accentColor: '#38bdf8', cursor: 'pointer' }}
    />
  </label>
);

const eyebrowStyle: React.CSSProperties = {
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: '0.06em',
  color: '#64748b',
};

const selectStyle: React.CSSProperties = {
  backgroundColor: '#090d14',
  color: '#f1f5f9',
  border: '1px solid #1e293b',
  borderRadius: 6,
  padding: '6px 8px',
  fontSize: 11,
};

const fieldLabelStyle: React.CSSProperties = {
  display: 'grid',
  gap: 3,
  fontSize: 10,
  color: '#94a3b8',
};

const miniBtnStyle: React.CSSProperties = {
  backgroundColor: '#161e2e',
  color: '#cbd5e1',
  border: '1px solid #1e293b',
  borderRadius: 6,
  padding: '4px 7px',
  fontSize: 10,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
};
