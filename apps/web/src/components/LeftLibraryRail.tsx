import React from 'react';
import { CABINET_PROFILES, PROCESSOR_PROFILES } from '@riggrid/core';
import { Cpu, Layers, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

export const LeftLibraryRail: React.FC = () => {
  const {
    project,
    summary,
    selectedSurfaceId,
    leftRailTab: tab,
    setLeftRailTab: setTab,
    setSelectedSurfaceId,
    addSurface,
    removeSurface,
    autoRouteAll,
    autoBalanceAllPower,
  } = useProjectStore();

  return (
    <aside
      style={{
        width: 260,
        backgroundColor: 'var(--bg-panel)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
      }}
    >
      {/* Tabs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => setTab('surfaces')}
          style={{
            padding: '8px',
            border: 'none',
            backgroundColor: tab === 'surfaces' ? 'var(--bg-elevated)' : 'transparent',
            color: tab === 'surfaces' ? 'var(--accent-engineering)' : 'var(--text-secondary)',
            fontWeight: 600,
            fontSize: 11,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Layers size={13} />
          PROJECT TREE
        </button>
        <button
          type="button"
          onClick={() => setTab('hardware')}
          style={{
            padding: '8px',
            border: 'none',
            backgroundColor: tab === 'hardware' ? 'var(--bg-elevated)' : 'transparent',
            color: tab === 'hardware' ? 'var(--accent-engineering)' : 'var(--text-secondary)',
            fontWeight: 600,
            fontSize: 11,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Cpu size={13} />
          GEAR SPECS
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 10 }}>
        {tab === 'surfaces' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                LED SURFACES ({project.surfaces.length})
              </span>
              <button
                type="button"
                onClick={() => addSurface()}
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--accent-engineering)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 4,
                  padding: '3px 7px',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Plus size={12} /> Add
              </button>
            </div>

            {project.surfaces.map((surf) => {
              const surfSum = summary.surfaces.find((s) => s.surfaceId === surf.id);
              const isSelected = selectedSurfaceId === surf.id;
              return (
                <div
                  key={surf.id}
                  onClick={() => setSelectedSurfaceId(surf.id)}
                  style={{
                    padding: 8,
                    borderRadius: 4,
                    border: `1px solid ${isSelected ? 'var(--accent-engineering)' : 'var(--border-subtle)'}`,
                    backgroundColor: isSelected ? 'rgba(56, 189, 248, 0.08)' : 'var(--bg-elevated)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>{surf.name}</span>
                    {project.surfaces.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSurface(surf.id);
                        }}
                        title="Remove Surface"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          padding: 2,
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                    {surf.columns}×{surf.rows} ({surfSum?.resolutionW}×{surfSum?.resolutionH}px)
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {surfSum?.totalWeightKg.toFixed(1)} kg • {(surfSum ? surfSum.powerMaxW / 1000 : 0).toFixed(2)} kW
                  </div>
                </div>
              );
            })}

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                SYSTEM AUTOMATION
              </span>
              <button
                type="button"
                onClick={autoRouteAll}
                style={{
                  padding: '6px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                Auto-Route Data Ports (Snake)
              </button>
              <button
                type="button"
                onClick={autoBalanceAllPower}
                style={{
                  padding: '6px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                Auto-Balance 3-Phase Power
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
              CABINET PROFILES
            </span>
            {CABINET_PROFILES.map((cab) => (
              <div
                key={cab.id}
                style={{
                  padding: 8,
                  borderRadius: 4,
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 11 }}>{cab.manufacturer}</span>
                  {cab.isVerified ? (
                    <span style={{ fontSize: 10, color: 'var(--status-verified)', display: 'flex', alignItems: 'center', gap: 2 }}>
                      <ShieldCheck size={11} /> VERIFIED
                    </span>
                  ) : (
                    <span style={{ fontSize: 10, color: 'var(--status-warning)' }}>CONCEPT</span>
                  )}
                </div>
                <div style={{ fontSize: 12, marginTop: 2 }}>{cab.model}</div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {cab.pixelsW}×{cab.pixelsH}px • {cab.weightKg === undefined ? 'weight n/a' : `${cab.weightKg}kg`} • {cab.powerMaxW === undefined ? 'power n/a' : `${cab.powerMaxW}W max`}
                </div>
                <button
                  type="button"
                  onClick={() => addSurface(cab.id)}
                  style={{
                    marginTop: 6,
                    width: '100%',
                    padding: '4px',
                    fontSize: 11,
                    backgroundColor: 'transparent',
                    color: 'var(--accent-engineering)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 3,
                    cursor: 'pointer',
                  }}
                >
                  + Place 8×4 Wall
                </button>
              </div>
            ))}

            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 6 }}>
              PROCESSOR PROFILES
            </span>
            {PROCESSOR_PROFILES.map((proc) => (
              <div
                key={proc.id}
                style={{
                  padding: 8,
                  borderRadius: 4,
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600, fontSize: 11 }}>{proc.manufacturer}</span>
                  <span style={{ fontSize: 10, color: proc.isVerified ? 'var(--status-verified)' : 'var(--status-warning)' }}>
                    {proc.isVerified ? 'VERIFIED' : 'CONCEPT'}
                  </span>
                </div>
                <div style={{ fontSize: 12 }}>{proc.model}</div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {proc.ethernetPortCount} ports • {(proc.maxPixelsPerPort8Bit60Hz / 1000).toFixed(0)}k px/port
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
