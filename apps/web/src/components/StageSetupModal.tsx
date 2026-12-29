import React from 'react';
import { StageBuildConfig } from '../store/useProjectStore';

interface StageSetupModalProps {
  config: StageBuildConfig;
  onChange: (patch: Partial<StageBuildConfig>) => void;
  onCancel: () => void;
  onApply: () => void;
}

export const StageSetupModal: React.FC<StageSetupModalProps> = ({ config, onChange, onCancel, onApply }) => {
  const centerWidth = config.centerBays * config.scaffoldModuleM;
  const centerHeight = config.centerLevels * config.scaffoldModuleM;
  const centerDepth = config.centerDepthBays * config.scaffoldModuleM;
  const paWidth = config.paEnabled ? config.paBays * config.scaffoldModuleM : 0;
  const paHeight = config.paEnabled ? config.paLevels * config.scaffoldModuleM : 0;
  const totalWidth = centerWidth + paWidth * 2;
  const totalHeight = Math.max(centerHeight, paHeight);
  const deckWidth = config.deckColumns * config.deckModuleWidthM;
  const deckDepth = config.deckRows * config.deckModuleDepthM;
  const maxWidth = Math.max(totalWidth, deckWidth, 1);
  const frontScale = 340 / maxWidth;
  const frontX = (460 - totalWidth * frontScale) / 2;
  const roofPeak = config.structureStyle === 'roof-box' ? 20 : 0;

  const numberField = (label: string, value: number, onValue: (value: number) => void, min = 1, max = 40, step = 1) => (
    <label style={fieldStyle}>
      <span>{label}</span>
      <input type="number" min={min} max={max} step={step} value={value} onChange={(event) => onValue(Math.min(max, Math.max(min, Number(event.target.value) || min)))} style={inputStyle} />
    </label>
  );
  const choice = <T extends string>(label: string, value: T, options: Array<{ value: T; label: string }>, onValue: (value: T) => void) => (
    <label style={fieldStyle}>
      <span>{label}</span>
      <select value={value} onChange={(event) => onValue(event.target.value as T)} style={inputStyle}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
    </label>
  );
  const segmented = <T extends string>(label: string, value: T, options: Array<{ value: T; label: string }>, onValue: (value: T) => void) => (
    <div style={{ display: 'grid', gap: 6 }}>
      <span style={smallLabel}>{label}</span>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, gap: 5 }}>
        {options.map((option) => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onValue(option.value)} style={{ ...choiceButton, ...(value === option.value ? choiceActive : {}) }}>{option.label}</button>)}
      </div>
    </div>
  );
  const toggle = (label: string, checked: boolean, onChangeValue: (value: boolean) => void, detail?: string) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px', border: '1px solid #29323d', borderRadius: 8, background: '#10151c', cursor: 'pointer' }}>
      <input type="checkbox" checked={checked} onChange={(event) => onChangeValue(event.target.checked)} />
      <span style={{ color: '#e1e8f1', fontSize: 11, fontWeight: 700 }}>{label}{detail && <small style={{ display: 'block', marginTop: 3, color: '#8793a2', fontWeight: 450 }}>{detail}</small>}</span>
    </label>
  );

  return <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }} style={{ position: 'fixed', zIndex: 100, inset: 0, display: 'grid', placeItems: 'center', padding: 18, background: 'rgba(2,5,10,.76)', backdropFilter: 'blur(8px)' }}>
    <section role="dialog" aria-modal="true" aria-labelledby="stage-setup-title" style={{ width: 'min(1480px, 98vw)', height: 'min(920px, 94vh)', display: 'grid', gridTemplateRows: 'auto minmax(0,1fr) auto', overflow: 'hidden', border: '1px solid #303946', borderRadius: 16, background: '#0a0e14', color: '#edf3f8', boxShadow: '0 28px 90px rgba(0,0,0,.62)' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 18px', borderBottom: '1px solid #252e38', background: 'linear-gradient(90deg,#101821,#0b1017)' }}>
        <div><div id="stage-setup-title" style={{ fontSize: 15, fontWeight: 800 }}>Stage Structure & Side PA Wings</div><div style={{ marginTop: 4, color: '#8694a4', fontSize: 10 }}>Edit dimensions in meters · preview updates live · changes apply only when you press Done</div></div>
        <span style={{ padding: '5px 9px', border: '1px solid #1c6559', borderRadius: 20, color: '#4de0c3', background: '#0d2825', fontSize: 9, fontWeight: 750 }}>ZONE 1 · LAYHER</span>
      </header>
      <div style={{ minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0,1.25fr) minmax(360px,.9fr)' }}>
        <div style={{ minHeight: 0, overflowY: 'auto', padding: 16, display: 'grid', alignContent: 'start', gap: 11 }}>
          <div style={sectionStyle}>
            <h3 style={headingStyle}>Scaffold system</h3>
            {choice('Module size', String(config.scaffoldModuleM), [
              { value: '2.07', label: '2.07 × 2.07 m · Layher' }, { value: '2', label: '2.00 × 2.00 m · Standard' }, { value: '1', label: '1.00 × 1.00 m · Custom' },
            ], (value) => onChange({ scaffoldModuleM: Number(value) }))}
          </div>

          <div style={sectionStyle}>
            <h3 style={headingStyle}>Stage structure</h3>
            {segmented('Structure type', config.structureStyle, [
              { value: 'roof-box', label: '⌂  Roof + Box' }, { value: 'box-no-roof', label: '▱  Box (No Roof)' }, { value: 'layher-wall', label: '▦  Layher Wall' },
            ], (value) => onChange({ structureStyle: value }))}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 9, marginTop: 11 }}>
              {numberField('Center width · bays', config.centerBays, (centerBays) => onChange({ centerBays }))}
              {numberField('Center height · levels', config.centerLevels, (centerLevels) => onChange({ centerLevels }))}
              {numberField('Center depth · bays', config.centerDepthBays, (centerDepthBays) => onChange({ centerDepthBays }))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 8 }}>
              <Metric label="Width" value={centerWidth} /> <Metric label="Height" value={centerHeight} /> <Metric label="Depth" value={centerDepth} />
            </div>
            <div style={{ marginTop: 11, paddingTop: 10, borderTop: '1px solid #26313c' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <h3 style={{ ...headingStyle, margin: 0 }}>PA wings</h3>
                {toggle('Include side PA wings', config.paEnabled, (paEnabled) => onChange({ paEnabled }))}
              </div>
              {config.paEnabled && <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 9 }}>
                  {numberField('Wing width · bays', config.paBays, (paBays) => onChange({ paBays }))}
                  {numberField('Wing height · levels', config.paLevels, (paLevels) => onChange({ paLevels }))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}><Metric label="Each wing width" value={paWidth} /><Metric label="Each wing height" value={paHeight} /></div>
              </>}
            </div>
            <div style={{ marginTop: 10 }}>{segmented('Roof / load profile', config.roofClass, [
              { value: 'class-b', label: 'Class B · 12 m' }, { value: 'class-a', label: 'Class A · 16.6 m' }, { value: 'festival', label: 'Festival · 21 m' },
            ], (value) => onChange({ roofClass: value }))}</div>
          </div>

          <div style={sectionStyle}>
            <h3 style={headingStyle}>Main stage platform & catwalk</h3>
            {segmented('Deck outline', config.deckShape, [
              { value: 'rect', label: '▭  Rect. Base Only' }, { value: 'apron', label: 'D + 180° Front Apron' }, { value: 'round', label: 'O + 360° Round / Lollipop' },
            ], (value) => onChange({ deckShape: value }))}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginTop: 10 }}>
              {choice('Deck module width', String(config.deckModuleWidthM), [{ value: '2', label: '2.00 m' }, { value: '1', label: '1.00 m' }], (value) => onChange({ deckModuleWidthM: Number(value) }))}
              {numberField('Deck columns', config.deckColumns, (deckColumns) => onChange({ deckColumns }), 1, 30)}
              {numberField('Deck rows', config.deckRows, (deckRows) => onChange({ deckRows }), 1, 40)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 9 }}>
              {choice('Deck module depth', String(config.deckModuleDepthM), [{ value: '1', label: '1.00 m' }, { value: '2', label: '2.00 m' }], (value) => onChange({ deckModuleDepthM: Number(value) }))}
              {numberField('Deck height · m', config.deckHeightM, (deckHeightM) => onChange({ deckHeightM }), .2, 8, .1)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 8 }}><Metric label="Deck width" value={deckWidth} /><Metric label="Deck depth" value={deckDepth} /><Metric label="Deck count" value={config.deckColumns * config.deckRows} suffix=" modules" /></div>
            <div style={{ marginTop: 10 }}>{choice('Front extension / catwalk / B-stage', config.extension, [
              { value: 'none', label: 'No Catwalk / No B-Stage' }, { value: 'front-apron', label: 'Front Apron · 180°' }, { value: 'catwalk', label: 'Center Catwalk' }, { value: 'round-b-stage', label: 'Round B-Stage' },
            ], (value) => onChange({ extension: value }))}</div>
          </div>

          <div style={sectionStyle}>
            <h3 style={headingStyle}>Venue options</h3>
            {toggle('Add audience', config.audienceEnabled, (audienceEnabled) => onChange({ audienceEnabled }), 'Optional · disabled by default')}
            {config.audienceEnabled && <div style={{ marginTop: 8 }}>{choice('Audience type', config.audienceType, [{ value: 'Standing Crowd (Festival)', label: 'Standing crowd · Festival' }, { value: 'Seated Crowd (Theatre)', label: 'Seated crowd · Theatre' }], (audienceType) => onChange({ audienceType }))}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 8 }}>
              {choice('FOH / tech booth', config.fohMode, [{ value: 'hidden', label: 'Hidden' }, { value: 'auto', label: 'Auto placement' }, { value: 'booth', label: '3D booth' }], (fohMode) => onChange({ fohMode }))}
              <div style={{ display: 'flex', alignItems: 'end' }}>{toggle('Safety barricades', config.barriersEnabled, (barriersEnabled) => onChange({ barriersEnabled }))}</div>
            </div>
          </div>
        </div>

        <aside style={{ minHeight: 0, overflowY: 'auto', padding: 14, borderLeft: '1px solid #27313b', background: '#0d1219' }}>
          <div style={{ position: 'sticky', top: 0, display: 'grid', gap: 10 }}>
            <div style={previewPanel}>
              <div style={previewTitle}>1. FRONT ELEVATION · COVERED STAGE</div>
              <svg viewBox="0 0 460 260" role="img" aria-label={`Front stage elevation ${totalWidth.toFixed(2)} meters wide by ${totalHeight.toFixed(2)} meters high`} style={{ width: '100%', height: 240 }}>
                <line x1="35" y1="218" x2="425" y2="218" stroke="#758394" strokeWidth="1" />
                <rect x="52" y="56" width="356" height="162" fill="none" stroke="#364351" strokeDasharray="5 5" />
                {config.paEnabled && <><rect x={frontX} y={218 - paHeight * frontScale} width={paWidth * frontScale} height={paHeight * frontScale} fill="#1c2d3d" stroke="#7395b7" /><rect x={frontX + (centerWidth + paWidth) * frontScale} y={218 - paHeight * frontScale} width={paWidth * frontScale} height={paHeight * frontScale} fill="#1c2d3d" stroke="#7395b7" /></>}
                <rect x={frontX + paWidth * frontScale} y={218 - centerHeight * frontScale} width={centerWidth * frontScale} height={centerHeight * frontScale} fill="#0d453d" fillOpacity=".68" stroke="#28d7ba" strokeWidth="2" />
                {config.structureStyle === 'roof-box' && <path d={`M ${frontX + paWidth * frontScale - 4} ${218 - totalHeight * frontScale - roofPeak} L 230 ${218 - totalHeight * frontScale - roofPeak - 16} L ${frontX + (paWidth + centerWidth) * frontScale + 4} ${218 - totalHeight * frontScale - roofPeak} L ${frontX + (paWidth + centerWidth) * frontScale + 4} ${218 - totalHeight * frontScale - roofPeak + 7} L 230 ${218 - totalHeight * frontScale - roofPeak - 7} L ${frontX + paWidth * frontScale - 4} ${218 - totalHeight * frontScale - roofPeak + 7} Z`} fill="#19242e" stroke="#28d7ba" strokeWidth="1.5" />}
                {Array.from({ length: config.centerBays - 1 }, (_, index) => <line key={`bay-${index}`} x1={frontX + paWidth * frontScale + (index + 1) * centerWidth * frontScale / config.centerBays} y1={218 - centerHeight * frontScale} x2={frontX + paWidth * frontScale + (index + 1) * centerWidth * frontScale / config.centerBays} y2="218" stroke="#53a996" strokeOpacity=".52" />)}
                {Array.from({ length: config.centerLevels - 1 }, (_, index) => <line key={`level-${index}`} x1={frontX + paWidth * frontScale} y1={218 - (index + 1) * centerHeight * frontScale / config.centerLevels} x2={frontX + (paWidth + centerWidth) * frontScale} y2={218 - (index + 1) * centerHeight * frontScale / config.centerLevels} stroke="#53a996" strokeOpacity=".44" />)}
                <text x="230" y="242" textAnchor="middle" fill="#53e1c8" fontSize="12" fontWeight="700">TOTAL WIDTH {totalWidth.toFixed(2)} m · {totalHeight.toFixed(2)} m HIGH</text>
              </svg>
            </div>
            <div style={previewPanel}>
              <div style={previewTitle}>2. TOP VIEW · STAGE + DECK</div>
              <svg viewBox="0 0 460 300" role="img" aria-label={`Top stage plan ${deckWidth.toFixed(2)} meters wide by ${deckDepth.toFixed(2)} meters deep`} style={{ width: '100%', height: 270 }}>
                <rect x="48" y="30" width="364" height="228" fill="#0a1015" stroke="#263742" />
                <g transform={`translate(230 134) scale(${Math.min(14, 328 / maxWidth, 190 / Math.max(deckDepth, centerDepth, 1))})`}>
                  {config.structureStyle === 'roof-box' && <rect x={-totalWidth / 2} y={-centerDepth / 2} width={totalWidth} height={centerDepth} fill="#123029" fillOpacity=".54" stroke="#25c8ab" strokeDasharray="4 3" />}
                  {config.paEnabled && <><rect x={-totalWidth / 2} y={-centerDepth / 2} width={paWidth} height={centerDepth} fill="#182535" stroke="#748aa2" /><rect x={totalWidth / 2 - paWidth} y={-centerDepth / 2} width={paWidth} height={centerDepth} fill="#182535" stroke="#748aa2" /></>}
                  <rect x={-deckWidth / 2} y={-deckDepth / 2} width={deckWidth} height={deckDepth} fill="#29403b" stroke="#38dbbd" strokeWidth=".12" />
                  {Array.from({ length: Math.min(config.deckColumns - 1, 24) }, (_, index) => <line key={`deck-x-${index}`} x1={-deckWidth / 2 + (index + 1) * deckWidth / config.deckColumns} y1={-deckDepth / 2} x2={-deckWidth / 2 + (index + 1) * deckWidth / config.deckColumns} y2={deckDepth / 2} stroke="#7a9c94" strokeWidth=".035" />)}
                  {Array.from({ length: Math.min(config.deckRows - 1, 24) }, (_, index) => <line key={`deck-z-${index}`} x1={-deckWidth / 2} y1={-deckDepth / 2 + (index + 1) * deckDepth / config.deckRows} x2={deckWidth / 2} y2={-deckDepth / 2 + (index + 1) * deckDepth / config.deckRows} stroke="#7a9c94" strokeWidth=".035" />)}
                  {config.extension === 'catwalk' && <rect x={-Math.min(2, deckWidth * .16)} y={deckDepth / 2} width={Math.min(4, deckWidth * .32)} height={Math.min(7, deckDepth * .7)} fill="#315046" stroke="#47d7b8" strokeWidth=".12" />}
                  {config.extension === 'round-b-stage' && <circle cx="0" cy={deckDepth / 2 + 2.5} r="2.5" fill="#315046" stroke="#47d7b8" strokeWidth=".12" />}
                  {config.extension === 'front-apron' && <path d={`M ${-deckWidth / 2} ${deckDepth / 2} Q 0 ${deckDepth / 2 + 3} ${deckWidth / 2} ${deckDepth / 2}`} fill="none" stroke="#47d7b8" strokeWidth=".45" />}
                </g>
                <rect x="80" y="263" width="300" height="24" fill="#111922" stroke="#283540" strokeDasharray="4 3" />
                <text x="230" y="279" textAnchor="middle" fill="#718496" fontSize="9">{config.audienceEnabled ? 'OPTIONAL AUDIENCE FIELD' : 'AUDIENCE FIELD · OFF' } {config.fohMode !== 'hidden' ? ' + FOH' : ''} {config.barriersEnabled ? ' · BARRIERS' : ''}</text>
              </svg>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingTop: 8, borderTop: '1px solid #26323d', color: '#a9bac8', fontSize: 10 }}>Total width <b style={{ color: '#4de0c3' }}>{totalWidth.toFixed(2)} m</b> · Deck <b style={{ color: '#4de0c3' }}>{deckWidth.toFixed(2)} × {deckDepth.toFixed(2)} m</b></div>
            </div>
          </div>
        </aside>
      </div>
      <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 16px', borderTop: '1px solid #29333d', background: '#0d1218' }}>
        <span style={{ color: '#83909e', fontSize: 10 }}>Changes preview live; cancel restores the saved stage.</span>
        <div style={{ display: 'flex', gap: 8 }}><button type="button" onClick={onCancel} style={footerButton}>Cancel</button><button type="button" onClick={onApply} style={{ ...footerButton, color: '#d8fff6', borderColor: '#1a9c83', background: '#0c332d', fontWeight: 800 }}>Done · Apply Changes</button></div>
      </footer>
    </section>
  </div>;
};

const Metric: React.FC<{ label: string; value: number; suffix?: string }> = ({ label, value, suffix = ' m' }) => <div style={{ padding: '7px 9px', border: '1px solid #26333e', borderRadius: 7, background: '#0c1117' }}><div style={{ color: '#8b9aa8', fontSize: 9, textTransform: 'uppercase' }}>{label}</div><b style={{ display: 'block', marginTop: 3, color: '#c8f6ec', fontSize: 12 }}>{value.toFixed(2)}{suffix}</b></div>;

const sectionStyle: React.CSSProperties = { display: 'grid', gap: 9, padding: 11, border: '1px solid #28333e', borderRadius: 10, background: 'linear-gradient(135deg,#101720,#0b1016)' };
const headingStyle: React.CSSProperties = { margin: 0, color: '#dce7ee', fontSize: 12, letterSpacing: .2 };
const smallLabel: React.CSSProperties = { color: '#8d9ba8', fontSize: 9, fontWeight: 750, letterSpacing: .7, textTransform: 'uppercase' };
const fieldStyle: React.CSSProperties = { display: 'grid', gap: 5, minWidth: 0, color: '#9ba9b6', fontSize: 9, fontWeight: 650, textTransform: 'uppercase' };
const inputStyle: React.CSSProperties = { width: '100%', minWidth: 0, padding: '8px 9px', border: '1px solid #303b47', borderRadius: 6, background: '#070b10', color: '#eff7fa', fontSize: 11, textTransform: 'none' };
const choiceButton: React.CSSProperties = { minHeight: 32, padding: '6px 7px', border: '1px solid #303b47', borderRadius: 6, background: '#0a0f15', color: '#aab8c4', cursor: 'pointer', fontSize: 9, fontWeight: 650 };
const choiceActive: React.CSSProperties = { borderColor: '#219982', background: '#0d302a', color: '#57e3c5' };
const previewPanel: React.CSSProperties = { padding: 10, border: '1px solid #24433e', borderRadius: 11, background: 'radial-gradient(ellipse at 50% 38%,#10241f,#080c11 75%)' };
const previewTitle: React.CSSProperties = { color: '#9fbdba', fontSize: 9, letterSpacing: 1.1, fontWeight: 800, textAlign: 'center' };
const footerButton: React.CSSProperties = { padding: '9px 13px', border: '1px solid #35414d', borderRadius: 7, background: '#151c24', color: '#d2dde6', cursor: 'pointer', fontSize: 10 };
