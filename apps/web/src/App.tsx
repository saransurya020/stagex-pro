import React, { Suspense, lazy, useEffect } from 'react';
import { BRAND } from './brand';
import { BlueprintCanvas } from './components/BlueprintCanvas';
import { EditLedDisplayModal } from './components/EditLedDisplayModal';
import { ExportModal } from './components/ExportModal';
import { LeftLibraryRail } from './components/LeftLibraryRail';
import { MyPanelsModal } from './components/MyPanelsModal';
import { PixelMapInspector } from './components/PixelMapInspector';
import { RightInspector } from './components/RightInspector';
import { BrandLogo } from './components/BrandLogo';
import { TopCommandBar } from './components/TopCommandBar';
import { ValidationLedger } from './components/ValidationLedger';
import { useProjectStore } from './store/useProjectStore';

const StageBuilder = lazy(() => import('./components/StageBuilder').then((module) => ({ default: module.StageBuilder })));

export const App: React.FC = () => {
  const outdoorTheme = useProjectStore((s) => s.outdoorTheme);
  const activeView = useProjectStore((s) => s.activeView);
  const ledgerExpanded = useProjectStore((s) => s.ledgerExpanded);

  useEffect(() => {
    const section = activeView === '3d-twin' ? '3D Stage Design' : activeView === 'signal-power' ? 'Power & Data Routing' : 'LED Pixel Mapping';
    document.title = `${BRAND.name} | ${section}`;
  }, [activeView]);

  return (
    <div
      className={outdoorTheme ? 'theme-foh-outdoor' : ''}
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <TopCommandBar />
      <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative' }}>
        {activeView === '2d-blueprint' ? (
          <>
            <PixelMapInspector />
            <BlueprintCanvas />
          </>
        ) : activeView === '3d-twin' ? (
          <Suspense fallback={<div style={{ flex: 1, display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 10, background: BRAND.colors.background, color: BRAND.colors.grey, fontSize: 10, letterSpacing: 2 }}><BrandLogo variant="primary" height={48} /><span>POWERED BY {BRAND.name}</span></div>}>
            <StageBuilder />
          </Suspense>
        ) : (
          <>
            <LeftLibraryRail />
            <BlueprintCanvas />
            <RightInspector />
          </>
        )}
      </div>
      {activeView !== '3d-twin' && (activeView !== '2d-blueprint' || ledgerExpanded) && <ValidationLedger />}
      <EditLedDisplayModal />
      <MyPanelsModal />
      <ExportModal />
    </div>
  );
};
