import React, { useState } from 'react';
import {
  Box,
  Cable,
  FolderOpen,
  Grid3X3,
  Package,
  Plus,
  Rocket,
  Save,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { BrandLogo } from './BrandLogo';

export const TopCommandBar: React.FC = () => {
  const {
    project,
    summary,
    activeView,
    leftRailTab,
    lastSavedAt,
    setMode,
    setActiveView,
    setLeftRailTab,
    addSurface,
    saveProjectLocal,
    loadProjectLocal,
    setExportModalOpen,
    savedProjects,
    createProject,
    loadProjectById,
    renameProject,
    duplicateProject,
    deleteProject,
  } = useProjectStore();
  const [projectsOpen, setProjectsOpen] = useState(false);

  const { fail, warn } = summary.counts;

  return (
    <header
      style={{
        height: 56,
        backgroundColor: '#080b10',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 10px',
        gap: 8,
        flexShrink: 0,
        overflowX: 'auto',
      }}
    >
      <BrandLogo
        variant="primary"
        height={38}
        onClick={(event) => { event.preventDefault(); setActiveView('2d-blueprint'); }}
      />
      {/* Left: Studio Switcher Pill Bar */}
      <nav
        aria-label="Primary Studio Switcher"
        style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: '#0e131d',
          border: '1px solid #1e293b',
          borderRadius: 12,
          padding: 3,
          gap: 2,
          flexShrink: 0,
        }}
      >
        <StudioTab
          active={activeView === '2d-blueprint'}
          icon={<Grid3X3 size={16} />}
          eyebrow="LED MAPPING"
          title="2D Pixel Map"
          onClick={() => setActiveView('2d-blueprint')}
        />
        <Divider />
        <StudioTab
          active={activeView === '3d-twin'}
          icon={<Box size={16} />}
          eyebrow="STAGE VIEW"
          title="3D Stage"
          onClick={() => setActiveView('3d-twin')}
        />
        <Divider />
        <StudioTab
          active={activeView === 'signal-power'}
          icon={<Cable size={16} />}
          eyebrow="SIGNAL & PORTS"
          title="Data Routing"
          onClick={() => setActiveView('signal-power')}
        />
        <Divider />
        <StudioTab
          active={false}
          icon={<Rocket size={16} />}
          eyebrow="DELIVER"
          title="Export & Share"
          onClick={() => setExportModalOpen(true)}
        />
      </nav>

      {/* Right: Project Actions, Inventory, Power & Mode/Validation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {/* + | Projects | Save Pill */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#0e131d',
            border: '1px solid #1e293b',
            borderRadius: 10,
            padding: '4px 6px',
            gap: 4,
          }}
        >
          <button type="button" onClick={() => setProjectsOpen((open) => !open)} title="Project management" style={textActionBtnStyle}><FolderOpen size={14} /><span>Projects</span></button>
          {projectsOpen && <div style={{ position: 'absolute', top: 'calc(100% + 9px)', right: 0, zIndex: 30, width: 285, maxHeight: 410, overflowY: 'auto', padding: 9, border: '1px solid #2a3442', borderRadius: 10, background: '#111820', boxShadow: '0 18px 44px rgba(0,0,0,.55)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 4px 8px', fontSize: 11, fontWeight: 800, letterSpacing: 1, color: '#89939f' }}><span>PROJECTS</span><span style={{ display: 'flex', gap: 4 }}><button type="button" onClick={() => { createProject(); setProjectsOpen(false); }} style={miniAction}>＋ New</button><button type="button" onClick={renameProject} style={miniAction}>Rename</button><button type="button" onClick={duplicateProject} style={miniAction}>Copy</button></span></div>
            {savedProjects.map((saved) => <div key={saved.id} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: 5, borderTop: '1px solid #202a35' }}>
              <button type="button" onClick={() => { loadProjectById(saved.id); setProjectsOpen(false); }} style={{ flex: 1, minWidth: 0, textAlign: 'left', border: 0, background: 'transparent', color: saved.id === project.id ? '#00e6a0' : '#e5eaf1', cursor: 'pointer', padding: 5 }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 650 }}>{saved.name}</span><small style={{ color: '#89939f' }}>{new Date(saved.updatedAt).toLocaleString()}</small></button>
              <button type="button" title="Delete this saved project" onClick={() => deleteProject(saved.id)} style={{ ...miniAction, color: '#fb7185' }}>×</button>
            </div>)}
            {!savedProjects.length && <div style={{ color: '#89939f', padding: 8, fontSize: 11 }}>Save a project to add it here.</div>}
          </div>}
          <button
            type="button"
            onClick={() => addSurface()}
            title="Add LED Surface"
            style={iconActionBtnStyle}
          >
            <Plus size={15} />
          </button>
          <Divider />
          <button
            type="button"
            onClick={loadProjectLocal}
            title="Load the locally saved project"
            style={{
              ...textActionBtnStyle,
              color: leftRailTab === 'surfaces' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <FolderOpen size={14} />
            <span>Load</span>
          </button>
          <button
            type="button"
            onClick={saveProjectLocal}
            title={lastSavedAt ? `Last saved at ${lastSavedAt}` : 'Save project locally'}
            style={textActionBtnStyle}
          >
            <Save size={14} />
            <span>{lastSavedAt ? 'Saved' : 'Save'}</span>
          </button>
        </div>

        {/* Inventory Button */}
        <button
          type="button"
          onClick={() => setLeftRailTab('hardware')}
          style={{
            ...pillButtonStyle,
            borderColor: leftRailTab === 'hardware' ? '#38bdf8' : '#1e293b',
            color: leftRailTab === 'hardware' ? '#38bdf8' : 'var(--text-primary)',
          }}
        >
          <Package size={14} />
          <span>Inventory</span>
        </button>

        {/* Power Button */}
        <button
          type="button"
          onClick={() => setActiveView('signal-power')}
          style={{
            ...pillButtonStyle,
            borderColor: fail > 0 ? 'var(--status-critical)' : '#1e293b',
          }}
        >
          <Zap size={14} color={fail > 0 ? 'var(--status-critical)' : '#38bdf8'} />
          <span>Power</span>
          <span
            className="mono"
            style={{
              fontSize: 10,
              padding: '1px 5px',
              borderRadius: 4,
              backgroundColor:
                fail > 0
                  ? 'rgba(239, 68, 68, 0.2)'
                  : warn > 0
                    ? 'rgba(245, 158, 11, 0.2)'
                    : 'rgba(16, 185, 129, 0.2)',
              color:
                fail > 0
                  ? 'var(--status-critical)'
                  : warn > 0
                    ? 'var(--status-warning)'
                    : 'var(--status-verified)',
            }}
          >
            {fail > 0 ? `${fail} FAIL` : `${(summary.totalPowerMaxW / 1000).toFixed(1)}kW`}
          </span>
        </button>

        {/* Compact Verified / Conceptual Toggle */}
        <button
          type="button"
          onClick={() => setMode(project.mode === 'verified' ? 'conceptual' : 'verified')}
          title="Toggle Verified Engineering vs Conceptual Estimate Mode"
          style={{
            ...pillButtonStyle,
            padding: '7px 10px',
            borderColor:
              project.mode === 'verified' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.45)',
            color:
              project.mode === 'verified' ? 'var(--status-verified)' : 'var(--status-warning)',
            fontSize: 11,
          }}
        >
          <ShieldCheck size={13} />
          <span>{project.mode === 'verified' ? 'VERIFIED' : 'CONCEPT'}</span>
        </button>
      </div>
    </header>
  );
};

const StudioTab: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  onClick: () => void;
}> = ({ active, icon, eyebrow, title, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: 9,
      padding: '5px 12px',
      borderRadius: 9,
      border: active ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid transparent',
      background: active
        ? 'linear-gradient(180deg, rgba(56, 189, 248, 0.14) 0%, rgba(14, 19, 29, 0.9) 100%)'
        : 'transparent',
      cursor: 'pointer',
      textAlign: 'left',
      color: 'var(--text-primary)',
    }}
  >
    <div
      style={{
        width: 28,
        height: 28,
        borderRadius: 7,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? '#38bdf8' : '#161e2e',
        color: active ? '#080b10' : '#94a3b8',
        boxShadow: active ? '0 0 12px rgba(56, 189, 248, 0.45)' : 'none',
        flexShrink: 0,
      }}
    >
      {icon}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
      <span
        style={{
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: '0.06em',
          color: active ? '#38bdf8' : '#64748b',
        }}
      >
        {eyebrow}
      </span>
      <span
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: active ? '#f8fafc' : '#cbd5e1',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </span>
    </div>
    {active && (
      <span
        style={{
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: -1,
          height: 2,
          borderRadius: 2,
          backgroundColor: '#38bdf8',
          boxShadow: '0 0 8px #38bdf8',
        }}
      />
    )}
  </button>
);

const Divider: React.FC = () => (
  <div style={{ width: 1, height: 22, backgroundColor: '#1e293b', margin: '0 2px' }} />
);

const iconActionBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
  padding: '4px 6px',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

const textActionBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-primary)',
  cursor: 'pointer',
  padding: '4px 8px',
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  fontSize: 12,
  fontWeight: 600,
  borderRadius: 6,
};

const miniAction: React.CSSProperties = { border: '1px solid #303a47', borderRadius: 5, padding: '4px 5px', background: '#19222d', color: '#c9d2dd', cursor: 'pointer', fontSize: 9 };

const pillButtonStyle: React.CSSProperties = {
  backgroundColor: '#0e131d',
  border: '1px solid #1e293b',
  borderRadius: 10,
  padding: '7px 11px',
  color: 'var(--text-primary)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 12,
  fontWeight: 600,
};
