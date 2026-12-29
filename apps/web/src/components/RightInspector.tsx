import React from 'react';
import {
  getAllCabinetProfiles,
  ColorBitDepth,
  DEFAULT_DISTRO_PROFILES,
  PROCESSOR_PROFILES,
  RefreshFrameRate,
} from '@riggrid/core';
import { FunctionSquare, X } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

export const RightInspector: React.FC = () => {
  const cabinetProfiles = getAllCabinetProfiles();
  const {
    project,
    summary,
    selectedSurfaceId,
    activeFormulaTrace,
    setActiveFormulaTrace,
    updateSurface,
    updateProcessor,
    setDistroProfile,
  } = useProjectStore();

  const surface = project.surfaces.find((s) => s.id === selectedSurfaceId);
  const surfSummary = summary.surfaces.find((s) => s.surfaceId === selectedSurfaceId);
  const proc = project.processors[0];

  return (
    <aside
      style={{
        width: 330,
        backgroundColor: 'var(--bg-panel)',
        borderLeft: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        overflowY: 'auto',
      }}
    >
      {/* Active Formula Trace Inspector Popover */}
      {activeFormulaTrace && (
        <div
          style={{
            margin: 10,
            padding: 10,
            borderRadius: 6,
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--accent-engineering)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent-engineering)' }}>
              ƒx {activeFormulaTrace.label}
            </span>
            <button
              type="button"
              onClick={() => setActiveFormulaTrace(null)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={14} />
            </button>
          </div>
          <div className="mono" style={{ fontSize: 11, marginTop: 6, padding: 6, backgroundColor: 'var(--bg-canvas)', borderRadius: 4 }}>
            {activeFormulaTrace.formula}
          </div>
          <div className="mono" style={{ fontSize: 11, marginTop: 6, color: 'var(--text-secondary)' }}>
            Result: <strong style={{ color: 'var(--text-primary)' }}>{activeFormulaTrace.result} {activeFormulaTrace.unit}</strong>
          </div>
          <div style={{ fontSize: 11, marginTop: 6, color: 'var(--text-secondary)' }}>
            {Object.entries(activeFormulaTrace.inputs).map(([k, v]) => (
              <div key={k} className="mono" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{k}:</span>
                <span>{String(v)}</span>
              </div>
            ))}
          </div>
          {activeFormulaTrace.assumptions.length > 0 && (
            <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: 10, color: 'var(--text-secondary)' }}>
              {activeFormulaTrace.assumptions.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Selected Surface Properties */}
      {surface && surfSummary && (
        <div style={{ padding: 12, borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
            SURFACE ENGINEERING — {surface.name.toUpperCase()}
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            <label style={{ display: 'grid', gap: 3 }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Cabinet Profile</span>
              <select
                value={surface.cabinetProfileId}
                onChange={(e) => updateSurface(surface.id, { cabinetProfileId: e.target.value })}
                style={inputStyle}
              >
                {cabinetProfiles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.isVerified ? '✓ ' : '⚠ '} {c.manufacturer} {c.model}
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Columns</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={surface.columns}
                  onChange={(e) => updateSurface(surface.id, { columns: Math.max(1, Number(e.target.value)) })}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Rows</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={surface.rows}
                  onChange={(e) => updateSurface(surface.id, { rows: Math.max(1, Number(e.target.value)) })}
                  className="mono"
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Curve Arc (°)</span>
                <input
                  type="number"
                  value={surface.curveTotalDeg}
                  onChange={(e) => updateSurface(surface.id, { curveTotalDeg: Number(e.target.value) })}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Rigging Points</span>
                <input
                  type="number"
                  min={1}
                  value={surface.riggingPoints}
                  onChange={(e) => updateSurface(surface.id, { riggingPoints: Math.max(1, Number(e.target.value)) })}
                  className="mono"
                  style={inputStyle}
                />
              </label>
            </div>

            {/* Auditable Telemetry Rows */}
            <div style={{ backgroundColor: 'var(--bg-elevated)', padding: 8, borderRadius: 4, display: 'grid', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Resolution</span>
                <span className="mono">{surfSummary.resolutionW} × {surfSummary.resolutionH} px</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Inter-Cab Angle</span>
                <button
                  type="button"
                  onClick={() => setActiveFormulaTrace(surfSummary.traces[0] ?? null)}
                  className="mono"
                  style={fxButtonStyle}
                  title="Inspect Formula"
                >
                  {surfSummary.interCabinetAngleDeg}° <FunctionSquare size={11} />
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Static Weight</span>
                <button
                  type="button"
                  onClick={() => setActiveFormulaTrace(surfSummary.traces[1] ?? null)}
                  className="mono"
                  style={fxButtonStyle}
                  title="Inspect Formula"
                >
                  {surfSummary.totalWeightKg.toFixed(1)} kg <FunctionSquare size={11} />
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Point Load</span>
                <span className="mono">{surfSummary.pointLoadKg.toFixed(1)} kg / pt</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Processor & Signal Parameters */}
      {proc && (
        <div style={{ padding: 12, borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
            SIGNAL PROCESSOR
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            <select
              value={proc.profileId}
              onChange={(e) => updateProcessor(proc.id, { profileId: e.target.value })}
              style={inputStyle}
            >
              {PROCESSOR_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isVerified ? '✓ ' : '⚠ '} {p.manufacturer} {p.model}
                </option>
              ))}
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Bit Depth</span>
                <select
                  value={proc.bitDepth}
                  onChange={(e) => updateProcessor(proc.id, { bitDepth: Number(e.target.value) as ColorBitDepth })}
                  className="mono"
                  style={inputStyle}
                >
                  <option value={8}>8-bit</option>
                  <option value={10}>10-bit (0.5×)</option>
                  <option value={12}>12-bit (0.5×)</option>
                </select>
              </label>
              <label style={{ display: 'grid', gap: 3 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Frame Rate</span>
                <select
                  value={proc.frameRate}
                  onChange={(e) => updateProcessor(proc.id, { frameRate: Number(e.target.value) as RefreshFrameRate })}
                  className="mono"
                  style={inputStyle}
                >
                  <option value={50}>50 Hz</option>
                  <option value={60}>60 Hz</option>
                  <option value={120}>120 Hz (0.5×)</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* 3-Phase Power Balancer */}
      <div style={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
            3-PHASE POWER ({summary.phaseImbalancePct}% IMBAL)
          </span>
        </div>
        <select
          value={project.distro.id}
          onChange={(e) => setDistroProfile(e.target.value)}
          style={{ ...inputStyle, width: '100%', marginBottom: 10 }}
        >
          {DEFAULT_DISTRO_PROFILES.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>

        <div style={{ display: 'grid', gap: 8 }}>
          {summary.phases.map((p) => {
            const color =
              p.phase === 'L1'
                ? 'var(--phase-l1)'
                : p.phase === 'L2'
                  ? 'var(--phase-l2)'
                  : 'var(--phase-l3)';
            return (
              <div key={p.phase} style={{ fontSize: 11 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span className="mono" style={{ fontWeight: 700, color }}>
                    {p.phase} ({p.circuitCount} ckt)
                  </span>
                  <span className="mono">
                    {p.maxAmps.toFixed(1)}A / {project.distro.breakerAmpsPerPhase}A ({p.utilizationPct}%)
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: 'var(--bg-elevated)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, p.utilizationPct)}%`,
                      height: '100%',
                      backgroundColor: p.utilizationPct > 100 ? 'var(--status-critical)' : color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

const inputStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-elevated)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 4,
  padding: '4px 8px',
  fontSize: 12,
};

const fxButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--accent-engineering)',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: 0,
  fontSize: 11,
};
