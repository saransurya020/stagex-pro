import React, { useState } from 'react';
import { CabinetProfile } from '@riggrid/core';
import { Layers, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

export const MyPanelsModal: React.FC = () => {
  const {
    myPanelsOpen,
    setMyPanelsOpen,
    customCabinets,
    addCustomCabinet,
    removeCustomCabinet,
    project,
    editingSurfaceId,
    updateSurface,
  } = useProjectStore();

  const [name, setName] = useState('Custom Rental P2.6');
  const [pitch, setPitch] = useState<number | null>(null);
  const [widthCm, setWidthCm] = useState<number | null>(null);
  const [heightCm, setHeightCm] = useState<number | null>(null);
  const [pxW, setPxW] = useState<number | null>(null);
  const [pxH, setPxH] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [powerMaxW, setPowerMaxW] = useState<number | null>(null);
  const [maxCurveDeg, setMaxCurveDeg] = useState<number | null>(null);
  const [editingCabinetId, setEditingCabinetId] = useState<string | null>(null);

  if (!myPanelsOpen) return null;

  const handleSavePanel = () => {
    if (!pitch || !widthCm || !heightCm || !pxW || !pxH) return;
    const profile: CabinetProfile = {
      id: editingCabinetId ?? `custom-${Date.now()}`,
      manufacturer: 'User-Defined',
      model: name.trim() || 'Custom Panel',
      isVerified: false,
      widthMm: widthCm * 10,
      heightMm: heightCm * 10,
      pixelPitchMm: pitch,
      pixelsW: pxW,
      pixelsH: pxH,
      ...(weightKg !== null ? { weightKg } : {}),
      ...(powerMaxW !== null ? { powerMaxW } : {}),
      ...(maxCurveDeg !== null ? { minCurveDeg: -maxCurveDeg, maxCurveDeg } : {}),
    };
    addCustomCabinet(profile);
    if (editingSurfaceId) {
      updateSurface(editingSurfaceId, { cabinetProfileId: profile.id });
    }
    setMyPanelsOpen(false);
  };

  const editPanel = (profile: CabinetProfile) => {
    setEditingCabinetId(profile.id);
    setName(profile.model);
    setPitch(profile.pixelPitchMm);
    setWidthCm(profile.widthMm / 10);
    setHeightCm(profile.heightMm / 10);
    setPxW(profile.pixelsW);
    setPxH(profile.pixelsH);
    setWeightKg(profile.weightKg ?? null);
    setPowerMaxW(profile.powerMaxW ?? null);
    setMaxCurveDeg(profile.maxCurveDeg ?? null);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        backgroundColor: 'rgba(4, 7, 12, 0.85)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: 'min(780px, 95vw)',
          backgroundColor: '#0c111b',
          border: '1px solid #1e293b',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0,0,0,0.8)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Layers size={16} color="#10b981" />
            <span style={{ fontWeight: 700, fontSize: 15 }}>My Panels</span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 5,
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                color: '#10b981',
              }}
            >
              Custom Datasheet Library
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMyPanelsOpen(false)}
            style={{
              background: '#131a29',
              border: '1px solid #1e293b',
              borderRadius: 8,
              color: '#94a3b8',
              width: 28,
              height: 28,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={14} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: 360 }}>
          {/* Left Saved Panels */}
          <div
            style={{
              borderRight: '1px solid #1e293b',
              padding: 12,
              backgroundColor: '#090d14',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
              SAVED CUSTOM PANELS ({customCabinets.length})
            </div>
            {customCabinets.length === 0 ? (
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 8 }}>
                No custom panels yet. Create one on the right or pick a quick template.
              </div>
            ) : (
              customCabinets.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    backgroundColor: '#111724',
                    border: '1px solid #1e293b',
                    fontSize: 11,
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{c.model}</div>
                  <div className="mono" style={{ fontSize: 10, color: '#94a3b8' }}>
                    {c.pixelsW}×{c.pixelsH}px • {c.weightKg === undefined ? 'weight n/a' : `${c.weightKg}kg`} • {c.powerMaxW === undefined ? 'power n/a' : `${c.powerMaxW}W`}
                  </div>
                  <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
                    <button type="button" onClick={() => editPanel(c)} title="Edit custom panel" style={miniActionStyle}><Pencil size={11} /> Edit</button>
                    <button type="button" disabled={project.surfaces.some((surface) => surface.cabinetProfileId === c.id)} onClick={() => removeCustomCabinet(c.id)} title="Remove panel (available only when no display uses it)" style={{ ...miniActionStyle, color: '#fca5a5', opacity: project.surfaces.some((surface) => surface.cabinetProfileId === c.id) ? 0.45 : 1 }}><Trash2 size={11} /> Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right Form */}
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                PANEL SPECIFICATION ENTRY
              </div>
            </div>

            <label style={{ display: 'grid', gap: 4 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>YOUR PANEL NAME</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={inputStyle}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>PITCH (mm)</span>
                <input
                  type="number"
                  step={0.1}
                  value={pitch ?? ''}
                  onChange={(e) => setPitch(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>WIDTH (cm)</span>
                <input
                  type="number"
                  value={widthCm ?? ''}
                  onChange={(e) => setWidthCm(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>HEIGHT (cm)</span>
                <input
                  type="number"
                  value={heightCm ?? ''}
                  onChange={(e) => setHeightCm(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>PIXELS W</span>
                <input
                  type="number"
                  value={pxW ?? ''}
                  onChange={(e) => setPxW(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>PIXELS H</span>
                <input
                  type="number"
                  value={pxH ?? ''}
                  onChange={(e) => setPxH(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>WEIGHT (kg, optional)</span>
                <input
                  type="number"
                  step={0.1}
                  value={weightKg ?? ''}
                  onChange={(e) => setWeightKg(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>MAX POWER (W, optional)</span>
                <input
                  type="number"
                  value={powerMaxW ?? ''}
                  onChange={(e) => setPowerMaxW(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>MAX CURVE (±°)</span>
                <input
                  type="number"
                  value={maxCurveDeg ?? ''}
                  onChange={(e) => setMaxCurveDeg(e.target.value === '' ? null : Number(e.target.value))}
                  className="mono"
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 'auto' }}>
              <button
                type="button"
                onClick={() => setMyPanelsOpen(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #1e293b',
                  backgroundColor: '#131a29',
                  color: '#cbd5e1',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePanel}
                disabled={!pitch || !widthCm || !heightCm || !pxW || !pxH}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: '#10b981',
                  color: '#080b10',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Plus size={14} /> {editingCabinetId ? 'Update Panel' : 'Save Panel'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  backgroundColor: '#090d14',
  color: '#f8fafc',
  border: '1px solid #1e293b',
  borderRadius: 8,
  padding: '7px 10px',
  fontSize: 12,
};

const miniActionStyle: React.CSSProperties = {
  border: '1px solid #263347', background: '#0b1019', color: '#7dd3fc',
  borderRadius: 5, padding: '3px 6px', fontSize: 10, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', gap: 4,
};
