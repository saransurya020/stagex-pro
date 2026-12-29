import { create } from 'zustand';
import {
  autoBalanceSurfacePower,
  autoRouteSurfacePorts,
  CABINET_PROFILES,
  CabinetProfile,
  getCabinetProfile,
  DEFAULT_DISTRO_PROFILES,
  ELECTRICAL_STANDARDS,
  ElectricalStandardId,
  EngineeringMode,
  FormulaTrace,
  LedSurface,
  PROCESSOR_PROFILES,
  ProcessorInstance,
  ProjectConfig,
  ProjectEngineeringSummary,
  registerCustomCabinet,
  unregisterCustomCabinet,
  UnitSystem,
  validateProject,
} from '@riggrid/core';

export type ViewportView = '2d-blueprint' | 'signal-power' | '3d-twin';
export type LeftRailTab = 'surfaces' | 'hardware';
export type SurfaceDirection = 'top' | 'bottom' | 'left' | 'right';
export type PixelMapSkin = 'full-technical' | 'clean-grid' | 'signal-ports' | 'power-phases';

export interface PixelMapSettings {
  skin: PixelMapSkin;
  showCenterAxis: boolean;
  showCalibrationCircles: boolean;
  showCabinetNumbers: boolean;
  showScreenName: boolean;
  showResolution: boolean;
  showLogo: boolean;
  showAreaTag: boolean;
  showPanelTag: boolean;
  showMeasurementGuides: boolean;
  logoDataUrl: string | null;
  showDataWiring: boolean;
  liveSymmetry: boolean;
  primaryHueHex: string;
  secondaryHueHex: string;
}

export type StageObjectKind = 'template' | 'screen' | 'platform' | 'deck-tile' | 'stage-member' | 'led-panel' | 'wedge-monitor' | 'truss' | 'line-array' | 'beam-bank' | 'wash' | 'haze' | 'stairs' | 'arch' | 'audience' | 'moving-head' | 'led-par' | 'blinder' | 'strobe' | 'laser' | 'fog' | 'pyro' | 'arc' | 'chair' | 'sofa' | 'table' | 'plant' | 'flower' | 'camera' | 'case' | 'barrier' | 'tent' | 'microphone' | 'instrument' | 'rack' | 'foh-booth' | 'decor' | 'set-panel' | 'set-wing' | 'set-roof';

export interface StageObject {
  id: string;
  name: string;
  kind: StageObjectKind;
  modelNode?: string;
  modelOccurrence?: number;
  modelChildIndex?: number;
  surfaceId?: string;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  width: number;
  height: number;
  depth: number;
  count: number;
  visible: boolean;
  color?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  targetX?: number;
  targetY?: number;
  targetZ?: number;
}

export type StageStructureStyle = 'roof-box' | 'box-no-roof' | 'layher-wall';
export type StageExtension = 'none' | 'front-apron' | 'catwalk' | 'round-b-stage';
export type StageAudienceType = 'Standing Crowd (Festival)' | 'Seated Crowd (Theatre)';
export type StageFohMode = 'auto' | 'booth' | 'hidden';

export interface StageBuildConfig {
  scaffoldModuleM: number;
  structureStyle: StageStructureStyle;
  centerBays: number;
  centerLevels: number;
  centerDepthBays: number;
  paEnabled: boolean;
  paBays: number;
  paLevels: number;
  roofClass: 'class-b' | 'class-a' | 'festival';
  deckShape: 'rect' | 'apron' | 'round';
  deckModuleWidthM: number;
  deckModuleDepthM: number;
  deckColumns: number;
  deckRows: number;
  deckHeightM: number;
  extension: StageExtension;
  audienceEnabled: boolean;
  audienceType: StageAudienceType;
  fohMode: StageFohMode;
  barriersEnabled: boolean;
}

export const DEFAULT_STAGE_BUILD_CONFIG: StageBuildConfig = {
  scaffoldModuleM: 2.07,
  structureStyle: 'roof-box',
  centerBays: 8,
  centerLevels: 5,
  centerDepthBays: 5,
  paEnabled: true,
  paBays: 2,
  paLevels: 4,
  roofClass: 'class-a',
  deckShape: 'rect',
  deckModuleWidthM: 2,
  deckModuleDepthM: 1,
  deckColumns: 9,
  deckRows: 11,
  deckHeightM: 2.07,
  extension: 'none',
  audienceEnabled: false,
  audienceType: 'Standing Crowd (Festival)',
  fohMode: 'hidden',
  barriersEnabled: false,
};

function loadStageBuildConfig(): StageBuildConfig {
  try {
    const raw = localStorage.getItem('riggrid_stage_build_config');
    return raw ? { ...DEFAULT_STAGE_BUILD_CONFIG, ...JSON.parse(raw) as Partial<StageBuildConfig> } : { ...DEFAULT_STAGE_BUILD_CONFIG };
  } catch {
    return { ...DEFAULT_STAGE_BUILD_CONFIG };
  }
}

function createDefaultStageObjects(): StageObject[] {
  const model = (id: string, name: string, modelNode: string, modelOccurrence = 0): StageObject => ({
    id, name, kind: 'template', modelNode, modelOccurrence,
    x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
    width: 1, height: 1, depth: 1, count: 1, visible: true,
  });
  return [
    model('stage-platform', 'Platform', 'Platform'),
    model('stage-towers', 'Four towers', 'Four towers'),
    model('stage-line-left', 'Line array L', 'Line array', 0),
    model('stage-line-right', 'Line array R', 'Line array', 1),
    ...createDefaultLightObjects(model),
    model('stage-stairs', 'Stairs / ramp', 'Stairs / ramp'),
    ...createSetDesignObjects(),
  ];
}

function createDefaultLightObjects(model: (id: string, name: string, modelNode: string, modelOccurrence?: number) => StageObject): StageObject[] {
  return Array.from({ length: 12 }, (_, index) => {
    const fixture = model(`stage-light-${String(index + 1).padStart(2, '0')}`, `Moving Head ${String(index + 1).padStart(2, '0')}`, 'Beam bank');
    return { ...fixture, modelChildIndex: index, x: -5.96 + index * (11.92 / 11), y: -.06, z: 0, width: .55, height: .65, depth: .55, color: index % 2 ? '#69d9ed' : '#bd68f5', targetX: 0, targetY: .2, targetZ: 2.5 };
  });
}

function createSetDesignObjects(): StageObject[] {
  const common = (id: string, name: string, kind: StageObjectKind, x: number, y: number, z: number, width: number, height: number, depth: number): StageObject => ({
    id, name, kind, x, y, z, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, width, height, depth, count: 1, visible: true,
  });
  const width = 15.2; const panels = Array.from({ length: 12 }, (_, i) => common(
    `set-back-${String(i + 1).padStart(2, '0')}`, `Backdrop Panel ${String(i + 1).padStart(2, '0')}`, 'set-panel',
    -width / 2 + width / 12 * (i + .5), 4.18, -4.25, width / 12 - .045, 7.85, .22,
  ));
  return [
    ...panels,
    common('set-wing-left', 'Left Scenic Wing', 'set-wing', -7.72, 4.18, -.1, .3, 8, 8.2),
    common('set-wing-right', 'Right Scenic Wing', 'set-wing', 7.72, 4.18, -.1, .3, 8, 8.2),
    common('set-roof-main', 'Stage Canopy', 'set-roof', 0, 8.43, -.15, 15.7, .34, 8.45),
  ];
}

function addSetDesignObjects(objects: StageObject[]): StageObject[] {
  const ids = new Set(objects.map((item) => item.id));
  return [...objects, ...createSetDesignObjects().filter((item) => !ids.has(item.id))];
}

function addDefaultLightObjects(objects: StageObject[]): StageObject[] {
  const withoutCombinedBank = objects.filter((item) => item.id !== 'stage-beam-bank');
  const ids = new Set(withoutCombinedBank.map((item) => item.id));
  const model = (id: string, name: string, modelNode: string): StageObject => ({
    id, name, kind: 'template', modelNode, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
    width: .55, height: .65, depth: .55, count: 1, visible: true,
  });
  const lights = createDefaultLightObjects(model).filter((item) => !ids.has(item.id));
  return [...withoutCombinedBank, ...lights];
}

function loadStageObjects(): StageObject[] {
  try {
    const raw = localStorage.getItem('riggrid_stage_objects');
    if (!raw) { localStorage.setItem('riggrid_set_design_seeded', '1'); localStorage.setItem('riggrid_individual_lights_seeded', '1'); return createDefaultStageObjects(); }
    const parsed = JSON.parse(raw) as StageObject[];
    if (!Array.isArray(parsed) || parsed.some((item) => !item || typeof item.id !== 'string' || typeof item.name !== 'string')) return createDefaultStageObjects();
    const cleaned = parsed
      .filter((item) => item.id !== 'stage-side-pair')
      .map((item) => ({ ...item, sx: item.sx ?? 1, sy: item.sy ?? 1, sz: item.sz ?? 1 }));
    let migrated = cleaned;
    if (localStorage.getItem('riggrid_set_design_seeded') !== '1') {
      migrated = addSetDesignObjects(migrated);
      localStorage.setItem('riggrid_set_design_seeded', '1');
    }
    if (localStorage.getItem('riggrid_individual_lights_seeded') !== '1') {
      migrated = addDefaultLightObjects(migrated);
      localStorage.setItem('riggrid_individual_lights_seeded', '1');
    }
    if (migrated !== cleaned) {
      localStorage.setItem('riggrid_stage_objects', JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return createDefaultStageObjects();
  }
}

function loadStageLook(): string {
  try { return localStorage.getItem('riggrid_stage_look') ?? 'Concert'; } catch { return 'Concert'; }
}

function readProjectCatalog(): Array<{ id: string; name: string; updatedAt: string }> {
  try { const value = JSON.parse(localStorage.getItem('riggrid_projects') ?? '[]'); return Array.isArray(value) ? value : []; } catch { return []; }
}

interface ProjectStoreState {
  project: ProjectConfig;
  summary: ProjectEngineeringSummary;
  pastProjects: ProjectConfig[];
  futureProjects: ProjectConfig[];
  stageObjects: StageObject[];
  stageBuildConfig: StageBuildConfig;
  stagePastObjects: StageObject[][];
  stageFutureObjects: StageObject[][];
  stageLook: string;
  selectedSurfaceId: string | null;
  editingSurfaceId: string | null;
  myPanelsOpen: boolean;
  customCabinets: CabinetProfile[];
  activeView: ViewportView;
  leftRailTab: LeftRailTab;
  pixelMapSettings: PixelMapSettings;
  ledgerExpanded: boolean;
  activeFormulaTrace: FormulaTrace | null;
  outdoorTheme: boolean;
  exportModalOpen: boolean;
  lastSavedAt: string | null;
  pendingNewSurface: { id: string; parentId: string; direction: SurfaceDirection } | null;
  savedProjects: Array<{ id: string; name: string; updatedAt: string }>;

  setMode: (mode: EngineeringMode) => void;
  setUnitSystem: (unit: UnitSystem) => void;
  setElectricalStandard: (id: ElectricalStandardId) => void;
  setDistroProfile: (id: string) => void;
  setActiveView: (view: ViewportView) => void;
  setLeftRailTab: (tab: LeftRailTab) => void;
  updatePixelMapSettings: (patch: Partial<PixelMapSettings>) => void;
  setLedgerExpanded: (expanded: boolean) => void;
  setSelectedSurfaceId: (id: string | null) => void;
  setEditingSurfaceId: (id: string | null) => void;
  commitPendingSurface: (surface: LedSurface) => void;
  cancelSurfaceEdit: () => void;
  setMyPanelsOpen: (open: boolean) => void;
  addCustomCabinet: (profile: CabinetProfile) => void;
  removeCustomCabinet: (id: string) => void;
  setActiveFormulaTrace: (trace: FormulaTrace | null) => void;
  toggleOutdoorTheme: () => void;
  setExportModalOpen: (open: boolean) => void;
  saveProjectLocal: () => void;
  loadProjectLocal: () => void;
  createProject: () => void;
  loadProjectById: (id: string) => void;
  renameProject: () => void;
  duplicateProject: () => void;
  deleteProject: (id: string) => void;
  undo: () => void;
  redo: () => void;
  setStageObjects: (objects: StageObject[]) => void;
  setStageBuildConfig: (config: StageBuildConfig) => void;
  updateStageObject: (id: string, patch: Partial<StageObject>) => void;
  addStageObject: (object: StageObject) => void;
  removeStageObject: (id: string) => void;
  setStageLook: (look: string) => void;

  updateSurface: (id: string, patch: Partial<LedSurface>) => void;
  addSurface: (cabinetProfileId?: string) => void;
  addSurfaceAdjacent: (parentId: string, direction: SurfaceDirection, profileId: string, name: string, columns: number, rows: number, color: string, spacingMm: number, displayId: string) => void;
  duplicateSurface: (id: string, offsetXMm?: number) => void;
  removeSurface: (id: string) => void;
  updateProcessor: (id: string, patch: Partial<ProcessorInstance>) => void;
  autoRouteAll: () => void;
  autoBalanceAllPower: () => void;
}

function createInitialProject(): ProjectConfig {
  const base: ProjectConfig = {
    id: 'riggrid-demo-1',
    name: 'Global Keynote Mainstage',
    // The starter project uses conceptual cabinet profiles without datasheets.
    // Keep it out of verified sign-off mode until documented hardware is selected.
    mode: 'conceptual',
    unitSystem: 'metric',
    electricalStandard: ELECTRICAL_STANDARDS.EU_230_400_50HZ,
    spareCabinetPercent: 10,
    distro: DEFAULT_DISTRO_PROFILES[0],
    // Start with no LED surfaces. Screens are added explicitly from the Toolbox,
    // so the viewport only shows the panels the user chose for this project.
    surfaces: [],
    processors: [
      {
        id: 'proc-1',
        name: 'NovaStar MX40 Pro #1',
        profileId: 'novastar-mx40-pro',
        bitDepth: 8,
        frameRate: 60,
        redundancy: 'port_backup',
      },
    ],
    portChains: [],
    powerCircuits: [],
  };

  base.portChains = [];
  base.powerCircuits = [];
  return base;
}

const initialProject = createInitialProject();

const DEFAULT_PIXEL_MAP_SETTINGS: PixelMapSettings = {
  skin: 'full-technical',
  showCenterAxis: true,
  showCalibrationCircles: true,
  showCabinetNumbers: true,
  showScreenName: true,
  showResolution: true,
  showLogo: true,
  showAreaTag: true,
  showPanelTag: true,
  showMeasurementGuides: true,
  logoDataUrl: null,
  showDataWiring: false,
  liveSymmetry: true,
  primaryHueHex: '#1d4ed8',
  secondaryHueHex: '#2563eb',
};

function loadPixelMapSettings(): PixelMapSettings {
  try {
    const raw = localStorage.getItem('riggrid_pixel_map_settings');
    if (!raw) return DEFAULT_PIXEL_MAP_SETTINGS;
    return { ...DEFAULT_PIXEL_MAP_SETTINGS, ...(JSON.parse(raw) as Partial<PixelMapSettings>) };
  } catch {
    return DEFAULT_PIXEL_MAP_SETTINGS;
  }
}

function loadCustomCabinets(): CabinetProfile[] {
  try {
    const saved = localStorage.getItem('riggrid_custom_cabinets');
    const profiles = saved ? (JSON.parse(saved) as CabinetProfile[]) : [];
    profiles.forEach(registerCustomCabinet);
    return profiles;
  } catch {
    return [];
  }
}

function recompute(project: ProjectConfig): {
  project: ProjectConfig;
  summary: ProjectEngineeringSummary;
} {
  return {
    project,
    summary: validateProject(project),
  };
}

let projectHistorySuppressed = false;
let lastHistoryEntryAt = 0;
const MAX_PROJECT_HISTORY = 100;

export const useProjectStore = create<ProjectStoreState>((set, get) => ({
  project: initialProject,
  summary: validateProject(initialProject),
  pastProjects: [],
  futureProjects: [],
  stageObjects: loadStageObjects(),
  stageBuildConfig: loadStageBuildConfig(),
  stagePastObjects: [],
  stageFutureObjects: [],
  stageLook: loadStageLook(),
  selectedSurfaceId: null,
  editingSurfaceId: null,
  myPanelsOpen: false,
  customCabinets: loadCustomCabinets(),
  activeView: '2d-blueprint',
  leftRailTab: 'surfaces',
  pixelMapSettings: loadPixelMapSettings(),
  ledgerExpanded: false,
  activeFormulaTrace: null,
  outdoorTheme: false,
  exportModalOpen: false,
  lastSavedAt: null,
  pendingNewSurface: null,
  savedProjects: readProjectCatalog(),

  setMode: (mode) =>
    set((s) => recompute({ ...s.project, mode })),

  setUnitSystem: (unitSystem) =>
    set((s) => recompute({ ...s.project, unitSystem })),

  setElectricalStandard: (id) =>
    set((s) =>
      recompute({
        ...s.project,
        electricalStandard: ELECTRICAL_STANDARDS[id],
      })
    ),

  setDistroProfile: (id) =>
    set((s) => {
      const found = DEFAULT_DISTRO_PROFILES.find((d) => d.id === id) ?? s.project.distro;
      return recompute({ ...s.project, distro: found });
    }),

  setActiveView: (activeView) => set({ activeView }),
  setLeftRailTab: (leftRailTab) => set({ leftRailTab }),
  updatePixelMapSettings: (patch) =>
    set((s) => {
      const pixelMapSettings = { ...s.pixelMapSettings, ...patch };
      try { localStorage.setItem('riggrid_pixel_map_settings', JSON.stringify(pixelMapSettings)); } catch { /* Storage is optional. */ }
      return { pixelMapSettings };
    }),
  setLedgerExpanded: (ledgerExpanded) => set({ ledgerExpanded }),
  setSelectedSurfaceId: (selectedSurfaceId) => set({ selectedSurfaceId }),
  setEditingSurfaceId: (editingSurfaceId) => set({ editingSurfaceId }),
  commitPendingSurface: (draft) =>
    set((s) => {
      const pending = s.pendingNewSurface;
      let saved = { ...draft };
      if (pending?.id === draft.id) {
        const parent = s.project.surfaces.find((surface) => surface.id === pending.parentId);
        if (parent) {
          const parentCabinet = getCabinetProfile(parent.cabinetProfileId);
          const cabinet = getCabinetProfile(draft.cabinetProfileId);
          const width = draft.columns * cabinet.widthMm;
          const height = draft.rows * cabinet.heightMm;
          const parentWidth = parent.columns * parentCabinet.widthMm;
          const parentHeight = parent.rows * parentCabinet.heightMm;
          let x = pending.direction === 'left' ? parent.originXMm - width
            : pending.direction === 'right' ? parent.originXMm + parentWidth
              : parent.originXMm + (parentWidth - width) / 2;
          let y = pending.direction === 'top' ? parent.originYMm - height
            : pending.direction === 'bottom' ? parent.originYMm + parentHeight
              : parent.originYMm + (parentHeight - height) / 2;
          for (let attempt = 0; attempt < s.project.surfaces.length; attempt += 1) {
            const collisions = s.project.surfaces.filter((other) => {
              if (other.id === pending.parentId || other.id === pending.id) return false;
              const otherCabinet = getCabinetProfile(other.cabinetProfileId);
              const right = other.originXMm + other.columns * otherCabinet.widthMm;
              const bottom = other.originYMm + other.rows * otherCabinet.heightMm;
              return x < right && x + width > other.originXMm && y < bottom && y + height > other.originYMm;
            });
            if (!collisions.length) break;
            if (pending.direction === 'right') x = Math.max(...collisions.map((other) => { const c = getCabinetProfile(other.cabinetProfileId); return other.originXMm + other.columns * c.widthMm; }));
            if (pending.direction === 'left') x = Math.min(...collisions.map((other) => other.originXMm)) - width;
            if (pending.direction === 'bottom') y = Math.max(...collisions.map((other) => { const c = getCabinetProfile(other.cabinetProfileId); return other.originYMm + other.rows * c.heightMm; }));
            if (pending.direction === 'top') y = Math.min(...collisions.map((other) => other.originYMm)) - height;
          }
          saved = { ...draft, originXMm: x, originYMm: y };
        }
      }
      const surfaces = s.project.surfaces.map((surface) => surface.id === saved.id ? saved : surface);
      return { ...recompute({ ...s.project, surfaces }), pendingNewSurface: null };
    }),
  cancelSurfaceEdit: () =>
    set((s) => {
      const pending = s.pendingNewSurface;
      const surfaces = pending ? s.project.surfaces.filter((surface) => surface.id !== pending.id) : s.project.surfaces;
      return {
        ...recompute({ ...s.project, surfaces }),
        editingSurfaceId: null,
        pendingNewSurface: null,
        selectedSurfaceId: pending?.parentId ?? s.selectedSurfaceId,
      };
    }),
  setMyPanelsOpen: (myPanelsOpen) => set({ myPanelsOpen }),
  addCustomCabinet: (profile) => {
    registerCustomCabinet(profile);
    set((s) => {
      const customCabinets = [...s.customCabinets.filter((c) => c.id !== profile.id), profile];
      try {
        localStorage.setItem('riggrid_custom_cabinets', JSON.stringify(customCabinets));
      } catch {
        // Keep the current session usable when browser storage is unavailable.
      }
      return { customCabinets };
    });
  },
  removeCustomCabinet: (id) =>
    set((s) => {
      if (s.project.surfaces.some((surface) => surface.cabinetProfileId === id)) return s;
      const customCabinets = s.customCabinets.filter((profile) => profile.id !== id);
      unregisterCustomCabinet(id);
      try { localStorage.setItem('riggrid_custom_cabinets', JSON.stringify(customCabinets)); } catch { /* Storage is optional. */ }
      return { customCabinets };
    }),
  setActiveFormulaTrace: (activeFormulaTrace) => set({ activeFormulaTrace }),
  toggleOutdoorTheme: () => set((s) => ({ outdoorTheme: !s.outdoorTheme })),
  setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
  saveProjectLocal: () => {
    try {
      const state = get();
      localStorage.setItem('riggrid_saved_project', JSON.stringify({
        schemaVersion: 2,
        project: state.project,
        stageObjects: state.stageObjects,
        stageLook: state.stageLook,
        stageBuildConfig: state.stageBuildConfig,
      }));
      const updatedAt = new Date().toISOString();
      const catalog = readProjectCatalog().filter((item) => item.id !== state.project.id);
      catalog.unshift({ id: state.project.id, name: state.project.name, updatedAt });
      localStorage.setItem(`riggrid_project_${state.project.id}`, localStorage.getItem('riggrid_saved_project') ?? '');
      localStorage.setItem('riggrid_projects', JSON.stringify(catalog));
      set({ lastSavedAt: new Date(updatedAt).toLocaleTimeString(), savedProjects: catalog });
    } catch {
      // Ignore storage quota errors
    }
  },

  createProject: () => {
    const name = window.prompt('Name the new project', 'Untitled Event');
    if (!name?.trim()) return;
    const fresh = createInitialProject();
    const project = { ...fresh, id: `project-${Date.now()}`, name: name.trim(), surfaces: [] };
    set({ project, summary: validateProject(project), stageObjects: createSetDesignObjects(), stageBuildConfig: { ...DEFAULT_STAGE_BUILD_CONFIG }, stagePastObjects: [], stageFutureObjects: [], stageLook: 'Concert', selectedSurfaceId: null, lastSavedAt: null });
    get().saveProjectLocal();
  },
  loadProjectById: (id) => {
    try {
      const raw = localStorage.getItem(`riggrid_project_${id}`); if (!raw) return;
      const payload = JSON.parse(raw) as { project: ProjectConfig; stageObjects?: StageObject[]; stageLook?: string; stageBuildConfig?: StageBuildConfig };
      if (!payload.project || !Array.isArray(payload.project.surfaces)) return;
      set({ ...recompute(payload.project), stageObjects: addSetDesignObjects(payload.stageObjects ?? []), stageBuildConfig: payload.stageBuildConfig ? { ...DEFAULT_STAGE_BUILD_CONFIG, ...payload.stageBuildConfig } : { ...DEFAULT_STAGE_BUILD_CONFIG }, stagePastObjects: [], stageFutureObjects: [], stageLook: payload.stageLook ?? 'Concert', selectedSurfaceId: payload.project.surfaces[0]?.id ?? null, lastSavedAt: 'Loaded' });
    } catch { /* Keep the current project intact when a saved entry is malformed. */ }
  },
  renameProject: () => {
    const name = window.prompt('Rename project', get().project.name); if (!name?.trim()) return;
    set((state) => ({ project: { ...state.project, name: name.trim() } })); get().saveProjectLocal();
  },
  duplicateProject: () => {
    const state = get();
    const project = { ...state.project, id: `project-${Date.now()}`, name: `${state.project.name} Copy` };
    set({ project, summary: validateProject(project), stageObjects: state.stageObjects.map((item) => ({ ...item, id: `${item.id}-copy-${Date.now()}`, surfaceId: undefined })), stageBuildConfig: { ...state.stageBuildConfig }, stagePastObjects: [], stageFutureObjects: [], lastSavedAt: null });
    get().saveProjectLocal();
  },
  deleteProject: (id) => {
    const catalog = readProjectCatalog().filter((item) => item.id !== id);
    try { localStorage.removeItem(`riggrid_project_${id}`); localStorage.setItem('riggrid_projects', JSON.stringify(catalog)); } catch { return; }
    set({ savedProjects: catalog });
  },

  loadProjectLocal: () => {
    try {
      const raw = localStorage.getItem('riggrid_saved_project');
      if (!raw) return;
      const payload = JSON.parse(raw) as ProjectConfig | { schemaVersion: number; project: ProjectConfig; stageObjects?: StageObject[]; stageLook?: string; stageBuildConfig?: StageBuildConfig };
      const saved = 'project' in payload ? payload.project : payload;
      if (!saved || !Array.isArray(saved.surfaces) || !saved.name) return;
      const result = recompute(saved);
      const projectEnvelope = 'project' in payload ? payload : null;
      if (projectEnvelope?.stageObjects) {
        try { localStorage.setItem('riggrid_stage_objects', JSON.stringify(projectEnvelope.stageObjects)); } catch { /* Stage autosave remains available. */ }
      }
      if (projectEnvelope?.stageLook) {
        try { localStorage.setItem('riggrid_stage_look', projectEnvelope.stageLook); } catch { /* Stage autosave remains available. */ }
      }
      set({
        ...result,
        selectedSurfaceId: saved.surfaces[0]?.id ?? null,
        stageObjects: addSetDesignObjects(projectEnvelope?.stageObjects ?? get().stageObjects),
        stageLook: projectEnvelope?.stageLook ?? get().stageLook,
        stageBuildConfig: projectEnvelope?.stageBuildConfig ? { ...DEFAULT_STAGE_BUILD_CONFIG, ...projectEnvelope.stageBuildConfig } : { ...DEFAULT_STAGE_BUILD_CONFIG },
        stagePastObjects: [],
        stageFutureObjects: [],
        lastSavedAt: 'Loaded',
      });
    } catch {
      // Ignore malformed local project data and leave the current project intact.
    }
  },

  setStageObjects: (stageObjects) => {
    const current = get();
    if (JSON.stringify(current.stageObjects) === JSON.stringify(stageObjects)) return;
    try { localStorage.setItem('riggrid_stage_objects', JSON.stringify(stageObjects)); } catch { /* Storage is optional. */ }
    set({ stageObjects, stagePastObjects: [...current.stagePastObjects, current.stageObjects].slice(-100), stageFutureObjects: [] });
  },
  setStageBuildConfig: (stageBuildConfig) => {
    try { localStorage.setItem('riggrid_stage_build_config', JSON.stringify(stageBuildConfig)); } catch { /* Project save remains available when browser storage is unavailable. */ }
    set({ stageBuildConfig });
  },
  updateStageObject: (id, patch) => {
    const stageObjects = get().stageObjects.map((item) => item.id === id ? { ...item, ...patch } : item);
    get().setStageObjects(stageObjects);
  },
  addStageObject: (object) => get().setStageObjects([...get().stageObjects, object]),
  removeStageObject: (id) => get().setStageObjects(get().stageObjects.filter((item) => item.id !== id)),
  setStageLook: (stageLook) => {
    try { localStorage.setItem('riggrid_stage_look', stageLook); } catch { /* Storage is optional. */ }
    set({ stageLook });
  },

  undo: () => {
    const state = get();
    const previousStage = state.stagePastObjects.at(-1);
    if (previousStage) {
      try { localStorage.setItem('riggrid_stage_objects', JSON.stringify(previousStage)); } catch { /* Storage is optional. */ }
      set({ stageObjects: previousStage, stagePastObjects: state.stagePastObjects.slice(0, -1), stageFutureObjects: [state.stageObjects, ...state.stageFutureObjects].slice(0, 100) });
      return;
    }
    const previous = state.pastProjects[state.pastProjects.length - 1];
    if (!previous) return;
    projectHistorySuppressed = true;
    try {
      set({
        project: previous,
        summary: validateProject(previous),
        selectedSurfaceId: previous.surfaces.some((surface) => surface.id === state.selectedSurfaceId)
          ? state.selectedSurfaceId
          : previous.surfaces[0]?.id ?? null,
        pastProjects: state.pastProjects.slice(0, -1),
        futureProjects: [state.project, ...state.futureProjects].slice(0, MAX_PROJECT_HISTORY),
      });
    } finally {
      projectHistorySuppressed = false;
    }
  },

  redo: () => {
    const state = get();
    const nextStage = state.stageFutureObjects[0];
    if (nextStage) {
      try { localStorage.setItem('riggrid_stage_objects', JSON.stringify(nextStage)); } catch { /* Storage is optional. */ }
      set({ stageObjects: nextStage, stagePastObjects: [...state.stagePastObjects, state.stageObjects].slice(-100), stageFutureObjects: state.stageFutureObjects.slice(1) });
      return;
    }
    const next = state.futureProjects[0];
    if (!next) return;
    projectHistorySuppressed = true;
    try {
      set({
        project: next,
        summary: validateProject(next),
        selectedSurfaceId: next.surfaces.some((surface) => surface.id === state.selectedSurfaceId)
          ? state.selectedSurfaceId
          : next.surfaces[0]?.id ?? null,
        pastProjects: [...state.pastProjects, state.project].slice(-MAX_PROJECT_HISTORY),
        futureProjects: state.futureProjects.slice(1),
      });
    } finally {
      projectHistorySuppressed = false;
    }
  },

  updateSurface: (id, patch) =>
    set((s) => {
      const surfaces = s.project.surfaces.map((surf) => surf.id === id ? { ...surf, ...patch } : surf);
      const next = surfaces.find((surface) => surface.id === id);
      let stageObjects = s.stageObjects;
      if (next && stageObjects.some((item) => item.surfaceId === id) &&
          ('originXMm' in patch || 'originYMm' in patch || 'elevationMm' in patch || 'columns' in patch || 'rows' in patch || 'cabinetProfileId' in patch)) {
        const cab = getCabinetProfile(next.cabinetProfileId);
        stageObjects = stageObjects.map((item) => item.surfaceId === id ? {
          ...item,
          x: next.originXMm / 1000 + next.columns * cab.widthMm / 2000,
          y: next.elevationMm / 1000 + next.rows * cab.heightMm / 2000,
          z: -next.originYMm / 1000,
        } : item);
        try { localStorage.setItem('riggrid_stage_objects', JSON.stringify(stageObjects)); } catch { /* Storage is optional. */ }
      }
      return { ...recompute({ ...s.project, surfaces }), stageObjects };
    }),

  addSurface: (cabinetProfileId) =>
    set((s) => {
      const defaultCab =
        cabinetProfileId ??
        (s.project.mode === 'verified' ? CABINET_PROFILES[2].id : CABINET_PROFILES[11].id);
      const idx = s.project.surfaces.length + 1;
      const newSurf: LedSurface = {
        id: `surf-${Date.now()}`,
        name: `LED Surface #${idx}`,
        cabinetProfileId: defaultCab,
        columns: 8,
        rows: 4,
        originXMm: idx * 4500,
        originYMm: 0,
        elevationMm: 1000,
        curveTotalDeg: 0,
        mounting: 'flown',
        riggingPoints: 4,
        hoistWllKg: 500,
        designFactor: 5,
        bumperWeightPerColKg: 5,
        cableAllowancePerCabKg: 0.5,
      };
      const nextProject = { ...s.project, surfaces: [...s.project.surfaces, newSurf] };
      return {
        ...recompute(nextProject),
        selectedSurfaceId: newSurf.id,
      };
    }),

  addSurfaceAdjacent: (parentId, direction, profileId, name, columns, rows, color, spacingMm, displayId) =>
    set((s) => {
      const parent = s.project.surfaces.find((surface) => surface.id === parentId);
      if (!parent) return s;
      const parentCabinet = getCabinetProfile(parent.cabinetProfileId);
      const cabinet = getCabinetProfile(profileId);
      const widthMm = columns * cabinet.widthMm;
      const heightMm = rows * cabinet.heightMm;
      const parentWidth = parent.columns * parentCabinet.widthMm;
      const parentHeight = parent.rows * parentCabinet.heightMm;
      const gap = Math.max(0, spacingMm);
      let originXMm = direction === 'left'
        ? parent.originXMm - widthMm - gap
        : direction === 'right'
          ? parent.originXMm + parentWidth + gap
          : parent.originXMm + (parentWidth - widthMm) / 2;
      let originYMm = direction === 'top'
        ? parent.originYMm - heightMm - gap
        : direction === 'bottom'
          ? parent.originYMm + parentHeight + gap
          : parent.originYMm + (parentHeight - heightMm) / 2;

      const overlaps = (x: number, y: number, surface: LedSurface) => {
        const existingCabinet = getCabinetProfile(surface.cabinetProfileId);
        const existingRight = surface.originXMm + surface.columns * existingCabinet.widthMm;
        const existingBottom = surface.originYMm + surface.rows * existingCabinet.heightMm;
        return x < existingRight && x + widthMm > surface.originXMm && y < existingBottom && y + heightMm > surface.originYMm;
      };
      // Keep the requested side and alignment, shifting outward only when another
      // screen occupies the first adjacent position.
      for (let attempt = 0; attempt < s.project.surfaces.length; attempt += 1) {
        const collisions = s.project.surfaces.filter((surface) => surface.id !== parentId && overlaps(originXMm, originYMm, surface));
        if (collisions.length === 0) break;
        if (direction === 'right') originXMm = Math.max(...collisions.map((surface) => {
          const c = getCabinetProfile(surface.cabinetProfileId);
          return surface.originXMm + surface.columns * c.widthMm;
        })) + gap;
        if (direction === 'left') originXMm = Math.min(...collisions.map((surface) => surface.originXMm)) - widthMm - gap;
        if (direction === 'bottom') originYMm = Math.max(...collisions.map((surface) => {
          const c = getCabinetProfile(surface.cabinetProfileId);
          return surface.originYMm + surface.rows * c.heightMm;
        })) + gap;
        if (direction === 'top') originYMm = Math.min(...collisions.map((surface) => surface.originYMm)) - heightMm - gap;
      }

      const newSurface: LedSurface = {
        id: displayId,
        name: name.trim() || `LED Surface #${s.project.surfaces.length + 1}`,
        cabinetProfileId: profileId,
        columns,
        rows,
        originXMm,
        originYMm,
        elevationMm: parent.elevationMm,
        curveTotalDeg: 0,
        baseColorHex: color,
        mounting: parent.mounting,
        riggingPoints: 4,
        hoistWllKg: parent.hoistWllKg,
        designFactor: parent.designFactor,
        bumperWeightPerColKg: parent.bumperWeightPerColKg,
        cableAllowancePerCabKg: parent.cableAllowancePerCabKg,
      };
      return { ...recompute({ ...s.project, surfaces: [...s.project.surfaces, newSurface] }), selectedSurfaceId: newSurface.id, pendingNewSurface: { id: newSurface.id, parentId, direction } };
    }),

  duplicateSurface: (id, offsetXMm = 4500) =>
    set((s) => {
      const src = s.project.surfaces.find((x) => x.id === id);
      if (!src) return s;
      const copy: LedSurface = {
        ...src,
        id: `surf-${Date.now()}`,
        name: `${src.name} Copy`,
        originXMm: src.originXMm + offsetXMm,
      };
      const nextProject = { ...s.project, surfaces: [...s.project.surfaces, copy] };
      return {
        ...recompute(nextProject),
        selectedSurfaceId: copy.id,
      };
    }),

  removeSurface: (id) =>
    set((s) => {
      const surfaces = s.project.surfaces.filter((x) => x.id !== id);
      const portChains = s.project.portChains.filter((c) => c.surfaceId !== id);
      const powerCircuits = s.project.powerCircuits.filter((c) => c.surfaceId !== id);
      return {
        ...recompute({ ...s.project, surfaces, portChains, powerCircuits }),
        selectedSurfaceId: surfaces[0]?.id ?? null,
        pendingNewSurface: s.pendingNewSurface?.id === id ? null : s.pendingNewSurface,
        stageObjects: s.stageObjects.filter((item) => item.surfaceId !== id),
      };
    }),

  updateProcessor: (id, patch) =>
    set((s) => {
      const processors = s.project.processors.map((p) =>
        p.id === id ? { ...p, ...patch } : p
      );
      return recompute({ ...s.project, processors });
    }),

  autoRouteAll: () =>
    set((s) => {
      const procId = s.project.processors[0]?.id ?? PROCESSOR_PROFILES[0].id;
      let portOffset = 0;
      const portChains = s.project.surfaces.flatMap((surf) => {
        const routed = autoRouteSurfacePorts(s.project, surf.id, procId, 35).map((c) => ({
          ...c,
          portIndex: c.portIndex + portOffset,
        }));
        portOffset += routed.length;
        return routed;
      });
      return recompute({ ...s.project, portChains });
    }),

  autoBalanceAllPower: () =>
    set((s) => {
      const powerCircuits = s.project.surfaces.flatMap((surf) =>
        autoBalanceSurfacePower(s.project, surf.id)
      );
      return recompute({ ...s.project, powerCircuits });
    }),
}));

useProjectStore.subscribe((state, previousState) => {
  if (projectHistorySuppressed || state.project === previousState.project) return;

  // A four-side add first creates a temporary display for the edit dialog.
  // Keep that temporary state out of history; save it as one undoable change.
  let snapshot = previousState.project;
  if (state.pendingNewSurface && !previousState.pendingNewSurface) return;
  if (previousState.pendingNewSurface && !state.pendingNewSurface) {
    const pendingId = previousState.pendingNewSurface.id;
    if (!state.project.surfaces.some((surface) => surface.id === pendingId)) return;
    snapshot = {
      ...previousState.project,
      surfaces: previousState.project.surfaces.filter((surface) => surface.id !== pendingId),
    };
  }

  const now = Date.now();
  const mergeWithRecentChange = now - lastHistoryEntryAt < 500;
  lastHistoryEntryAt = now;
  useProjectStore.setState((current) => ({
    pastProjects: mergeWithRecentChange
      ? current.pastProjects
      : [...current.pastProjects, snapshot].slice(-MAX_PROJECT_HISTORY),
    futureProjects: [],
  }));
});
