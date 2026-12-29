import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  ArrowDownToLine,
  Box,
  ChevronDown,
  Eye,
  EyeOff,
  Focus,
  Layers,
  Lightbulb,
  Magnet,
  Maximize2,
  Moon,
  Move3D,
  Plus,
  Rotate3D,
  RotateCcw,
  Save,
  Settings2,
  Sun,
  Trash2,
  Undo2,
  Redo2,
  Zap,
} from 'lucide-react';
import { getCabinetProfile } from '@riggrid/core';
import { BRAND } from '../brand';
import { BrandLogo } from './BrandLogo';
import { DEFAULT_STAGE_BUILD_CONFIG, PixelMapSettings, StageBuildConfig, StageObject, StageObjectKind, useProjectStore } from '../store/useProjectStore';
import { StageSetupModal } from './StageSetupModal';

const LOOKS: Record<string, { key: string; fill: string; edge: string }> = {
  Concert: { key: 'Concert', fill: '#774bff', edge: '#26d5ff' },
  Party: { key: 'Party', fill: '#fa338c', edge: '#6b50ff' },
  'DJ / EDM': { key: 'DJ / EDM', fill: '#0ce5ca', edge: '#2575ff' },
  Gala: { key: 'Gala', fill: '#ffac40', edge: '#ff6550' },
  Corporate: { key: 'Corporate', fill: '#6d98ff', edge: '#a9ffff' },
  Standby: { key: 'Standby', fill: '#4e5071', edge: '#5b6c94' },
};

const LIBRARY: Array<{ title: string; kind: StageObjectKind; category: 'Structure' | 'Lighting' | 'Effects' | 'Screens' | 'Furniture & Event Assets' }> = [
  ...[
    ['Straight Truss', 'truss'], ['Vertical Truss', 'truss'], ['Line Array', 'line-array'],
    ['Stage Platform', 'platform'], ['Stage Set', 'platform'], ['Quadrangle 4T', 'truss'],
    ['Circular Truss', 'arc'], ['Arch Portal', 'arch'], ['Curved Arc', 'arc'],
    ['Layher Structure', 'truss'], ['Tunnel / Dome', 'arch'], ['Stairs / Ramp', 'stairs'],
    ['Main Stage', 'platform'], ['DJ Platform', 'platform'], ['FOH Tower', 'truss'],
    ['Speaker Towers', 'line-array'], ['Ground Support', 'truss'], ['Roof Structure', 'arch'],
  ].map(([title, kind]) => ({ title, kind: kind as StageObjectKind, category: 'Structure' as const })),
  ...[
    ['Moving Head Beam', 'moving-head'], ['Moving Head Spot', 'moving-head'],
    ['Moving Head Wash', 'wash'], ['LED Par', 'led-par'], ['Blinder', 'blinder'],
    ['Strobe Light', 'strobe'], ['LED Bar', 'led-par'], ['Pixel Bar', 'led-par'],
    ['Follow Spot', 'moving-head'], ['Laser Light', 'laser'], ['Fresnel Light', 'led-par'],
    ['Profile Light', 'moving-head'], ['Audience Light', 'blinder'], ['Flood Light', 'wash'],
    ['Beam Bank', 'beam-bank'],
  ].map(([title, kind]) => ({ title, kind: kind as StageObjectKind, category: 'Lighting' as const })),
  ...[
    ['CO₂ Jet', 'pyro'], ['Spark Fountain', 'pyro'], ['Confetti Cannon', 'pyro'],
    ['Fog Machine', 'fog'], ['Haze Machine', 'haze'], ['Flame Effect Sim', 'pyro'],
    ['Smoke Effect', 'fog'], ['Cold Spark Sim', 'pyro'],
  ].map(([title, kind]) => ({ title, kind: kind as StageObjectKind, category: 'Effects' as const })),
  ...[
    'Main LED Wall', 'Left LED Wall', 'Right LED Wall', 'Center LED Screen', 'Side LED Screen',
    'Floor LED Screen', 'Ceiling LED Screen', 'Curved LED Screen', 'Cylindrical LED Screen',
    'LED Banner', 'LED Strip', 'Custom LED Screen',
  ].map((title) => ({ title, kind: 'screen' as const, category: 'Screens' as const })),
  ...[
    ['Standard Event Chair','chair'],['Banquet Chair','chair'],['Chiavari Chair','chair'],['Conference Chair','chair'],['Bar Stool','chair'],['Folding Chair','chair'],['Lounge Chair','chair'],['VIP Chair','chair'],['Throne Chair','chair'],['Auditorium Chair','chair'],
    ['Single Sofa','sofa'],['Two-Seater Sofa','sofa'],['Three-Seater Sofa','sofa'],['Luxury Sofa','sofa'],['Sectional Sofa','sofa'],['L-Shaped Sofa','sofa'],['Curved Sofa','sofa'],['Ottoman','sofa'],['Pouffe','sofa'],['Bench','sofa'],
    ['Round Table','table'],['Rectangle Table','table'],['Square Table','table'],['Cocktail Table','table'],['Coffee Table','table'],['Dining Table','table'],['Conference Table','table'],['VIP Table','table'],['DJ Table','table'],['Bar Counter','table'],['Registration Table','table'],
    ['Flower Arch','flower'],['Floral Wall','flower'],['Flower Arrangement','flower'],['Artificial Tree','plant'],['Decorative Plant','plant'],['Chandelier','decor'],['Entrance Arch','arch'],['Welcome Board Stand','decor'],['Carpet','decor'],['Photo Booth Structure','arch'],
    ['DJ Controller','instrument'],['DJ Mixer','instrument'],['CDJ Player','instrument'],['Studio Monitor','line-array'],['Microphone Stand','microphone'],['Drum Kit','instrument'],['Keyboard','instrument'],['Guitar Stand','instrument'],
    ['Camera','camera'],['Camera Tripod','camera'],['Projector','camera'],['LED Processor Rack','rack'],['Equipment Flight Case','case'],['Road Case','case'],['Cable Ramp','barrier'],['Security Barrier','barrier'],['Rope Barrier','barrier'],['Information Kiosk','rack'],['Exhibition Booth','decor'],['Tent Canopy','tent'],['Generator','rack'],
    ['Stage Performer','audience'],['Presenter','audience'],['Standing Audience Group','audience'],['Seated Audience Group','audience'],['Security Personnel','audience'],['Flower Vase','flower'],['Decorative Lamp','decor'],['Candle','decor'],['Menu Stand','decor'],['Serving Tray','decor'],
  ].map(([title, kind]) => ({ title, kind: kind as StageObjectKind, category: 'Furniture & Event Assets' as const })),
];

function makeStageObject(kind: StageObjectKind, name: string): StageObject {
  const id = `stage-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const common: StageObject = {
    id, kind, name, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
    width: 6, height: 1, depth: 4, count: 8, visible: true,
  };
  if (kind === 'line-array') return { ...common, x: -6, y: 4, width: 1, height: 5, depth: 1, count: 8 };
  if (kind === 'beam-bank') return { ...common, y: 8, width: 8, height: 0.3, depth: 0.3, count: 12 };
  if (kind === 'wash') return { ...common, y: 7.5, width: 0.45, height: 0.35, depth: 0.45, count: 1 };
  if (kind === 'haze') return { ...common, y: 1.5, width: 1.5, height: 1.2, depth: 1.5, count: 1 };
  if (kind === 'fog' || kind === 'pyro') return { ...common, y: .5, z: 2, width: .8, height: 1.2, depth: .8, count: 1 };
  if (kind === 'moving-head' || kind === 'led-par' || kind === 'blinder' || kind === 'strobe' || kind === 'laser') {
    return { ...common, y: 7.5, x: (Math.random() - .5) * 5, width: .55, height: .65, depth: .55, count: 1 };
  }
  if (kind === 'arc') return { ...common, y: 5, width: 8, height: 8, depth: 8, count: 24 };
  if (kind === 'stairs') return { ...common, y: 0.4, z: 4, width: 3, height: 0.8, depth: 1.5, count: 4 };
  if (kind === 'arch') return { ...common, y: 4, width: 10, height: 8, depth: 0.3, count: 1 };
  if (kind === 'platform') return { ...common, y: 0.35, width: 12, height: 0.7, depth: 8, count: 1 };
  if (kind === 'chair') return { ...common, y: .52, width: .55, height: 1.05, depth: .55, count: 1 };
  if (kind === 'sofa') return { ...common, y: .48, width: 2.3, height: .95, depth: .95, count: 1 };
  if (kind === 'table') return { ...common, y: .75, width: 1.6, height: .12, depth: 1, count: 1 };
  if (kind === 'plant' || kind === 'flower') return { ...common, y: .7, width: .8, height: 1.4, depth: .8, count: 1 };
  if (kind === 'audience') return { ...common, y: .9, width: .55, height: 1.8, depth: .45, count: 6 };
  if (kind === 'camera' || kind === 'rack' || kind === 'case' || kind === 'barrier' || kind === 'tent' || kind === 'microphone' || kind === 'instrument' || kind === 'decor') return { ...common, y: .6, width: 1.2, height: 1.2, depth: .8, count: 1 };
  return { ...common, y: 4, width: 12, height: 8, depth: 0.2, count: 1 };
}

function isLightingObject(item: StageObject): boolean {
  return item.modelChildIndex !== undefined || ['moving-head', 'wash', 'led-par', 'blinder', 'strobe', 'laser', 'beam-bank'].includes(item.kind);
}

function createScreenObject(surface: ReturnType<typeof useProjectStore.getState>['project']['surfaces'][number], existing?: StageObject): StageObject {
  const cab = getCabinetProfile(surface.cabinetProfileId);
  return {
    id: existing?.id ?? `stage-screen-${surface.id}`, name: surface.name, kind: 'screen', surfaceId: surface.id,
    x: existing?.x ?? surface.originXMm / 1000 + surface.columns * cab.widthMm / 2000,
    y: existing?.y ?? surface.elevationMm / 1000 + surface.rows * cab.heightMm / 2000,
    z: existing?.z ?? -surface.originYMm / 1000,
    rx: existing?.rx ?? 0, ry: existing?.ry ?? 0, rz: existing?.rz ?? 0,
    sx: existing?.sx ?? 1, sy: existing?.sy ?? 1, sz: existing?.sz ?? 1,
    width: surface.columns * cab.widthMm / 1000, height: surface.rows * cab.heightMm / 1000, depth: .1,
    count: surface.columns * surface.rows, visible: existing?.visible ?? true, mediaUrl: existing?.mediaUrl, mediaType: existing?.mediaType,
  };
}

function buildConfiguredStageObjects(objects: StageObject[], config: StageBuildConfig): StageObject[] {
  const module = Math.max(.5, config.scaffoldModuleM);
  const width = config.centerBays * module;
  const height = config.centerLevels * module;
  const depth = config.centerDepthBays * module;
  const deckWidth = config.deckColumns * config.deckModuleWidthM;
  const deckDepth = config.deckRows * config.deckModuleDepthM;
  const deckY = config.deckHeightM;
  const retained = objects.filter((item) => !item.id.startsWith('setup-') &&
    !item.id.startsWith('set-back-') && !['set-wing-left', 'set-wing-right', 'set-roof-main'].includes(item.id) &&
    !['stage-platform', 'stage-towers', 'stage-line-left', 'stage-line-right', 'stage-stairs'].includes(item.id));
  const make = (id: string, name: string, kind: StageObjectKind, x: number, y: number, z: number, w: number, h: number, d: number, count = 1): StageObject => ({
    id: `setup-${id}`, name, kind, x, y, z, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
    width: Math.max(.08, w), height: Math.max(.08, h), depth: Math.max(.08, d), count, visible: true,
  });
  const generated: StageObject[] = [];
  const addFrame = (prefix: string, frameWidth: number, frameHeight: number, frameDepth: number, xCenter: number, zCenter: number, bays: number, levels: number) => {
    const legW = Math.max(.16, module * .12);
    for (const xSign of [-1, 1]) for (const zSign of [-1, 1]) {
      const x = xCenter + xSign * frameWidth / 2;
      const z = zCenter + zSign * frameDepth / 2;
      generated.push(make(`${prefix}-upright-${xSign}-${zSign}`, `${prefix} vertical standard`, 'stage-member', x, frameHeight / 2, z, legW, frameHeight, legW));
      for (let level = 1; level < Math.max(1, levels); level += 1) generated.push(make(`${prefix}-ledger-${xSign}-${zSign}-${level}`, `${prefix} ledger ${level}`, 'stage-member', x, level * module, z, legW * 1.8, .07, legW * 1.8));
    }
    for (const zSign of [-1, 1]) generated.push(make(`${prefix}-beam-${zSign}`, `${prefix} top beam`, 'stage-member', xCenter, frameHeight, zCenter + zSign * frameDepth / 2, frameWidth, .24, .24));
    for (const xSign of [-1, 1]) generated.push(make(`${prefix}-depth-beam-${xSign}`, `${prefix} depth beam`, 'stage-member', xCenter + xSign * frameWidth / 2, frameHeight, zCenter, .24, .24, frameDepth));
    const baysSafe = Math.max(1, Math.min(16, bays));
    if (prefix === 'center') {
      for (let bay = 0; bay <= baysSafe; bay += 1) {
        const x = xCenter - frameWidth / 2 + frameWidth * bay / baysSafe;
        generated.push(make(`${prefix}-roof-crossbeam-${bay}`, `Roof cross beam ${bay + 1}`, 'stage-member', x, frameHeight + .08, zCenter, .14, .14, frameDepth));
      }
      for (let bay = 0; bay < baysSafe; bay += 1) for (let depthBay = 0; depthBay < Math.max(1, config.centerDepthBays); depthBay += 1) for (const direction of [-1, 1]) {
        const dx = frameWidth / baysSafe;
        const dz = frameDepth / Math.max(1, config.centerDepthBays);
        const brace = make(`${prefix}-roof-brace-${bay}-${depthBay}-${direction}`, `Roof X brace ${bay + 1}.${depthBay + 1}`, 'stage-member', xCenter - frameWidth / 2 + (bay + .5) * dx, frameHeight + .08, zCenter + frameDepth / 2 - (depthBay + .5) * dz, Math.hypot(dx, dz), .045, .045);
        brace.ry = direction * 45;
        generated.push(brace);
      }
    }
    const braceSides = prefix === 'center' ? [-1] : [-1, 1];
    for (const zSign of braceSides) for (let bay = 0; bay < baysSafe; bay += 1) {
      const x0 = xCenter - frameWidth / 2 + frameWidth * bay / baysSafe;
      const x1 = xCenter - frameWidth / 2 + frameWidth * (bay + 1) / baysSafe;
      const z = zCenter + zSign * frameDepth / 2;
      for (let level = 0; level < Math.max(1, levels); level += 1) {
        const centerY = (level + .5) * frameHeight / Math.max(1, levels);
        const diagonalLength = Math.hypot(x1 - x0, frameHeight / Math.max(1, levels));
        for (const direction of [-1, 1]) {
          const brace = make(`${prefix}-brace-${zSign}-${bay}-${level}-${direction}`, `${prefix} diagonal brace ${bay + 1}.${level + 1}`, 'stage-member', (x0 + x1) / 2, centerY, z, diagonalLength, .055, .055, 1);
          brace.rz = direction * 45;
          generated.push(brace);
        }
      }
    }
  };
  addFrame('center', width, height, depth, 0, -depth / 2, config.centerBays, config.centerLevels);
  const ledH = height * .54;
  const ledY = deckY + ledH / 2;
  const ledZ = -depth + .38;
  generated.push(make('led-center', 'Center LED wall', 'led-panel', 0, ledY, ledZ, width * .43, ledH, .28, 6));
  generated.push(make('led-left', 'Left LED wall', 'led-panel', -width * .32, ledY, ledZ, width * .14, ledH * .82, .28, 2));
  generated.push(make('led-right', 'Right LED wall', 'led-panel', width * .32, ledY, ledZ, width * .14, ledH * .82, .28, 2));
  for (const side of [-1, 1]) generated.push(make(`lighting-column-${side}`, side < 0 ? 'Left vertical lighting column' : 'Right vertical lighting column', 'led-panel', side * width * .43, ledY, ledZ + .02, .72, ledH * .9, .32, 1));
  if (config.structureStyle === 'roof-box') generated.push(make('roof', `Roof · ${config.roofClass.toUpperCase()}`, 'set-roof', 0, height + .28, -depth / 2, width + .4, .45, depth + .3));
  const panelCount = Math.max(1, config.centerBays * 2);
  for (let i = 0; i < panelCount; i += 1) generated.push(make(`backdrop-${i + 1}`, `Stage backdrop panel ${i + 1}`, 'set-panel', -width / 2 + width * (i + .5) / panelCount, height / 2, -depth + .08, width / panelCount - .045, height * .96, .16));
  if (config.structureStyle === 'layher-wall') {
    for (const side of [-1, 1]) generated.push(make(`wall-${side}`, side < 0 ? 'Left Layher wall' : 'Right Layher wall', 'set-wing', side * (width / 2 + .18), height / 2, -depth / 2, .3, height, depth));
  }
  const tileW = config.deckModuleWidthM; const tileD = config.deckModuleDepthM;
  for (let row = 0; row < config.deckRows; row += 1) for (let col = 0; col < config.deckColumns; col += 1) {
    const localX = (col + .5 - config.deckColumns / 2) * tileW;
    const localZ = (row + .5 - config.deckRows / 2) * tileD;
    if (config.deckShape === 'round' && Math.pow(localX / (deckWidth / 2), 2) + Math.pow(localZ / (deckDepth / 2), 2) > 1) continue;
    generated.push(make(`deck-${row + 1}-${col + 1}`, `Deck tile ${row + 1}.${col + 1}`, 'deck-tile', localX, deckY - .06, localZ, tileW - .035, .12, tileD - .035));
  }
  const supportCols = Math.max(2, Math.ceil(deckWidth / 2.4) + 1);
  const supportRows = Math.max(2, Math.ceil(deckDepth / 2.4) + 1);
  for (let row = 0; row < supportRows; row += 1) for (let col = 0; col < supportCols; col += 1) {
    const x = -deckWidth / 2 + deckWidth * col / (supportCols - 1);
    const z = -deckDepth / 2 + deckDepth * row / (supportRows - 1);
    generated.push(make(`deck-support-${row}-${col}`, `Deck support ${row + 1}.${col + 1}`, 'stage-member', x, deckY / 2, z, .16, deckY, .16));
  }
  for (let row = 0; row < supportRows; row += 1) generated.push(make(`deck-girder-depth-${row}`, `Deck support girder ${row + 1}`, 'stage-member', 0, deckY - .2, -deckDepth / 2 + deckDepth * row / (supportRows - 1), deckWidth, .16, .16));
  for (let col = 0; col < supportCols; col += 1) generated.push(make(`deck-girder-width-${col}`, `Deck cross girder ${col + 1}`, 'stage-member', -deckWidth / 2 + deckWidth * col / (supportCols - 1), deckY - .2, 0, .16, .16, deckDepth));
  if (config.deckShape === 'apron') generated.push(make('deck-apron', 'Stage deck apron', 'deck-tile', 0, deckY - .06, deckDepth / 2 + .75, deckWidth * 1.08, .12, 1.5));
  if (config.extension === 'front-apron') generated.push(make('extension-apron', 'Front stage apron', 'deck-tile', 0, deckY - .06, deckDepth / 2 + 1.5, deckWidth * .72, .12, 3));
  if (config.extension === 'catwalk') generated.push(make('extension-catwalk', 'Stage catwalk', 'deck-tile', 0, deckY - .06, deckDepth / 2 + 3.5, Math.max(2, tileW * 2), .12, 7));
  if (config.extension === 'round-b-stage') generated.push(make('extension-b-stage', 'Round B-stage', 'deck-tile', 0, deckY - .06, deckDepth / 2 + 4, 5, .12, 5, 1));
  if (config.paEnabled) for (const side of [-1, 1]) {
    const wingWidth = config.paBays * module; const wingHeight = config.paLevels * module;
    addFrame(`pa-${side}`, wingWidth, wingHeight, Math.max(module, depth * .72), side * (width / 2 + wingWidth / 2), -depth / 2, config.paBays, config.paLevels);
    generated.push(make(`pa-speaker-${side}`, side < 0 ? 'Left PA line array' : 'Right PA line array', 'line-array', side * (width / 2 + wingWidth / 2), wingHeight * .56, .25, .95, Math.min(wingHeight * .76, 6.5), .9, 10));
    generated.push(make(`ground-pa-${side}`, side < 0 ? 'Left ground speaker stack' : 'Right ground speaker stack', 'line-array', side * (width / 2 + .95), 1.15, deckDepth / 2 + .45, 1.05, 1.7, .95, 5));
  }
  if (config.deckHeightM > .4) generated.push(make('stairs', 'Front access stairs', 'stairs', 0, deckY / 2, deckDepth / 2 + .9, Math.min(3.2, deckWidth * .3), deckY, 1.8, Math.max(3, Math.ceil(deckY / .2))));
  for (let index = 0; index < 7; index += 1) {
    const x = (index - 3) * Math.min(2.25, deckWidth / 8);
    generated.push(make(`front-monitor-${index + 1}`, `Stage wedge monitor ${index + 1}`, 'wedge-monitor', x, deckY + .13, deckDepth / 2 - .55, .78, .4, .58));
  }
  if (config.audienceEnabled) for (let block = 0; block < 6; block += 1) generated.push(make(`venue-audience-${block + 1}`, `${config.audienceType} · block ${block + 1}`, 'audience', (block % 3 - 1) * 7, 0, deckDepth / 2 + 7 + Math.floor(block / 3) * 4, 4, 1.7, 2.5, 24));
  if (config.fohMode !== 'hidden') generated.push(make('venue-foh', config.fohMode === 'auto' ? 'FOH · Auto position' : 'FOH control booth', 'foh-booth', 0, 0, deckDepth / 2 + 13, 5, 1.25, 2.5));
  if (config.barriersEnabled) for (let section = 0; section < 8; section += 1) generated.push(make(`venue-barrier-${section + 1}`, `Safety barrier ${section + 1}`, 'barrier', (section - 3.5) * 2.2, 0, deckDepth / 2 + 2, 2.1, 1.1, .12));
  const spreadLights = retained.map((item) => {
    if (!isLightingObject(item) || item.kind !== 'template') return item;
    const index = item.modelChildIndex ?? 0;
    const x = -width * .42 + width * .84 * index / 11;
    return { ...item, x, y: height - .55, z: .02, targetX: x * .45, targetY: deckY, targetZ: deckDepth / 2 };
  });
  return [...spreadLights, ...generated];
}

function getScreenPanelPath(surface: ReturnType<typeof useProjectStore.getState>['project']['surfaces'][number], panelWidth: number) {
  const sections = surface.sections?.length ? surface.sections : [{
    id: 'section-a', label: 'A', columns: surface.columns,
    curveDeg: surface.columns > 1 ? surface.curveTotalDeg / (surface.columns - 1) : 0,
  }];
  const totalColumns = sections.reduce((sum, section) => sum + section.columns, 0);
  let angle = surface.curveTotalDeg * Math.PI / 360;
  let x = 0; let z = 0; let globalColumn = 0;
  const edges = [{ x, z }];
  const panels: Array<{ x: number; z: number; angle: number }> = [];
  for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex += 1) {
    const section = sections[sectionIndex];
    const nextSection = sections[sectionIndex + 1];
    for (let column = 0; column < section.columns; column += 1) {
      panels.push({ x: x + Math.cos(angle) * panelWidth / 2, z: z + Math.sin(angle) * panelWidth / 2, angle });
      x += Math.cos(angle) * panelWidth;
      z += Math.sin(angle) * panelWidth;
      edges.push({ x, z });
      globalColumn += 1;
      if (globalColumn < totalColumns) {
        const turnDeg = column < section.columns - 1 || !nextSection
          ? section.curveDeg
          : (section.curveDeg + nextSection.curveDeg) / 2;
        angle -= turnDeg * Math.PI / 180;
      }
    }
  }
  const minX = Math.min(...edges.map((point) => point.x));
  const maxX = Math.max(...edges.map((point) => point.x));
  const minZ = Math.min(...edges.map((point) => point.z));
  const maxZ = Math.max(...edges.map((point) => point.z));
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  return panels.map((panel) => ({ x: panel.x - centerX, z: panel.z - centerZ, angle: panel.angle }));
}

function drawStageLandscape(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#3021b6'); sky.addColorStop(.34, '#a21bc5'); sky.addColorStop(.57, '#ef4dbe'); sky.addColorStop(.76, '#f39372'); sky.addColorStop(1, '#3d178f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * .5, height * .43, 8, width * .5, height * .43, height * .31);
  glow.addColorStop(0, 'rgba(255,225,178,.52)'); glow.addColorStop(1, 'rgba(255,205,170,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#f8ddb0'; ctx.beginPath(); ctx.arc(width * .5, height * .43, height * .24, 0, Math.PI * 2); ctx.fill();

  const ridge = (base: number, amp: number, phase: number, color: string) => {
    ctx.beginPath(); ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 20) {
      const u = x / width;
      const broad = Math.sin(u * Math.PI * 3.2 + phase) * amp;
      const detail = Math.sin(u * Math.PI * 13 + phase * 2) * amp * .18;
      const peak = Math.exp(-Math.pow((u - (.2 + phase * .012)) * 5, 2)) * amp * .8;
      const y = base - broad - detail - peak;
      if (x === 0) ctx.lineTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  ridge(height * .69, height * .13, .4, '#a72ae0');
  ridge(height * .76, height * .12, 1.8, '#7621df');
  ridge(height * .85, height * .1, 3.1, '#4114bd');
  ridge(height * .96, height * .08, 4.4, '#15116b');
}

function createScreenTexture(surface: ReturnType<typeof useProjectStore.getState>['project']['surfaces'][number], cab: ReturnType<typeof getCabinetProfile>, settings: PixelMapSettings, contentMode: 'Stage Artwork' | 'Pixel Map', mediaUrl?: string, mediaType?: 'image' | 'video') {
  if (mediaUrl && mediaType === 'video') {
    const video = document.createElement('video'); video.src = mediaUrl; video.loop = true; video.muted = true; video.playsInline = true; video.autoplay = true; void video.play().catch(() => undefined);
    const videoTexture = new THREE.VideoTexture(video); videoTexture.colorSpace = THREE.SRGBColorSpace; return videoTexture;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 832;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (mediaUrl) {
    ctx.fillStyle = '#090b11'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const image = new Image(); image.onload = () => { ctx.drawImage(image, 0, 0, canvas.width, canvas.height); texture.needsUpdate = true; }; image.src = mediaUrl;
  } else if (contentMode === 'Stage Artwork') drawStageLandscape(ctx, canvas.width, canvas.height);
  else {
    ctx.fillStyle = surface.baseColorHex ?? '#1263db';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const cols = Math.max(1, surface.columns);
  const rows = Math.max(1, surface.rows);
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const x = c * canvas.width / cols;
      const y = r * canvas.height / rows;
      if (contentMode === 'Pixel Map') {
        ctx.fillStyle = surface.baseColorHex
          ? ((c + r) % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.10)')
          : ((c + r) % 2 ? settings.secondaryHueHex : settings.primaryHueHex);
        ctx.fillRect(x, y, canvas.width / cols, canvas.height / rows);
      }
      if (contentMode === 'Pixel Map' && settings.showCabinetNumbers && canvas.width / cols > 30 && canvas.height / rows > 24) {
        ctx.fillStyle = 'rgba(255,255,255,.72)';
        ctx.font = `600 ${Math.min(28, canvas.width / cols * .3)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(r * cols + c + 1).padStart(2, '0'), x + canvas.width / cols / 2, y + canvas.height / rows / 2);
      }
    }
  }
  ctx.strokeStyle = contentMode === 'Stage Artwork' ? 'rgba(10,9,40,.42)' : 'rgba(3,10,24,.9)';
  ctx.lineWidth = contentMode === 'Stage Artwork' ? 2 : 3;
  for (let c = 0; c <= cols; c += 1) {
    const x = c * canvas.width / cols;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let r = 0; r <= rows; r += 1) {
    const y = r * canvas.height / rows;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (contentMode === 'Pixel Map' && settings.showCalibrationCircles && settings.skin !== 'clean-grid') {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, canvas.width, canvas.height); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(canvas.width, canvas.height); ctx.moveTo(canvas.width, 0); ctx.lineTo(0, canvas.height); ctx.stroke();
    const radius = Math.min(canvas.width, canvas.height) * .48;
    ctx.beginPath(); ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([12, 12]); ctx.beginPath(); ctx.arc(canvas.width / 2, canvas.height / 2, radius * 1.35, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (contentMode === 'Pixel Map' && settings.showAreaTag) {
    const widthM = surface.columns * cab.widthMm / 1000; const heightM = surface.rows * cab.heightMm / 1000;
    ctx.fillStyle = 'rgba(11,14,20,.9)'; ctx.fillRect(0, 0, 390, 56);
    ctx.fillStyle = '#10e0a0'; ctx.font = '700 30px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`${(widthM * heightM).toFixed(0)} m²  ${widthM.toFixed(1)} × ${heightM.toFixed(1)} m`, 16, 28);
  }
  if (contentMode === 'Pixel Map' && settings.showPanelTag) {
    ctx.fillStyle = '#10e0a0'; ctx.fillRect(canvas.width - 370, 0, 370, 56);
    ctx.fillStyle = '#07100e'; ctx.font = '700 28px Arial'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`P${cab.pixelPitchMm}  ${cab.widthMm / 10} × ${cab.heightMm / 10} cm`, canvas.width - 15, 28);
  }
  if (contentMode === 'Pixel Map' && (settings.showScreenName || settings.showResolution)) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (settings.showScreenName) {
      ctx.font = '900 76px Arial'; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 12;
      ctx.strokeText(surface.name.toUpperCase(), canvas.width / 2, canvas.height * .45);
      ctx.fillStyle = '#fff'; ctx.fillText(surface.name.toUpperCase(), canvas.width / 2, canvas.height * .45);
    }
    if (settings.showResolution) {
      ctx.font = '700 27px monospace'; ctx.fillStyle = '#eff8ff';
      ctx.fillText(`W ${surface.columns * cab.pixelsW} × H ${surface.rows * cab.pixelsH}`, canvas.width / 2, canvas.height * .56);
    }
  }
  if (contentMode === 'Pixel Map' && settings.showLogo && settings.logoDataUrl) {
    const logo = new Image();
    logo.onload = () => {
      const scale = Math.min(canvas.width * .32 / logo.naturalWidth, canvas.height * .16 / logo.naturalHeight);
      ctx.drawImage(logo, (canvas.width - logo.naturalWidth * scale) / 2, canvas.height * .64, logo.naturalWidth * scale, logo.naturalHeight * scale);
      texture.needsUpdate = true;
    };
    logo.src = settings.logoDataUrl;
  }
  return texture;
}

function createWoodGrainTexture(baseColor: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = baseColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let band = 0; band < 42; band += 1) {
    const y = band * 6.4;
    context.beginPath();
    context.moveTo(0, y);
    for (let x = 0; x <= canvas.width; x += 16) {
      const wave = Math.sin(x * .018 + band * 1.7) * 2.2 + Math.sin(x * .047 + band) * .8;
      context.lineTo(x, y + wave);
    }
    context.strokeStyle = band % 3 === 0 ? 'rgba(45,20,8,.16)' : 'rgba(255,220,170,.09)';
    context.lineWidth = band % 5 === 0 ? 2 : 1;
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.6, 1);
  return texture;
}

function createPrimitive(item: StageObject, accent: string) {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#727985', metalness: .62, roughness: .4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#171b23', metalness: .3, roughness: .72 });
  const glowColor = item.color ?? accent;
  const glow = new THREE.MeshStandardMaterial({ color: glowColor, emissive: glowColor, emissiveIntensity: 1.25 });
  const addBox = (x: number, y: number, z: number, w: number, h: number, d: number, material = metal) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  };
  const addTube = (a: THREE.Vector3, b: THREE.Vector3, radius = .045) => {
    const delta = b.clone().sub(a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 8), metal);
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    group.add(mesh);
  };
  const w = item.width, h = item.height, d = item.depth;
  if (item.kind === 'stage-member') {
    if (/brace/i.test(item.name)) {
      addTube(new THREE.Vector3(-w / 2, 0, 0), new THREE.Vector3(w / 2, 0, 0), .032);
    } else {
      const radius = Math.max(.018, Math.min(.042, h * .18, d * .18));
      const sections = (length: number) => Math.max(1, Math.min(12, Math.ceil(length / 1.8)));
      if (h > Math.max(w, d) * 1.7) {
        const ys = -h / 2; const levels = sections(h);
        for (const x of [-w * .38, w * .38]) for (const z of [-d * .38, d * .38]) addTube(new THREE.Vector3(x, ys, z), new THREE.Vector3(x, h / 2, z), radius);
        for (let level = 0; level <= levels; level += 1) {
          const y = ys + h * level / levels;
          for (const z of [-d * .38, d * .38]) addTube(new THREE.Vector3(-w * .38, y, z), new THREE.Vector3(w * .38, y, z), radius * .8);
          for (const x of [-w * .38, w * .38]) addTube(new THREE.Vector3(x, y, -d * .38), new THREE.Vector3(x, y, d * .38), radius * .8);
        }
        for (let level = 0; level < levels; level += 1) {
          const y0 = ys + h * level / levels; const y1 = ys + h * (level + 1) / levels;
          for (const z of [-d * .38, d * .38]) addTube(new THREE.Vector3(-w * .38, y0, z), new THREE.Vector3(w * .38, y1, z), radius * .72);
          for (const x of [-w * .38, w * .38]) addTube(new THREE.Vector3(x, y0, -d * .38), new THREE.Vector3(x, y1, d * .38), radius * .72);
        }
      } else if (w > Math.max(h, d) * 1.7) {
        const bays = sections(w);
        for (const y of [-h * .38, h * .38]) for (const z of [-d * .38, d * .38]) addTube(new THREE.Vector3(-w / 2, y, z), new THREE.Vector3(w / 2, y, z), radius);
        for (let bay = 0; bay <= bays; bay += 1) {
          const x = -w / 2 + w * bay / bays;
          for (const z of [-d * .38, d * .38]) addTube(new THREE.Vector3(x, -h * .38, z), new THREE.Vector3(x, h * .38, z), radius * .8);
          for (const y of [-h * .38, h * .38]) addTube(new THREE.Vector3(x, y, -d * .38), new THREE.Vector3(x, y, d * .38), radius * .8);
        }
        for (let bay = 0; bay < bays; bay += 1) {
          const x0 = -w / 2 + w * bay / bays; const x1 = -w / 2 + w * (bay + 1) / bays;
          for (const z of [-d * .38, d * .38]) addTube(new THREE.Vector3(x0, -h * .38, z), new THREE.Vector3(x1, h * .38, z), radius * .7);
          for (const y of [-h * .38, h * .38]) addTube(new THREE.Vector3(x0, y, -d * .38), new THREE.Vector3(x1, y, d * .38), radius * .7);
        }
      } else if (d > Math.max(h, w) * 1.7) {
        const bays = sections(d);
        for (const x of [-w * .38, w * .38]) for (const y of [-h * .38, h * .38]) addTube(new THREE.Vector3(x, y, -d / 2), new THREE.Vector3(x, y, d / 2), radius);
        for (let bay = 0; bay <= bays; bay += 1) {
          const z = -d / 2 + d * bay / bays;
          for (const x of [-w * .38, w * .38]) addTube(new THREE.Vector3(x, -h * .38, z), new THREE.Vector3(x, h * .38, z), radius * .8);
          for (const y of [-h * .38, h * .38]) addTube(new THREE.Vector3(-w * .38, y, z), new THREE.Vector3(w * .38, y, z), radius * .8);
        }
        for (let bay = 0; bay < bays; bay += 1) {
          const z0 = -d / 2 + d * bay / bays; const z1 = -d / 2 + d * (bay + 1) / bays;
          for (const x of [-w * .38, w * .38]) addTube(new THREE.Vector3(x, -h * .38, z0), new THREE.Vector3(x, h * .38, z1), radius * .7);
          for (const y of [-h * .38, h * .38]) addTube(new THREE.Vector3(-w * .38, y, z0), new THREE.Vector3(w * .38, y, z1), radius * .7);
        }
      } else addBox(0, 0, 0, w, h, d, metal);
    }
  } else if (item.kind === 'led-panel') {
    const cabinet = new THREE.MeshStandardMaterial({ color: '#10141c', metalness: .42, roughness: .58 });
    addBox(0, 0, 0, w, h, d, cabinet);
    addBox(0, 0, d * .53, w * .99, h * .99, .035, dark);
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 432;
    const context = canvas.getContext('2d');
    if (context) {
      const sky = context.createLinearGradient(0, 0, 0, canvas.height);
      sky.addColorStop(0, '#100b36'); sky.addColorStop(.48, '#4b227e'); sky.addColorStop(1, '#080b1d');
      context.fillStyle = sky; context.fillRect(0, 0, canvas.width, canvas.height);
      const glow = context.createRadialGradient(canvas.width * .5, canvas.height * .48, 4, canvas.width * .5, canvas.height * .48, canvas.height * .55);
      glow.addColorStop(0, 'rgba(255,90,250,.78)'); glow.addColorStop(.5, 'rgba(125,75,255,.36)'); glow.addColorStop(1, 'rgba(6,8,20,0)');
      context.fillStyle = glow; context.fillRect(0, 0, canvas.width, canvas.height);
      for (let band = 0; band < 5; band += 1) {
        context.beginPath(); context.moveTo(0, canvas.height);
        for (let x = 0; x <= canvas.width; x += 12) {
          const y = canvas.height * (.65 + band * .07) - Math.sin(x * (.008 + band * .0008) + band * 1.4) * canvas.height * .06 - Math.sin(x * .027 + band) * 9;
          context.lineTo(x, y);
        }
        context.lineTo(canvas.width, canvas.height); context.closePath();
        context.fillStyle = ['#140e38', '#1c1452', '#24145b', '#30145f', '#171131'][band]; context.fill();
      }
      for (let star = 0; star < 70; star += 1) {
        const x = (star * 173 + 29) % canvas.width; const y = (star * 71 + 19) % Math.round(canvas.height * .62);
        context.fillStyle = `rgba(226,205,255,${.15 + (star % 5) * .08})`; context.fillRect(x, y, star % 9 === 0 ? 2 : 1, star % 9 === 0 ? 2 : 1);
      }
    }
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const display = new THREE.Mesh(new THREE.PlaneGeometry(w * .95, h * .95), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    display.position.z = d * .53 + .025; group.add(display);
    const cabinetColumns = Math.max(1, Math.min(12, Math.round(item.count || w / 1.2)));
    for (let column = 1; column < cabinetColumns; column += 1) addBox(-w / 2 + w * column / cabinetColumns, 0, d * .56, .018, h * .97, .018, dark);
    for (let row = 1; row < Math.max(2, Math.ceil(h / 1.2)); row += 1) addBox(0, -h / 2 + h * row / Math.ceil(h / 1.2), d * .56, w * .97, .018, .018, dark);
    if (/lighting column/i.test(item.name)) {
      for (let row = 0; row < 5; row += 1) {
        const y = h * .37 - row * h * .185;
        for (const x of [-w * .22, w * .22]) {
          const lamp = new THREE.Mesh(new THREE.CircleGeometry(Math.min(.12, w * .12), 16), glow);
          lamp.position.set(x, y, d * .56 + .04); group.add(lamp);
        }
      }
    }
  } else if (item.kind === 'wedge-monitor') {
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(w, h * .65, d), dark);
    monitor.position.y = -h * .16; monitor.rotation.x = -.28; monitor.castShadow = true; group.add(monitor);
    const coneMaterial = new THREE.MeshStandardMaterial({ color: '#090b10', metalness: .26, roughness: .55 });
    for (const x of [-w * .25, w * .25]) {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, .08, 18), coneMaterial);
      cone.rotation.x = Math.PI / 2; cone.position.set(x, h * .02, d * .45); group.add(cone);
      const dust = new THREE.Mesh(new THREE.CircleGeometry(.045, 14), metal);
      dust.position.set(x, h * .02, d * .5 + .045); group.add(dust);
    }
  } else if (item.kind === 'deck-tile') {
    const deck = new THREE.MeshStandardMaterial({ color: item.color ?? '#77808b', roughness: .52, metalness: .22 });
    addBox(0, 0, 0, w, Math.max(.08, h), d, deck);
    addBox(0, h * .48, 0, w * .92, .025, d * .92, metal);
  } else if (item.kind === 'foh-booth') {
    addBox(0, h * .46, 0, w, h * .82, d, dark);
    addBox(0, h * .86, d * .12, w * .94, .08, d * .78, metal);
    for (let x = -1; x <= 1; x += 1) addBox(x * w * .28, h * .65, d * .52, w * .2, h * .2, .06, glow);
  } else if (item.kind === 'platform') {
    addBox(0, 0, 0, w, Math.max(.12, h), d, dark);
    addBox(0, h / 2, 0, w * .98, .06, d * .98, metal);
  } else if (item.kind === 'truss' || item.kind === 'arch') {
    const top = item.kind === 'arch' ? h : h;
    for (const x of [-w / 2, w / 2]) {
      addTube(new THREE.Vector3(x, 0, -d / 2), new THREE.Vector3(x, top, -d / 2));
      addTube(new THREE.Vector3(x, 0, d / 2), new THREE.Vector3(x, top, d / 2));
      addTube(new THREE.Vector3(x, top, -d / 2), new THREE.Vector3(x, top, d / 2));
    }
    for (const z of [-d / 2, d / 2]) {
      addTube(new THREE.Vector3(-w / 2, top, z), new THREE.Vector3(w / 2, top, z));
      const bays = Math.max(1, Math.min(16, Math.round(item.count || 1)));
      for (let n = 0; n < bays; n += 1) {
        const x0 = -w / 2 + w * n / bays;
        const x1 = -w / 2 + w * (n + 1) / bays;
        addTube(new THREE.Vector3(x0, top, z), new THREE.Vector3(x1, top - .26, z));
        addTube(new THREE.Vector3(x1, top - .26, z), new THREE.Vector3(x1, top, z));
      }
    }
  } else if (item.kind === 'line-array') {
    for (let n = 0; n < Math.max(1, item.count); n += 1) {
      addBox(0, -n * .3, 0, w, .26, d, dark);
      addBox(0, -n * .3, d / 2 + .012, w * .7, .18, .025, metal);
    }
  } else if (item.kind === 'stairs') {
    const steps = Math.max(2, Math.min(12, item.count));
    for (let n = 0; n < steps; n += 1) addBox(0, n * h / steps, n * d / steps, w, h / steps, d / steps, dark);
  } else if (item.kind === 'arc') {
    const radiusX = Math.max(.5, w / 2); const radiusY = Math.max(.5, h / 2);
    const segments = Math.max(12, item.count);
    for (let n = 0; n < segments; n += 1) {
      const a0 = Math.PI * n / segments; const a1 = Math.PI * (n + 1) / segments;
      const p0 = new THREE.Vector3(-radiusX * Math.cos(a0), radiusY * Math.sin(a0), 0);
      const p1 = new THREE.Vector3(-radiusX * Math.cos(a1), radiusY * Math.sin(a1), 0);
      addTube(p0, p1, .055);
      const braceStart = new THREE.Vector3(p0.x, p0.y, -d / 2);
      const braceEnd = new THREE.Vector3(p0.x, p0.y, d / 2);
      addTube(braceStart, braceEnd, .035);
    }
  } else if (item.kind === 'beam-bank') {
    addBox(0, 0, 0, w, .18, .28, metal);
    for (let n = 0; n < Math.max(1, item.count); n += 1) {
      const x = -w / 2 + w * (n + .5) / Math.max(1, item.count);
      addBox(x, -.18, 0, .3, .32, .34, dark);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(.22, 2.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: .15, side: THREE.DoubleSide, depthWrite: false }));
      cone.position.set(x, -1.55, .1); cone.rotation.x = Math.PI; group.add(cone);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), glow); lens.position.set(x, -.34, 0); group.add(lens);
    }
  } else if (item.kind === 'wash') {
    addBox(0, 0, 0, w, h, d, dark);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.16, 20), glow); lens.position.z = d / 2 + .01; group.add(lens);
  } else if (item.kind === 'moving-head') {
    addBox(0, -.18, 0, w * .8, .22, d * .8, metal);
    addTube(new THREE.Vector3(-w * .32, -.05, 0), new THREE.Vector3(-w * .32, .34, 0), .045);
    addTube(new THREE.Vector3(w * .32, -.05, 0), new THREE.Vector3(w * .32, .34, 0), .045);
    addBox(0, .34, 0, w, .34, d, dark);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.17, 24), glow); lens.position.set(0, .34, d / 2 + .012); group.add(lens);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(.38, 4, 18, 1, true), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.set(0, -1.75, d / 2 + .05); beam.rotation.x = Math.PI; group.add(beam);
  } else if (item.kind === 'led-par' || item.kind === 'blinder' || item.kind === 'strobe') {
    const lamps = item.kind === 'blinder' ? 4 : item.kind === 'strobe' ? 6 : 1;
    addBox(0, 0, 0, Math.max(w, lamps * .2), h, d, dark);
    for (let index = 0; index < lamps; index += 1) {
      const x = (index - (lamps - 1) / 2) * Math.max(.18, w * .55);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(item.kind === 'led-par' ? .2 : .1, 16), glow);
      lens.position.set(x, 0, d / 2 + .015); group.add(lens);
    }
  } else if (item.kind === 'laser') {
    addBox(0, 0, 0, w, h, d, dark);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.13, 16), glow); lens.position.z = d / 2 + .02; group.add(lens);
    for (let ray = -1; ray <= 1; ray += 1) {
      const line = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 5, 6), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: .55 }));
      line.position.set(ray * .28, -2.6, .18); line.rotation.x = Math.PI / 2.1; group.add(line);
    }
  } else if (item.kind === 'fog' || item.kind === 'pyro') {
    addBox(0, .18, 0, w * .7, .36, d * .7, dark);
    const plumeMaterial = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: item.kind === 'fog' ? .12 : .28, depthWrite: false });
    for (let puff = 0; puff < 5; puff += 1) {
      const plume = new THREE.Mesh(new THREE.SphereGeometry(.32 + puff * .05, 10, 8), plumeMaterial);
      plume.position.set(Math.sin(puff * 2.2) * .2, .45 + puff * .35, Math.cos(puff * 1.8) * .12);
      group.add(plume);
    }
  } else if (item.kind === 'haze') {
    const haze = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: .13, depthWrite: false }));
    haze.scale.set(w / 2, h / 2, d / 2); group.add(haze);
  } else if (item.kind === 'chair') {
    const upholstery = new THREE.MeshStandardMaterial({ color: item.color ?? '#26313d', roughness: .86 });
    addBox(0, h * .48, d * .08, w * .92, .12, d * .85, upholstery);
    addBox(0, h * .76, -d * .38, w * .92, h * .42, .12, upholstery);
    for (const x of [-w * .38, w * .38]) for (const z of [-d * .28, d * .38]) addBox(x, h * .22, z, .045, h * .44, .045, metal);
  } else if (item.kind === 'sofa') {
    const fabric = new THREE.MeshStandardMaterial({ color: item.color ?? '#30313b', roughness: .9 });
    addBox(0, h * .32, 0, w, h * .42, d, dark);
    addBox(0, h * .52, d * .22, w * .78, h * .3, d * .5, fabric);
    addBox(0, h * .78, -d * .36, w * .84, h * .48, d * .2, fabric);
    for (const x of [-w * .46, w * .46]) addBox(x, h * .54, 0, w * .12, h * .52, d, fabric);
    for (const x of [-w * .4, w * .4]) for (const z of [-d * .35, d * .35]) addBox(x, .08, z, .07, .16, .07, metal);
  } else if (item.kind === 'table') {
    const topMaterial = new THREE.MeshStandardMaterial({
      color: '#ffffff', map: createWoodGrainTexture(item.color ?? '#8e603f') ?? undefined,
      roughness: .38, metalness: .02,
    });
    const tableFrame = new THREE.MeshStandardMaterial({ color: '#282c33', metalness: .78, roughness: .28 });
    const round = /round|cocktail/i.test(item.name);
    const topThickness = Math.max(.055, h * .12);
    const topY = h * .86;
    if (round) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(w * .5, w * .5, topThickness, 48), topMaterial);
      top.position.y = topY; top.castShadow = true; top.receiveShadow = true; group.add(top);
    } else {
      addBox(0, topY, 0, w, topThickness, d, topMaterial);
      addBox(0, topY - topThickness * .72, 0, w * .88, .035, d * .86, tableFrame);
    }
    const legCount = round ? 1 : 4;
    for (let i = 0; i < legCount; i += 1) {
      const x = round ? 0 : (i % 2 ? 1 : -1) * w * .42;
      const z = round ? 0 : (i > 1 ? 1 : -1) * d * .4;
      if (round) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(.055, .085, h * .75, 20), tableFrame);
        stem.position.set(x, h * .39, z); stem.castShadow = true; group.add(stem);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .045, 24), tableFrame);
        foot.position.set(x, .025, z); foot.castShadow = true; group.add(foot);
      } else {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(.035, .055, h * .78, 12), tableFrame);
        leg.position.set(x, h * .39, z); leg.castShadow = true; group.add(leg);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), tableFrame);
        foot.position.set(x, .04, z); group.add(foot);
      }
    }
  } else if (item.kind === 'plant' || item.kind === 'flower') {
    const green = new THREE.MeshStandardMaterial({ color: item.kind === 'flower' ? '#bd4f89' : '#39794f', roughness: .8 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.22, .16, .34, 16), new THREE.MeshStandardMaterial({ color: '#625146', roughness: .65 })); pot.position.y = .17; group.add(pot);
    if (item.kind === 'plant') { const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, h * .7, 10), metal); trunk.position.y = .48 + h * .32; group.add(trunk); for (let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.25+((i%3)*.04),12,10),green); const a=i*Math.PI*2/7;leaf.position.set(Math.cos(a)*.28,.75+(i%3)*.18,Math.sin(a)*.28);leaf.scale.set(1,.72,1);group.add(leaf);} }
    else for (let i=0;i<8;i++){const bloom=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),green);const a=i*Math.PI/4;bloom.position.set(Math.cos(a)*.23,.65+(i%3)*.16,Math.sin(a)*.23);group.add(bloom);}
  } else if (item.kind === 'audience') {
    const skin = new THREE.MeshStandardMaterial({ color: '#c98f70', roughness: .8 });
    for (let i = 0; i < Math.min(24, Math.max(1, item.count)); i += 1) { const x=((i%6)-2.5)*.72,z=Math.floor(i/6)*.8; const body=new THREE.Mesh(new THREE.CylinderGeometry(.18,.23,.82,10),new THREE.MeshStandardMaterial({color:['#536a86','#8b6079','#526b5e','#a17150'][i%4],roughness:.8}));body.position.set(x,.75,z);group.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),skin);head.position.set(x,1.28,z);group.add(head); }
  } else if (item.kind === 'set-panel') {
    const panelIndex = [...item.id].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 3;
    const panel = new THREE.MeshStandardMaterial({ color: ['#171a20', '#1c2027', '#20242b'][panelIndex], roughness: .94, metalness: .03 });
    addBox(0, 0, 0, w, h, d, panel);
    addBox(-w * .37, 0, d * .68, .035, h * .985, .035, metal);
  } else if (item.kind === 'set-wing') {
    addBox(0, 0, 0, w, h, d, new THREE.MeshStandardMaterial({ color: '#11151b', roughness: .92 }));
    for (let section = 0; section < 7; section += 1) addBox(w * .62, 0, -d * .44 + section * d * .147, .055, h * .98, .055, metal);
  } else if (item.kind === 'set-roof') {
    const canopy = new THREE.MeshStandardMaterial({ color: '#080a0e', roughness: .86, metalness: .14, side: THREE.DoubleSide });
    const rise = Math.max(.32, h * 1.25);
    const slopeLength = Math.hypot(w / 2, rise);
    const pitch = Math.atan2(rise, w / 2);
    const leftRoof = new THREE.Mesh(new THREE.BoxGeometry(slopeLength, .16, d), canopy);
    leftRoof.position.set(-w / 4, rise / 2, 0); leftRoof.rotation.z = pitch; leftRoof.castShadow = true; group.add(leftRoof);
    const rightRoof = new THREE.Mesh(new THREE.BoxGeometry(slopeLength, .16, d), canopy);
    rightRoof.position.set(w / 4, rise / 2, 0); rightRoof.rotation.z = -pitch; rightRoof.castShadow = true; group.add(rightRoof);
  } else if (item.kind === 'camera' || item.kind === 'rack' || item.kind === 'case' || item.kind === 'barrier' || item.kind === 'tent' || item.kind === 'microphone' || item.kind === 'instrument' || item.kind === 'decor') {
    if (item.kind === 'barrier') { addBox(0,h*.48,0,w,.08,.08,metal); for(const x of [-w*.45,w*.45]) addBox(x,h*.24,0,.06,h*.48,.06,metal); }
    else if (item.kind === 'tent') { addBox(0,h*.82,0,w,.12,d,new THREE.MeshStandardMaterial({color:'#e7e9ec'})); for(const x of [-w*.45,w*.45]) for(const z of [-d*.4,d*.4]) addBox(x,h*.4,z,.07,h*.8,.07,metal); }
    else if (item.kind === 'microphone') { addTube(new THREE.Vector3(0,0,0),new THREE.Vector3(0,h*.85,0),.025); addTube(new THREE.Vector3(-.3,0,0),new THREE.Vector3(.3,0,0),.025); addBox(0,h*.88,0,.07,.16,.07,dark); }
    else { addBox(0,h*.45,0,w,h*.9,d,dark); addBox(0,h*.45,d*.51,w*.72,h*.65,.025,metal); if(item.kind==='camera'){const lens=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.18,20),dark);lens.rotation.x=Math.PI/2;lens.position.z=d*.65;group.add(lens);} }
  } else {
    addBox(0, 0, 0, w, h, d, metal);
  }
  group.position.set(item.x, item.y, item.z);
  group.rotation.set(THREE.MathUtils.degToRad(item.rx), THREE.MathUtils.degToRad(item.ry), THREE.MathUtils.degToRad(item.rz));
  group.scale.set(item.sx, item.sy, item.sz);
  group.userData.entityId = `object:${item.id}`;
  group.userData.exportScope = item.id.startsWith('setup-venue-') ? 'venue' : 'stage';
  return group;
}

export const StageBuilder: React.FC = () => {
  const {
    project, stageObjects, stageLook, pixelMapSettings, selectedSurfaceId, addSurface,
    stagePastObjects, stageFutureObjects,
    setSelectedSurfaceId, setStageObjects, addStageObject, updateStageObject,
    removeStageObject, setStageLook, saveProjectLocal,
    stageBuildConfig, setStageBuildConfig,
  } = useProjectStore();
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(() => project.surfaces[0] ? `screen:${project.surfaces[0].id}` : null);
  const [toolMode, setToolMode] = useState<'translate' | 'rotate' | 'scale'>('translate');
  const [cameraView, setCameraView] = useState('Front');
  const [screenContent, setScreenContent] = useState<'Stage Artwork' | 'Pixel Map'>('Stage Artwork');
  const [libraryTab, setLibraryTab] = useState<'Structure' | 'Lighting' | 'Effects' | 'Screens' | 'Furniture & Event Assets'>('Structure');
  const [librarySearch, setLibrarySearch] = useState('');
  const [toolboxMode, setToolboxMode] = useState<'AI Assisted' | 'Pro Editor'>('Pro Editor');
  const [sceneObjectsExpanded, setSceneObjectsExpanded] = useState(false);
  const [dmxExpanded, setDmxExpanded] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [show, setShow] = useState(false);
  const [showLighting, setShowLighting] = useState(true);
  const [blackout, setBlackout] = useState(false);
  const [strobe, setStrobe] = useState(false);
  const [lightIntensity, setLightIntensity] = useState(65);
  const [controlMode, setControlMode] = useState<'Auto' | 'Manual' | 'Fixed'>('Manual');
  const [snap, setSnap] = useState(true);
  const [darkEnvironment, setDarkEnvironment] = useState(false);
  const [cameraResetToken, setCameraResetToken] = useState(0);
  const [focusToken, setFocusToken] = useState(0);
  const [stageReady, setStageReady] = useState(false);
  const [setupDraft, setSetupDraft] = useState<StageBuildConfig | null>(null);
  const [beamEffect, setBeamEffect] = useState(1);
  const [showSpeed, setShowSpeed] = useState(1.8);
  const viewportSectionRef = useRef<HTMLElement | null>(null);
  const [message, setMessage] = useState('');
  const selectedScreen = project.surfaces.find((surface) => `screen:${surface.id}` === selectedEntityId);
  const selectedObject = stageObjects.find((item) => `object:${item.id}` === selectedEntityId);
  const look = LOOKS[stageLook] ?? LOOKS.Concert;
  const configuredObjects = useMemo(() => setupDraft ? buildConfiguredStageObjects(stageObjects, setupDraft) : stageObjects, [stageObjects, setupDraft]);
  const viewportStageObjects = useMemo(() => [
    ...configuredObjects.filter((item) => !item.surfaceId),
    ...project.surfaces.map((surface) => createScreenObject(surface, stageObjects.find((item) => item.surfaceId === surface.id))),
  ], [project.surfaces, stageObjects, configuredObjects]);

  useEffect(() => {
    // Remove the legacy starter LED walls from projects created before the
    // empty-screen starter scene. User-added surfaces keep their own IDs.
    const legacyStarterIds = ['surf-main', 'surf-imag-l'];
    const liveSurfaces = useProjectStore.getState().project.surfaces;
    for (const id of legacyStarterIds) {
      if (liveSurfaces.some((surface) => surface.id === id)) useProjectStore.getState().removeSurface(id);
    }
    const legacySidePair = useProjectStore.getState().stageObjects.find((item) => item.id === 'stage-side-pair');
    if (legacySidePair) useProjectStore.getState().removeStageObject(legacySidePair.id);
    const legacyBeamBank = useProjectStore.getState().stageObjects.find((item) => item.id === 'stage-beam-bank');
    if (legacyBeamBank) useProjectStore.getState().removeStageObject(legacyBeamBank.id);
    if (localStorage.getItem('riggrid_individual_lights_seeded') !== '1') {
      const state = useProjectStore.getState();
      const existing = state.stageObjects.filter((item) => item.id !== 'stage-beam-bank');
      const defaults = Array.from({ length: 12 }, (_, index): StageObject => ({
        id: `stage-light-${String(index + 1).padStart(2, '0')}`, name: `Moving Head ${String(index + 1).padStart(2, '0')}`,
        kind: 'template', modelNode: 'Beam bank', modelChildIndex: index,
        x: -5.96 + index * (11.92 / 11), y: -.06, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
        width: .55, height: .65, depth: .55, count: 1, visible: true,
        color: index % 2 ? '#69d9ed' : '#bd68f5', targetX: 0, targetY: .2, targetZ: 2.5,
      }));
      const ids = new Set(existing.map((item) => item.id));
      state.setStageObjects([...existing, ...defaults.filter((item) => !ids.has(item.id))]);
      localStorage.setItem('riggrid_individual_lights_seeded', '1');
    }
    const current = useProjectStore.getState();
    const designVersionKey = `riggrid_stage_design_v3_${current.project.id}`;
    if (localStorage.getItem(designVersionKey) !== '1' || !current.stageObjects.some((item) => item.id.startsWith('setup-center-'))) {
      current.setStageObjects(buildConfiguredStageObjects(current.stageObjects, current.stageBuildConfig ?? DEFAULT_STAGE_BUILD_CONFIG));
      localStorage.setItem(designVersionKey, '1');
      current.saveProjectLocal();
    }
  }, [project.id]);

  useEffect(() => {
    const missing = project.surfaces.filter((surface) => !stageObjects.some((item) => item.surfaceId === surface.id));
    if (!missing.length) return;
    const screenObjects = missing.map((surface) => createScreenObject(surface));
    setStageObjects([...stageObjects, ...screenObjects]);
  }, [project.surfaces, stageObjects, setStageObjects]);

  const addLibraryItem = (item: typeof LIBRARY[number]) => {
    const next = makeStageObject(item.kind, `${item.title} ${stageObjects.filter((object) => object.kind === item.kind).length + 1}`);
    addStageObject(next);
    setSelectedEntityId(`object:${next.id}`);
  };

  const addScreen = (preset = 'Custom LED Screen') => {
    addSurface();
    const latest = useProjectStore.getState().project.surfaces.at(-1);
    if (latest) {
      const state = useProjectStore.getState();
      const cab = getCabinetProfile(latest.cabinetProfileId);
      const isVertical = /Left|Right|Side|Cylindrical/.test(preset);
      const columns = preset === 'LED Banner' || preset === 'LED Strip' ? 12 : isVertical ? 4 : 8;
      const rows = preset === 'LED Banner' ? 2 : preset === 'LED Strip' ? 1 : isVertical ? 8 : 4;
      const primary = state.project.surfaces.find((surface) => surface.id !== latest.id);
      const primaryCab = primary ? getCabinetProfile(primary.cabinetProfileId) : cab;
      const primaryCenter = primary ? primary.originXMm + primary.columns * primaryCab.widthMm / 2 : 0;
      const primaryWidth = primary ? primary.columns * primaryCab.widthMm : 0;
      const widthMm = columns * cab.widthMm;
      let originXMm = primaryCenter - widthMm / 2;
      if (/Left/.test(preset)) originXMm = primaryCenter - primaryWidth / 2 - 600 - widthMm;
      if (/Right/.test(preset)) originXMm = primaryCenter + primaryWidth / 2 + 600;
      if (/Floor/.test(preset) || /Ceiling/.test(preset)) originXMm = primaryCenter - widthMm / 2;
      const curved = /Curved|Cylindrical/.test(preset);
      useProjectStore.getState().updateSurface(latest.id, {
        name: preset, columns, rows, originXMm,
        elevationMm: /Floor/.test(preset) ? 0 : /Ceiling/.test(preset) ? 7000 : 1000,
        curveTotalDeg: curved ? (columns - 1) * 6 : 0,
        mounting: /Floor/.test(preset) ? 'ground_stacked' : 'flown',
      });
      setSelectedSurfaceId(latest.id);
      setSelectedEntityId(`screen:${latest.id}`);
      setLibraryTab('Screens');
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 's') { event.preventDefault(); saveProjectLocal(); return; }
      if ((event.ctrlKey || event.metaKey) && key === 'z') { event.preventDefault(); useProjectStore.getState().undo(); return; }
      if ((event.ctrlKey || event.metaKey) && key === 'y') { event.preventDefault(); useProjectStore.getState().redo(); return; }
      if ((event.ctrlKey || event.metaKey) && key === 'd') {
        event.preventDefault();
        if (selectedScreen) {
          useProjectStore.getState().duplicateSurface(selectedScreen.id);
          const copy = useProjectStore.getState().project.surfaces.at(-1);
          if (copy) setSelectedEntityId(`screen:${copy.id}`);
        } else if (selectedObject) {
          const copy = { ...selectedObject, id: `stage-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: `${selectedObject.name} Copy`, x: selectedObject.x + .75, z: selectedObject.z + .75 };
          addStageObject(copy); setSelectedEntityId(`object:${copy.id}`);
        }
        return;
      }
      if (key === 'w') setToolMode('translate');
      if (key === 'e') setToolMode('rotate');
      if (key === 'r' && !selectedScreen) setToolMode('scale');
      if (key === 'escape') setSelectedEntityId(null);
      if (key === 'delete' && selectedEntityId) {
        if (selectedScreen) useProjectStore.getState().removeSurface(selectedScreen.id);
        else if (selectedObject) removeStageObject(selectedObject.id);
        setSelectedEntityId(null);
      }
      if (key === 'f' && selectedEntityId) setFocusToken((value) => value + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedScreen, selectedObject, selectedEntityId, saveProjectLocal, addStageObject, removeStageObject]);

  const exportGlb = async () => {
    try {
      const scene = (window as Window & { __riggridStageScene?: THREE.Scene }).__riggridStageScene;
      if (!scene) throw new Error('Stage scene is still loading.');
      scene.updateMatrixWorld(true);
      const exportScene = new THREE.Scene();
      exportScene.name = `${project.name} Stage`;
      // GLB has no scene background or fog. Include a dark unlit backdrop so
      // Blender and other viewers open with the same dark stage environment.
      const backdrop = new THREE.Mesh(
        new THREE.SphereGeometry(90, 32, 20),
        new THREE.MeshBasicMaterial({ color: darkEnvironment ? '#080914' : '#aeb8c8', side: THREE.BackSide }),
      );
      backdrop.name = 'Stage environment backdrop';
      exportScene.add(backdrop);
      for (const child of scene.children) {
        if (child.userData.stageEditorHelper) continue;
        exportScene.add(child.clone(true));
      }
      // Live video is not a portable glTF texture. Snapshot its current frame
      // into a normal image texture so the downloaded GLB remains self-contained.
      exportScene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        const sourceMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const exportedMaterials = sourceMaterials.map((source) => {
          const material = source.clone();
          const mappedMaterial = material as THREE.Material & { map?: THREE.Texture | null };
          const map = mappedMaterial.map;
          const video = map?.image;
          if (map && typeof HTMLVideoElement !== 'undefined' && video instanceof HTMLVideoElement && video.videoWidth && video.videoHeight) {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = map.colorSpace;
            texture.flipY = map.flipY;
            mappedMaterial.map = texture;
          }
          return material;
        });
        mesh.material = Array.isArray(mesh.material) ? exportedMaterials : exportedMaterials[0];
      });
      const data = await new GLTFExporter().parseAsync(exportScene, { binary: true, onlyVisible: true });
      const blob = new Blob([data as ArrayBuffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-stage.glb`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'GLB export failed.');
    }
  };

  const exportGltf = async () => {
    try {
      const scene = (window as Window & { __riggridStageScene?: THREE.Scene }).__riggridStageScene;
      if (!scene) throw new Error('Stage scene is still loading.');
      const data = await new GLTFExporter().parseAsync(scene, { onlyVisible: true });
      const blob = new Blob([JSON.stringify(data)], { type: 'model/gltf+json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-stage.gltf`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'GLTF export failed.');
    }
  };

  const exportPng = () => {
    const canvas = viewportSectionRef.current?.querySelector('canvas');
    if (!canvas) { setMessage('Stage viewport is still loading.'); return; }
    const link = document.createElement('a'); link.href = canvas.toDataURL('image/png'); link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-stage.png`; link.click();
  };

  const updateSelected = (patch: Partial<StageObject>) => {
    if (selectedObject) {
      updateStageObject(selectedObject.id, patch);
      return;
    }
    if (!selectedScreen) return;
    const screenObject = stageObjects.find((item) => item.surfaceId === selectedScreen.id);
    if (!screenObject) return;
    const next = { ...screenObject, ...patch };
    updateStageObject(screenObject.id, patch);
    const cab = getCabinetProfile(selectedScreen.cabinetProfileId);
    useProjectStore.getState().updateSurface(selectedScreen.id, {
      originXMm: Math.round((next.x - selectedScreen.columns * cab.widthMm / 2000) * 1000),
      originYMm: Math.round(-next.z * 1000),
      elevationMm: Math.round((next.y - selectedScreen.rows * cab.heightMm / 2000) * 1000),
    });
  };

  const objectList = useMemo(() => [
    ...stageObjects.filter((item) => !item.surfaceId),
    ...project.surfaces.map((surface) => ({
      id: `stage-screen-${surface.id}`, name: surface.name, kind: 'screen' as const, surfaceId: surface.id,
      x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, width: 0, height: 0, depth: 0, count: surface.columns * surface.rows, visible: true,
    })),
  ], [stageObjects, project.surfaces]);
  const activeLibraryCount = libraryTab === 'Screens'
    ? project.surfaces.length
    : stageObjects.filter((item) => !item.surfaceId && (
      LIBRARY.some((asset) => asset.category === libraryTab && asset.kind === item.kind)
      || (libraryTab === 'Lighting' && item.modelChildIndex !== undefined)
    )).length;

  const resetStageView = () => {
    setCameraView('Orbit');
    setCameraResetToken((value) => value + 1);
    setSelectedEntityId(null);
    setToolMode('translate');
    setShowGuides(true);
  };

  const applyStageSetup = () => {
    if (!setupDraft) return;
    const next = buildConfiguredStageObjects(stageObjects, setupDraft);
    setStageObjects(next);
    setStageBuildConfig(setupDraft);
    setSetupDraft(null);
    setSelectedEntityId(null);
    saveProjectLocal();
    setCameraResetToken((value) => value + 1);
  };

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(255px, 285px) minmax(0, 1fr) minmax(220px, 270px)', background: '#090b11', color: '#edf0f6' }}>
      <aside style={{ ...panelStyle, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '13px 14px 10px', borderBottom: '1px solid #2b2f38' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 750, fontSize: 15 }}><Box size={16} color="#19d9bd" />Toolbox</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginTop: 11, padding: 3, border: '1px solid #2b2f38', borderRadius: 9, background: '#0b0d13' }}>
            {(['AI Assisted', 'Pro Editor'] as const).map((mode) => <button key={mode} type="button" onClick={() => setToolboxMode(mode)} style={{ ...(toolboxMode === mode ? activeTabStyle : tabStyle), justifyContent: 'center', padding: '7px 5px', fontSize: 10 }}>{mode === 'AI Assisted' ? '✧  AI Assisted' : '⚙  Pro Editor'}</button>)}
          </div>
          <input aria-label="Search stage assets" placeholder="Search assets…" value={librarySearch} onChange={(event) => setLibrarySearch(event.target.value)} style={{ ...controlStyle, width: '100%', marginTop: 9 }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 3, marginTop: 9, padding: 4, border: '1px solid #242a33', borderRadius: 10, background: '#0a0d12' }}>
            {(['Structure', 'Lighting', 'Effects', 'Screens', 'Furniture & Event Assets'] as const).map((tab) => {
              const active = libraryTab === tab;
              const label = tab === 'Effects' ? 'Pyro & SFX' : tab === 'Furniture & Event Assets' ? 'Furniture' : tab;
              return <button key={tab} type="button" onClick={() => setLibraryTab(tab)} style={{ display: 'grid', justifyItems: 'center', gap: 4, minWidth: 0, padding: '7px 2px 6px', border: active ? '1px solid #087968' : '1px solid transparent', borderRadius: 8, background: active ? '#082a27' : 'transparent', color: active ? '#20dfc0' : '#8794a7', cursor: 'pointer', fontSize: 8, fontWeight: active ? 750 : 600, whiteSpace: 'nowrap' }}>
                {tab === 'Structure' ? <Layers size={15} /> : tab === 'Lighting' ? <Lightbulb size={15} /> : tab === 'Effects' ? <Zap size={15} /> : tab === 'Screens' ? <Maximize2 size={15} /> : <Box size={15} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{label}</span>
              </button>;
            })}
          </div>
        </div>
        <div style={{ padding: '10px 12px 7px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ ...sectionTitle, color: '#20d6bd' }}>{libraryTab === 'Structure' ? 'STRUCTURES & AUDIO' : libraryTab === 'Lighting' ? 'LIGHTING FIXTURES' : libraryTab === 'Effects' ? 'PYRO & SFX' : libraryTab === 'Screens' ? 'LED SCREENS' : 'FURNITURE & EVENT ASSETS'}</div>
          <span style={{ padding: '3px 7px', border: '1px solid #21413e', borderRadius: 20, background: '#102422', color: '#41d8c4', fontSize: 9, whiteSpace: 'nowrap' }}>{activeLibraryCount} active</span>
        </div>
        <div style={{ padding: '2px 10px 10px', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', alignContent: 'start', gap: 7, overflowY: 'auto', minHeight: 0, flex: 1 }}>
          {LIBRARY.filter((item) => item.category === libraryTab && item.title.toLowerCase().includes(librarySearch.toLowerCase())).map((item) => (
            <button key={item.title} type="button" onClick={() => item.kind === 'screen' ? addScreen(item.title) : addLibraryItem(item)} style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', minWidth: 0, minHeight: 59, padding: '8px 5px 7px', border: '1px solid #29313a', borderRadius: 9, background: '#11151c', color: '#e0e6ee', cursor: 'pointer', textAlign: 'center' }}>
              <span style={{ color: libraryTab === 'Lighting' ? '#bea1ff' : libraryTab === 'Effects' ? '#f0a653' : libraryTab === 'Screens' ? '#55c6ff' : '#d5dce6' }}>{libraryTab === 'Structure' ? <Box size={19} /> : libraryTab === 'Lighting' ? <Lightbulb size={19} /> : libraryTab === 'Effects' ? <Zap size={19} /> : libraryTab === 'Screens' ? <Maximize2 size={19} /> : <Box size={19} />}</span>
              <span style={{ fontSize: 9, lineHeight: 1.15, fontWeight: 650 }}>{item.title}</span>
              <Plus size={12} style={{ position: 'absolute', right: 5, top: 5, color: '#19d9bd' }} />
            </button>
          ))}
        </div>
        <div style={{ flexShrink: 0, borderTop: '1px solid #2b2f38', background: '#0e1117' }}>
          <button type="button" aria-expanded={sceneObjectsExpanded} onClick={() => setSceneObjectsExpanded((value) => !value)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 7, padding: '8px 12px', border: 0, borderBottom: sceneObjectsExpanded ? '1px solid #252a32' : 0, background: 'transparent', color: '#aab5c3', cursor: 'pointer', textAlign: 'left', fontSize: 10 }}>
            <Layers size={13} /> Scene Objects <span style={{ color: '#778597' }}>{objectList.length}</span><ChevronDown size={14} style={{ marginLeft: 'auto', transform: sceneObjectsExpanded ? 'rotate(180deg)' : undefined, transition: 'transform 120ms' }} />
          </button>
          {sceneObjectsExpanded && <div style={{ maxHeight: 125, overflowY: 'auto', padding: '2px 8px 8px' }}>{objectList.map((item) => {
            const id = item.surfaceId ? `screen:${item.surfaceId}` : `object:${item.id}`;
            const active = selectedEntityId === id;
            return <button key={id} type="button" onClick={() => { setSelectedEntityId(id); if (item.surfaceId) setSelectedSurfaceId(item.surfaceId); }} style={{ ...objectRow, ...(active ? selectedRow : {}), marginTop: 3, padding: '6px 8px', fontSize: 10 }}><span>{item.surfaceId ? <Layers size={12} /> : <Box size={12} />}</span>{item.name}</button>;
          })}</div>}
        </div>
        <div style={{ flexShrink: 0, padding: '9px 11px 11px', borderTop: '1px solid #292e37', background: 'linear-gradient(180deg,#11151c,#0b0e13)' }}>
          <button type="button" aria-expanded={dmxExpanded} onClick={() => setDmxExpanded((value) => !value)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '2px 1px 8px', border: 0, background: 'transparent', color: '#e7ecf4', cursor: 'pointer', textAlign: 'left', fontWeight: 750, fontSize: 13 }}><Zap size={15} color="#bd83ff" />DMX Console<span style={{ marginLeft: 'auto', color: '#718092', fontSize: 9, fontWeight: 600 }}>VISUAL SIM</span><ChevronDown size={14} style={{ color: '#98a4b4', transform: dmxExpanded ? 'rotate(180deg)' : undefined, transition: 'transform 120ms' }} /></button>
          {dmxExpanded && <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, marginTop: 2 }}>
              {(['Auto', 'Manual', 'Fixed'] as const).map((mode) => <button key={mode} type="button" onClick={() => setControlMode(mode)} style={{ ...(controlMode === mode ? activeTabStyle : tabStyle), justifyContent: 'center', padding: '6px 3px', fontSize: 9 }}>{mode}</button>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5, marginTop: 6 }}>
              {Object.keys(LOOKS).slice(0, 4).map((name) => <button type="button" key={name} onClick={() => setStageLook(name)} style={{ ...(stageLook === name ? activeTabStyle : tabStyle), justifyContent: 'center', padding: '5px 3px', fontSize: 9 }}>{name}</button>)}
            </div>
            <label style={{ display: 'grid', gap: 4, marginTop: 7, color: '#9ba5bb', fontSize: 9 }}><span>Intensity <b style={{ color: '#dce4f3' }}>{lightIntensity}%</b></span><input aria-label="Stage light intensity" type="range" min="0" max="100" value={lightIntensity} onChange={(event) => setLightIntensity(Number(event.target.value))} /></label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, marginTop: 7 }}>
              {['Wave', 'Sym Fan', 'Scissors', 'Domino', 'Smooth', 'Climax'].map((name, index) => <button key={name} type="button" title={`Beam movement ${index + 1}: ${name}`} onClick={() => setBeamEffect(index + 1)} style={{ ...(beamEffect === index + 1 ? activeTool : toolButton), padding: '5px 2px', fontSize: 8 }}>{index + 1} · {name}</button>)}
            </div>
            <label style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', alignItems: 'center', gap: 7, marginTop: 7, color: '#9ba5bb', fontSize: 9 }}><span>Speed</span><input aria-label="Show speed" type="range" min="0.4" max="4" step="0.1" value={showSpeed} onChange={(event) => setShowSpeed(Number(event.target.value))} /><b style={{ color: '#dce4f3' }}>{showSpeed.toFixed(1)}×</b></label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5, marginTop: 7 }}>
              <button type="button" onClick={() => setShow((value) => !value)} style={{ ...(show ? activeTool : toolButton), padding: '6px 3px', fontSize: 9 }}><Lightbulb size={12} />{show ? 'Pause show' : 'Start show'}</button>
              <button type="button" onClick={() => setShowLighting((value) => !value)} style={{ ...(showLighting && !blackout ? activeTool : toolButton), padding: '6px 3px', fontSize: 9 }}><Sun size={12} />Lights</button>
              <button type="button" onClick={() => setStrobe((value) => !value)} style={{ ...(strobe ? activeTool : toolButton), padding: '6px 3px', fontSize: 9 }}>Strobe</button>
              <button type="button" onClick={() => setBlackout((value) => !value)} style={{ ...(blackout ? { ...toolButton, color: '#fb7185', borderColor: '#fb7185' } : toolButton), padding: '6px 3px', fontSize: 9 }}>Blackout</button>
            </div>
          </>}
        </div>
      </aside>

      <section ref={viewportSectionRef} style={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', borderRight: '1px solid #2b2f38', position: 'relative' }}>
        <div style={{ minHeight: 50, display: 'flex', gap: 7, alignItems: 'center', padding: '7px 10px', background: '#10121a', borderBottom: '1px solid #2b2f38', flexWrap: 'wrap' }}>
          <select aria-label="Stage look" value={stageLook} onChange={(event) => setStageLook(event.target.value)} style={controlStyle}>{Object.keys(LOOKS).map((name) => <option key={name}>{name}</option>)}</select>
          <select aria-label="Stage camera view" value={cameraView} onChange={(event) => setCameraView(event.target.value)} style={controlStyle}>
            {['Orbit', 'Isometric', 'Front', 'Rear', 'Left', 'Right', 'Top', 'Bottom'].map((name) => <option key={name}>{name}</option>)}
          </select>
          <select aria-label="LED screen content" value={screenContent} onChange={(event) => setScreenContent(event.target.value as 'Stage Artwork' | 'Pixel Map')} style={controlStyle}>
            <option>Stage Artwork</option><option>Pixel Map</option>
          </select>
          <button type="button" onClick={() => setToolMode('translate')} style={toolMode === 'translate' ? activeTool : toolButton}><Move3D size={14} /> Move</button>
          <button type="button" onClick={() => setToolMode('rotate')} style={toolMode === 'rotate' ? activeTool : toolButton}><Rotate3D size={14} /> Rotate</button>
          <button type="button" disabled={!!selectedScreen} title={selectedScreen ? 'Resize LED panels in the 2D Pixel Map inspector' : 'Scale selected stage object (R)'} onClick={() => setToolMode('scale')} style={toolMode === 'scale' ? activeTool : toolButton}><Maximize2 size={13} /> Scale</button>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={() => setSetupDraft({ ...stageBuildConfig })} style={toolButton} title="Configure stage dimensions and structure"><Settings2 size={14} /> 3D Setup</button>
          <button type="button" onClick={() => setShowGuides((value) => !value)} style={showGuides ? activeTool : toolButton}>Guides</button>
          <button type="button" aria-label="Undo stage edit" title="Undo (Ctrl+Z)" disabled={!stagePastObjects.length && !useProjectStore.getState().pastProjects.length} onClick={() => useProjectStore.getState().undo()} style={{ ...toolButton, opacity: !stagePastObjects.length && !useProjectStore.getState().pastProjects.length ? .4 : 1 }}><Undo2 size={14} /></button>
          <button type="button" aria-label="Redo stage edit" title="Redo (Ctrl+Y)" disabled={!stageFutureObjects.length && !useProjectStore.getState().futureProjects.length} onClick={() => useProjectStore.getState().redo()} style={{ ...toolButton, opacity: !stageFutureObjects.length && !useProjectStore.getState().futureProjects.length ? .4 : 1 }}><Redo2 size={14} /></button>
          <button type="button" onClick={saveProjectLocal} style={toolButton} title="Save project"><Save size={14} /></button>
          <button type="button" onClick={exportGlb} style={toolButton} title="Export GLB"><ArrowDownToLine size={14} /></button>
          <button type="button" onClick={exportGltf} style={toolButton} title="Export GLTF">GLTF</button>
          <button type="button" onClick={exportPng} style={toolButton} title="Export viewport PNG">PNG</button>
          <button type="button" onClick={resetStageView} style={activeTool} title="Restore the full stage default view"><RotateCcw size={14} /> Reset View</button>
        </div>
        <StageViewport
          surfaces={project.surfaces}
          stageObjects={viewportStageObjects}
          pixelMapSettings={pixelMapSettings}
          screenContent={screenContent}
          selectedEntityId={selectedEntityId}
          selectedSurfaceId={selectedSurfaceId}
          look={look}
          cameraView={cameraView}
          toolMode={toolMode}
          showGuides={showGuides}
          show={show}
          showLighting={showLighting}
          blackout={blackout}
          strobe={strobe}
          lightIntensity={lightIntensity}
          beamEffect={beamEffect}
          showSpeed={showSpeed}
          controlMode={controlMode}
          snap={snap}
          darkEnvironment={darkEnvironment}
          cameraResetToken={cameraResetToken}
          focusToken={focusToken}
          onReady={() => { setStageReady(true); }}
          onSelect={setSelectedEntityId}
          onTransformEnd={(id, transform) => {
            const item = stageObjects.find((object) => `object:${object.id}` === id || `screen:${object.surfaceId}` === id);
            if (!item) return;
            const patch = { x: transform.position.x, y: transform.position.y, z: transform.position.z,
              rx: THREE.MathUtils.radToDeg(transform.rotation.x), ry: THREE.MathUtils.radToDeg(transform.rotation.y), rz: THREE.MathUtils.radToDeg(transform.rotation.z),
              sx: transform.scale.x, sy: transform.scale.y, sz: transform.scale.z };
            if (item.surfaceId) {
              updateStageObject(item.id, patch);
              const surface = project.surfaces.find((value) => value.id === item.surfaceId);
              if (surface) {
                const cab = getCabinetProfile(surface.cabinetProfileId);
                useProjectStore.getState().updateSurface(surface.id, {
                  originXMm: Math.round((patch.x - surface.columns * cab.widthMm / 2000) * 1000),
                  originYMm: Math.round(-patch.z * 1000),
                  elevationMm: Math.round((patch.y - surface.rows * cab.heightMm / 2000) * 1000),
                });
              }
            } else updateStageObject(item.id, patch);
          }}
        />
        {!stageReady && <div style={{ position: 'absolute', zIndex: 5, inset: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: 'rgba(9,13,18,.88)', pointerEvents: 'none' }}>
          <style>{'@keyframes stagex-loading-pulse{0%{opacity:.35;transform:scale(.82)}100%{opacity:1;transform:scale(1.12)}}'}</style>
          <BrandLogo variant="primary" height={48} />
          <div style={{ color: '#89939f', fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>POWERED BY {BRAND.name}</div>
          <div style={{ display: 'flex', gap: 6 }}>{[0, 1, 2].map((dot) => <span key={dot} style={{ width: 6, height: 6, borderRadius: '50%', background: BRAND.colors.green, animation: `stagex-loading-pulse .65s ${dot * .15}s ease-in-out infinite alternate` }} />)}</div>
        </div>}
        <div aria-label="3D viewport toolbar" style={{ position: 'absolute', zIndex: 4, right: 12, top: 82, display: 'grid', gap: 6, padding: 7, borderRadius: 24, border: '1px solid #303744', background: 'rgba(10,12,18,.88)', boxShadow: '0 12px 28px rgba(0,0,0,.35)' }}>
          <button type="button" aria-label="Toggle environment" title="Toggle dark / light environment" onClick={() => setDarkEnvironment((value) => !value)} style={toolButton}>{darkEnvironment ? <Moon size={15} /> : <Sun size={15} />}</button>
          <button type="button" aria-label="Toggle stage lights" title="Toggle stage lighting" onClick={() => setShowLighting((value) => !value)} style={showLighting ? activeTool : toolButton}><Lightbulb size={15} /></button>
          <button type="button" aria-label="Move tool" title="Move (W)" onClick={() => setToolMode('translate')} style={toolMode === 'translate' ? activeTool : toolButton}><Move3D size={15} /></button>
          <button type="button" aria-label="Rotate tool" title="Rotate (E)" onClick={() => setToolMode('rotate')} style={toolMode === 'rotate' ? activeTool : toolButton}><Rotate3D size={15} /></button>
          <button type="button" aria-label="Scale tool" title={selectedScreen ? 'Resize LED panels in the 2D Pixel Map inspector' : 'Scale (R)'} disabled={!!selectedScreen} onClick={() => setToolMode('scale')} style={toolMode === 'scale' ? activeTool : toolButton}><Maximize2 size={15} /></button>
          <button type="button" aria-label="Toggle snapping" title={snap ? 'Turn grid snapping off' : 'Turn grid snapping on'} onClick={() => setSnap((value) => !value)} style={snap ? activeTool : toolButton}><Magnet size={15} /></button>
          <button type="button" aria-label="Toggle grid" title="Toggle measurement grid" onClick={() => setShowGuides((value) => !value)} style={showGuides ? activeTool : toolButton}><Layers size={15} /></button>
          <button type="button" aria-label="Focus selected object" title="Focus selected object (F)" onClick={() => setFocusToken((value) => value + 1)} style={toolButton}><Focus size={15} /></button>
          <button type="button" aria-label="Fullscreen stage" title="Fullscreen" onClick={() => { const element = viewportSectionRef.current; if (document.fullscreenElement) void document.exitFullscreen(); else void element?.requestFullscreen(); }} style={toolButton}><Maximize2 size={15} /></button>
        </div>
        {message && <div role="status" style={{ position: 'absolute', zIndex: 6, left: '50%', bottom: 12, transform: 'translateX(-50%)', maxWidth: 'calc(100% - 24px)', padding: '8px 12px', border: '1px solid #7f3445', borderRadius: 7, background: 'rgba(30,13,20,.94)', color: '#ffd5dc', fontSize: 11, boxShadow: '0 8px 24px rgba(0,0,0,.32)' }}>{message}</div>}
      </section>

      <aside style={{ ...panelStyle, borderRight: 0, borderLeft: '1px solid #2b2f38' }}>
        <div style={{ padding: 14, borderBottom: '1px solid #2b2f38' }}>
          <div style={sectionTitle}>INSPECTOR</div>
          <div style={{ fontWeight: 700, fontSize: 15, marginTop: 8 }}>{selectedScreen?.name ?? selectedObject?.name ?? 'Select a stage object'}</div>
          {selectedScreen && <>
            <div style={{ color: '#a9b1c4', fontSize: 11, marginTop: 4 }}>{selectedScreen.columns} × {selectedScreen.rows} panels · {selectedScreen.columns * selectedScreen.rows} cabinets</div>
            <div style={{ color: '#a9b1c4', fontSize: 11, marginTop: 4 }}>{selectedScreen.columns * getCabinetProfile(selectedScreen.cabinetProfileId).pixelsW} × {selectedScreen.rows * getCabinetProfile(selectedScreen.cabinetProfileId).pixelsH} px</div>
          </>}
        </div>
        {(selectedScreen || selectedObject) && (() => {
          const item = selectedScreen ? stageObjects.find((object) => object.surfaceId === selectedScreen.id) : selectedObject;
          if (!item) return null;
          const numberField = (label: string, field: keyof StageObject) => <label key={field} style={inspectorField}><span>{label}</span><input aria-label={label} type="number" step={field === 'rx' || field === 'ry' || field === 'rz' ? 1 : .1} value={Number(item[field] ?? 0)} onChange={(event) => updateSelected({ [field]: Number(event.target.value) })} style={controlStyle} /></label>;
          return <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {numberField('X · m', 'x')}{numberField('Y · m', 'y')}{numberField('Z · m', 'z')}
            {numberField('Pitch · °', 'rx')}{numberField('Yaw · °', 'ry')}{numberField('Roll · °', 'rz')}
            {!selectedScreen && <>{numberField('Scale X', 'sx')}{numberField('Scale Y', 'sy')}{numberField('Scale Z', 'sz')}</>}
            {!selectedScreen && <>{numberField('Width · m', 'width')}{numberField('Height · m', 'height')}{numberField('Depth · m', 'depth')}{numberField('Count', 'count')}</>}
            {!selectedScreen && isLightingObject(item) && <label style={{ ...inspectorField, gridColumn: '1 / -1' }}><span>Fixture / beam color</span><input aria-label="Light color" type="color" value={item.color ?? look.edge} onChange={(event) => updateSelected({ color: event.target.value })} style={{ ...controlStyle, height: 34, padding: 3 }} /></label>}
            {!selectedScreen && isLightingObject(item) && <>
              <div style={{ gridColumn: '1 / -1', color: '#89939f', fontSize: 10, letterSpacing: 1, marginTop: 3 }}>BEAM AIM POINT · METRES</div>
              {numberField('Aim X · m', 'targetX')}{numberField('Aim Y · m', 'targetY')}{numberField('Aim Z · m', 'targetZ')}
            </>}
            {!selectedScreen && ['chair', 'sofa', 'table'].includes(item.kind) && <label style={{ ...inspectorField, gridColumn: '1 / -1' }}><span>{item.kind === 'table' ? 'Surface material color' : 'Upholstery color'}</span><input aria-label="Furniture material color" type="color" value={item.color ?? (item.kind === 'table' ? '#8e603f' : '#30313b')} onChange={(event) => updateSelected({ color: event.target.value })} style={{ ...controlStyle, height: 34, padding: 3 }} /></label>}
            {selectedScreen && <label style={{ ...inspectorField, gridColumn: '1 / -1', padding: 9, border: '1px solid #303644', borderRadius: 7, background: '#171c25' }}><span>LED MEDIA · {item.mediaUrl ? `${item.mediaType?.toUpperCase()} ASSIGNED` : 'NO MEDIA'}</span><input aria-label="Assign image or video to LED screen" type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => updateSelected({ mediaUrl: String(reader.result), mediaType: file.type.startsWith('video/') ? 'video' : 'image' }); reader.readAsDataURL(file); }} style={{ ...controlStyle, width: '100%' }} />{item.mediaUrl && <button type="button" onClick={() => updateSelected({ mediaUrl: undefined, mediaType: undefined })} style={{ ...toolButton, marginTop: 5 }}>Clear assigned media</button>}<small style={{ color: '#89939f' }}>Images and browser supported videos map onto the selected LED surface.</small></label>}
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 7, marginTop: 4 }}>
              <button type="button" onClick={() => updateSelected({ visible: !item.visible })} style={toolButton}>{item.visible ? <Eye size={14} /> : <EyeOff size={14} />}{item.visible ? 'Visible' : 'Hidden'}</button>
              <button type="button" onClick={() => selectedScreen ? useProjectStore.getState().removeSurface(selectedScreen.id) : removeStageObject(item.id)} style={{ ...toolButton, color: '#fca5a5' }}><Trash2 size={14} /> Remove</button>
            </div>
          </div>;
        })()}
        <div style={{ borderTop: '1px solid #2b2f38', padding: 14 }}>
          <div style={sectionTitle}>LIGHTING PREVIEW</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 10 }}>
            {Object.entries(LOOKS).map(([name, value]) => <button key={name} type="button" onClick={() => setStageLook(name)} style={{ ...toolButton, borderColor: stageLook === name ? value.fill : '#303644', color: stageLook === name ? value.fill : '#d4d9e5' }}>{name}</button>)}
          </div>
          <div style={{ marginTop: 13, color: '#a9b1c4', fontSize: 11 }}>Stage objects, screen placement, and lighting look are saved with the project.</div>
        </div>
      </aside>

      {setupDraft && <StageSetupModal
        config={setupDraft}
        onChange={(patch) => setSetupDraft((current) => current ? { ...current, ...patch } : current)}
        onCancel={() => setSetupDraft(null)}
        onApply={applyStageSetup}
      />}
    </div>
  );
};

interface StageViewportProps {
  surfaces: ReturnType<typeof useProjectStore.getState>['project']['surfaces'];
  stageObjects: StageObject[];
  pixelMapSettings: PixelMapSettings;
  screenContent: 'Stage Artwork' | 'Pixel Map';
  selectedEntityId: string | null;
  selectedSurfaceId: string | null;
  look: { key: string; fill: string; edge: string };
  cameraView: string;
  toolMode: 'translate' | 'rotate' | 'scale';
  showGuides: boolean;
  show: boolean;
  showLighting: boolean;
  blackout: boolean;
  strobe: boolean;
  lightIntensity: number;
  beamEffect: number;
  showSpeed: number;
  controlMode: 'Auto' | 'Manual' | 'Fixed';
  snap: boolean;
  darkEnvironment: boolean;
  cameraResetToken: number;
  focusToken: number;
  onReady: () => void;
  onSelect: (id: string | null) => void;
  onTransformEnd: (id: string, object: THREE.Object3D) => void;
}

const StageViewport: React.FC<StageViewportProps> = ({ surfaces, stageObjects, pixelMapSettings, screenContent, selectedEntityId, selectedSurfaceId, look, cameraView, toolMode, showGuides, show, showLighting, blackout, strobe, lightIntensity, beamEffect, showSpeed, controlMode, snap, darkEnvironment, cameraResetToken, focusToken, onReady, onSelect, onTransformEnd }) => {
  const [modelRevision, setModelRevision] = useState(0);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orbitRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const entitiesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const modelGroupsRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const dynamicRef = useRef<THREE.Object3D[]>([]);
  const helperRef = useRef<THREE.GridHelper | null>(null);
  const floorRef = useRef<THREE.Mesh | null>(null);
  const beamsRef = useRef<THREE.Group | null>(null);
  const onTransformRef = useRef(onTransformEnd);
  const onSelectRef = useRef(onSelect);
  const lightingStateRef = useRef({ show, showLighting, blackout, strobe, lightIntensity, controlMode, beamEffect, showSpeed, stageObjects });
  onTransformRef.current = onTransformEnd;
  onSelectRef.current = onSelect;
  lightingStateRef.current = { show, showLighting, blackout, strobe, lightIntensity, controlMode, beamEffect, showSpeed, stageObjects };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080914');
    scene.fog = new THREE.Fog('#080914', 45, 100);
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
    camera.position.set(14, 10, 24);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; renderer.domElement.style.display = 'block';

    const hemi = new THREE.HemisphereLight('#a2c2ff', '#17101f', 2.1); scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffffff', 3.1); key.position.set(-8, 17, 12); key.castShadow = true; scene.add(key);
    const rim = new THREE.PointLight('#774bff', 22, 34); rim.position.set(9, 8, -5); scene.add(rim);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ color: '#11131b', roughness: .86, metalness: .1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.12; floor.receiveShadow = true; scene.add(floor); floorRef.current = floor;
    const grid = new THREE.GridHelper(80, 80, '#26344d', '#19202d'); grid.userData.stageEditorHelper = true; grid.position.y = -.09; scene.add(grid); helperRef.current = grid;
    const beams = new THREE.Group(); scene.add(beams); beamsRef.current = beams;
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.set(0, 3.6, 0); orbit.enableDamping = true; orbit.dampingFactor = .08; orbit.minDistance = 4; orbit.maxDistance = 80; orbit.maxPolarAngle = Math.PI * .49; orbit.update();
    const transform = new TransformControls(camera, renderer.domElement);
    transform.setSize(.72);
    const transformHelper = transform.getHelper();
    transformHelper.userData.stageEditorHelper = true;
    scene.add(transformHelper);
    transform.addEventListener('dragging-changed', (event) => {
      orbit.enabled = !event.value;
      if (!event.value && transform.object?.userData.entityId) onTransformRef.current(String(transform.object.userData.entityId), transform.object);
    });
    transform.addEventListener('objectChange', () => { renderer.render(scene, camera); });
    transform.setMode('translate');
    sceneRef.current = scene; rendererRef.current = renderer; cameraRef.current = camera; orbitRef.current = orbit; transformRef.current = transform;
    (window as Window & { __riggridStageScene?: THREE.Scene }).__riggridStageScene = scene;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pick = (event: MouseEvent) => {
      if (transform.dragging || !host) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([...entitiesRef.current.values()], true);
      const entity = hits.map((hit) => {
        let object: THREE.Object3D | null = hit.object;
        while (object && !object.userData.entityId) object = object.parent;
        return object?.userData.entityId as string | undefined;
      }).find(Boolean);
      onSelectRef.current(entity ?? null);
    };
    renderer.domElement.addEventListener('click', pick);

    const loader = new GLTFLoader();
    loader.load(`${import.meta.env.BASE_URL}assets/prism-stage-solar-echo.glb`, (gltf) => {
      const model = gltf.scene;
      model.traverse((object) => {
        const normalizedName = object.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normalizedName === 'ledwall' || normalizedName === 'sidepair') object.visible = false;
        if ((object as THREE.Mesh).isMesh) { (object as THREE.Mesh).castShadow = true; (object as THREE.Mesh).receiveShadow = true; }
      });
      scene.add(model);
      const named = new Map<string, THREE.Object3D[]>();
      model.traverse((object) => {
        if (!object.name) return;
        named.set(object.name, [...(named.get(object.name) ?? []), object]);
      });
      const normalizedNodeName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const findNodes = (requested: string) => named.get(requested)
        ?? [...named.entries()].find(([name]) => normalizedNodeName(name) === normalizedNodeName(requested))?.[1];
      const beamBank = findNodes('Beam bank')?.[0];
      const fixtureGroups: THREE.Group[] = [];
      if (beamBank) {
        const fixtureMeshes = beamBank.children.slice(0, 24);
        for (let index = 0; index < 12; index += 1) {
          const body = fixtureMeshes[index * 2]; const lens = fixtureMeshes[index * 2 + 1];
          if (!body || !lens) continue;
          const bodyMesh = body as THREE.Mesh; const lensMesh = lens as THREE.Mesh;
          const fixture = new THREE.Group(); fixture.name = `Moving Head ${String(index + 1).padStart(2, '0')}`;
          const origin = body.position.clone();
          beamBank.remove(body, lens);
          for (const mesh of [bodyMesh, lensMesh]) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            const cloned = materials.map((material) => material.clone());
            mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
          }
          lensMesh.userData.lightColorSurface = true;
          body.position.sub(origin); lens.position.sub(origin);
          fixture.add(body, lens);
          const hitTarget = new THREE.Mesh(
            new THREE.BoxGeometry(.82, .62, .72),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false }),
          );
          hitTarget.name = `Moving Head ${String(index + 1).padStart(2, '0')} selection target`;
          fixture.add(hitTarget); fixture.position.copy(origin); beamBank.add(fixture); fixtureGroups.push(fixture);
        }
      }
      modelGroupsRef.current.clear();
      for (const item of useProjectStore.getState().stageObjects) {
        if (!item.modelNode) continue;
        const parentNode = findNodes(item.modelNode)?.[item.modelOccurrence ?? 0];
        const node = item.modelChildIndex === undefined ? parentNode : fixtureGroups[item.modelChildIndex];
        if (node) modelGroupsRef.current.set(item.id, node);
      }
      setModelRevision((revision) => revision + 1);
      onReady();
    }, undefined, () => onReady());

    const resize = new ResizeObserver(() => {
      if (!hostRef.current) return;
      const width = Math.max(1, hostRef.current.clientWidth); const height = Math.max(1, hostRef.current.clientHeight);
      camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
    });
    resize.observe(host);
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const time = clock.getElapsedTime();
      if (beamsRef.current) {
        const controls = lightingStateRef.current;
        if (controls.show && controls.controlMode === 'Auto') {
          beamsRef.current.rotation.y = 0;
          beamsRef.current.traverse((object) => {
            if (!(object instanceof THREE.SpotLight) || !object.userData.fixtureId || !object.target) return;
            const item = controls.stageObjects.find((fixture) => fixture.id === object.userData.fixtureId);
            if (!item) return;
            const index = Math.max(0, item.modelChildIndex ?? controls.stageObjects.filter(isLightingObject).indexOf(item));
            const phase = time * controls.showSpeed + index * .55;
            const amplitude = Math.max(1, Math.abs(item.x) * .7 + 2);
            let x = 0; let z = 2.5;
            if (controls.beamEffect === 1) { x = Math.sin(phase) * amplitude; z = 1.5 + Math.cos(phase * .7) * 2; }
            else if (controls.beamEffect === 2) { x = Math.sin(phase) * amplitude * (index % 2 ? 1 : -1); z = 2.5; }
            else if (controls.beamEffect === 3) { x = Math.sin(phase * .8) * amplitude * (index % 2 ? 1 : -1); z = 3; }
            else if (controls.beamEffect === 4) { x = Math.sin(time * controls.showSpeed + index * .8) * amplitude; z = 1.7; }
            else if (controls.beamEffect === 5) { x = Math.sin(phase * .45) * amplitude * .7; z = 2.5 + Math.cos(phase * .35); }
            else { x = Math.sin(phase * 1.4) * amplitude * (index % 2 ? 1 : -1); z = 1 + Math.abs(Math.cos(phase)) * 4; }
            object.target.position.set(item.x + x, item.targetY ?? .2, item.z + z);
          });
        }
        const pulseOff = controls.strobe && Math.floor(time * 12) % 2 === 0;
        beamsRef.current.traverse((object) => {
          if (object instanceof THREE.SpotLight) object.intensity = controls.blackout || !controls.showLighting || pulseOff ? 0 : controls.lightIntensity / 100 * (controls.show ? 450 : 180);
        });
      }
      orbit.update(); renderer.render(scene, camera);
    });
    const width = Math.max(1, host.clientWidth); const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
    return () => {
      resize.disconnect(); renderer.domElement.removeEventListener('click', pick); renderer.setAnimationLoop(null);
      transform.dispose(); orbit.dispose();
      for (const child of dynamicRef.current) disposeTree(child);
      renderer.dispose(); renderer.domElement.remove();
      sceneRef.current = null; rendererRef.current = null; cameraRef.current = null; orbitRef.current = null; transformRef.current = null;
      delete (window as Window & { __riggridStageScene?: THREE.Scene }).__riggridStageScene;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current; const renderer = rendererRef.current; const camera = cameraRef.current; const transform = transformRef.current;
    if (!scene || !renderer || !camera || !transform) return;
    const accent = new THREE.Color(look.fill);
    const environmentColor = darkEnvironment ? '#080914' : '#aeb8c8';
    scene.background = new THREE.Color(environmentColor);
    if (scene.fog) scene.fog.color.set(environmentColor);
    const floorMaterial = floorRef.current?.material as THREE.MeshStandardMaterial | undefined;
    floorMaterial?.color.set(darkEnvironment ? '#11131b' : '#707782');
    const gridMaterial = helperRef.current?.material;
    if (Array.isArray(gridMaterial)) {
      gridMaterial[0]?.color.set(darkEnvironment ? '#26344d' : '#aeb4bd');
      gridMaterial[1]?.color.set(darkEnvironment ? '#19202d' : '#c0c5cc');
    }
    const named = modelGroupsRef.current;
    for (const [id, object] of named) {
      const item = stageObjects.find((entry) => entry.id === id);
      if (!item) { object.visible = false; continue; }
      object.visible = item.visible;
      object.position.set(item.x, item.y, item.z);
      object.rotation.set(THREE.MathUtils.degToRad(item.rx), THREE.MathUtils.degToRad(item.ry), THREE.MathUtils.degToRad(item.rz));
      object.scale.set(item.sx, item.sy, item.sz);
      object.userData.entityId = `object:${item.id}`;
      const itemColor = item.color;
      if (itemColor && isLightingObject(item)) object.traverse((part) => {
        if (!part.userData.lightColorSurface || !(part as THREE.Mesh).isMesh) return;
        const mesh = part as THREE.Mesh;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
          const colored = material as THREE.Material & { color?: THREE.Color; emissive?: THREE.Color; emissiveIntensity?: number };
          colored.color?.set(itemColor);
          colored.emissive?.set(itemColor);
          if (colored.emissiveIntensity !== undefined) colored.emissiveIntensity = 1.8;
        }
      });
    }
    for (const child of dynamicRef.current) { scene.remove(child); disposeTree(child); }
    dynamicRef.current = [];
    const entities = new Map<string, THREE.Object3D>();
    for (const item of stageObjects) {
      if (!item.visible || item.modelNode) continue;
      if (item.surfaceId) {
        const surface = surfaces.find((value) => value.id === item.surfaceId);
        if (!surface) continue;
        const cab = getCabinetProfile(surface.cabinetProfileId);
        const wall = new THREE.Group();
        const tex = createScreenTexture(surface, cab, pixelMapSettings, screenContent, item.mediaUrl, item.mediaType);
        const material = new THREE.MeshBasicMaterial({ map: tex ?? undefined, side: THREE.DoubleSide, toneMapped: false });
        const width = cab.widthMm / 1000; const height = cab.heightMm / 1000;
        const panelPath = getScreenPanelPath(surface, width);
        for (let col = 0; col < surface.columns; col += 1) {
          const pose = panelPath[col] ?? { x: (col - (surface.columns - 1) / 2) * width, z: 0, angle: 0 };
          for (let row = 0; row < surface.rows; row += 1) {
            const geo = new THREE.PlaneGeometry(width * .992, height * .992);
            const uv = geo.attributes.uv as THREE.BufferAttribute;
            const u0 = col / surface.columns; const u1 = (col + 1) / surface.columns;
            const v0 = 1 - (row + 1) / surface.rows; const v1 = 1 - row / surface.rows;
            uv.setXY(0, u0, v0); uv.setXY(1, u1, v0); uv.setXY(2, u0, v1); uv.setXY(3, u1, v1); uv.needsUpdate = true;
            const panel = new THREE.Mesh(geo, material);
            panel.position.set(pose.x, (surface.rows - 1) * height / 2 - row * height, pose.z);
            panel.rotation.y = -pose.angle;
            panel.castShadow = true;
            wall.add(panel);
          }
        }
        wall.position.set(item.x, item.y, item.z);
        wall.rotation.set(THREE.MathUtils.degToRad(item.rx), THREE.MathUtils.degToRad(item.ry), THREE.MathUtils.degToRad(item.rz));
        wall.userData.entityId = `screen:${surface.id}`;
        dynamicRef.current.push(wall); scene.add(wall); entities.set(`screen:${surface.id}`, wall);
      } else {
        const object = createPrimitive(item, look.edge);
        object.traverse((part) => { if ((part as THREE.Mesh).isMesh) (part as THREE.Mesh).castShadow = true; });
        dynamicRef.current.push(object); scene.add(object); entities.set(`object:${item.id}`, object);
      }
    }
    for (const [id, object] of named) {
      if (object.visible) entities.set(`object:${id}`, object);
    }
    entitiesRef.current = entities;
    const selected = selectedEntityId ? entities.get(selectedEntityId) : undefined;
    if (selected) {
      transform.attach(selected);
      transform.setMode(toolMode);
      transform.setTranslationSnap(snap ? .5 : null);
      transform.setRotationSnap(snap ? THREE.MathUtils.degToRad(15) : null);
      transform.setScaleSnap(snap ? .25 : null);
      transform.enabled = true;
    } else { transform.detach(); transform.enabled = false; }
    if (helperRef.current) helperRef.current.visible = showGuides;
    if (beamsRef.current) {
      beamsRef.current.clear();
      for (const item of stageObjects.filter(isLightingObject)) {
        if (!item.visible) continue;
        const entity = entities.get(`object:${item.id}`);
        const position = entity?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(item.x, item.y, item.z);
        const color = new THREE.Color(item.color ?? look.edge);
        const light = new THREE.SpotLight(color, blackout || !showLighting ? 0 : lightIntensity / 100 * (show ? 450 : 180), 32, .27, .78, 1.1);
        light.position.copy(position).add(new THREE.Vector3(0, -.12, 0));
        light.target.position.set(item.targetX ?? 0, item.targetY ?? .2, item.targetZ ?? 2.5);
        light.userData.fixtureId = item.id;
        light.lookAt(light.target.position);
        beamsRef.current.add(light, light.target);
      }
    }
    renderer.render(scene, camera);
  }, [surfaces, stageObjects, pixelMapSettings, screenContent, selectedEntityId, look, toolMode, showGuides, show, showLighting, blackout, lightIntensity, snap, darkEnvironment, modelRevision]);

  useEffect(() => {
    const camera = cameraRef.current; const orbit = orbitRef.current;
    if (!camera || !orbit) return;
    const presets: Record<string, THREE.Vector3> = {
      Orbit: new THREE.Vector3(14, 10, 24), Front: new THREE.Vector3(0, .25, 26),
      Isometric: new THREE.Vector3(14, 10, 24), Left: new THREE.Vector3(-26, 2, 0),
      Right: new THREE.Vector3(26, 2, 0), Rear: new THREE.Vector3(0, .25, -26),
      Top: new THREE.Vector3(.01, 28, .01), Bottom: new THREE.Vector3(.01, -24, .01),
    };
    const bounds = new THREE.Box3();
    sceneRef.current?.updateMatrixWorld(true);
    entitiesRef.current.forEach((object) => {
      if (object.visible) bounds.expandByObject(object);
    });
    if (!bounds.isEmpty()) {
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const verticalFov = THREE.MathUtils.degToRad(camera.fov);
      const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(.2, camera.aspect));
      const fitFov = Math.min(verticalFov, horizontalFov);
      const radius = Math.max(.5, size.length() / 2);
      const distance = radius / Math.sin(fitFov / 2) * .55;
      const direction = cameraView === 'Orbit' || cameraView === 'Isometric'
        ? new THREE.Vector3(1, .42, 1.7)
        : (presets[cameraView] ?? presets.Front);
      camera.position.copy(center).add(direction.normalize().multiplyScalar(distance));
      orbit.target.copy(center);
    } else {
      camera.position.copy(presets[cameraView] ?? presets.Front);
      orbit.target.set(0, 3.6, 0);
    }
    orbit.minPolarAngle = cameraView === 'Top' ? 0 : .01;
    orbit.maxPolarAngle = cameraView === 'Bottom' ? Math.PI : Math.PI * .49;
    orbit.update();
  }, [cameraView, cameraResetToken, modelRevision]);

  useEffect(() => {
    const camera = cameraRef.current; const orbit = orbitRef.current;
    const selected = selectedEntityId ? entitiesRef.current.get(selectedEntityId) : undefined;
    if (!camera || !orbit || !selected || focusToken === 0) return;
    const bounds = new THREE.Box3().setFromObject(selected);
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const distance = Math.max(4, size.length() * 1.45);
    const direction = camera.position.clone().sub(orbit.target);
    if (direction.lengthSq() < .001) direction.set(1, .6, 1);
    camera.position.copy(center).add(direction.normalize().multiplyScalar(distance));
    orbit.target.copy(center); orbit.update();
  }, [focusToken, selectedEntityId]);

  return <div ref={hostRef} role="img" aria-label="Interactive STAGEX PRO 3D stage preview" style={{ flex: 1, minHeight: 240, position: 'relative', background: '#080914', cursor: 'grab' }} />;
};

function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const mapped = material as THREE.Material & { map?: THREE.Texture };
      mapped.map?.dispose(); material.dispose();
    }
  });
}

const panelStyle: React.CSSProperties = { background: '#13151d', overflow: 'auto', borderRight: '1px solid #2b2f38', minWidth: 0 };
const sectionTitle: React.CSSProperties = { color: '#9ba5bb', fontSize: 10, letterSpacing: 1.6, fontWeight: 800 };
const toolButton: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '7px 9px', border: '1px solid #303644', borderRadius: 7, background: '#1c202b', color: '#d5d9e3', cursor: 'pointer', fontSize: 11 };
const activeTool: React.CSSProperties = { ...toolButton, background: '#27351f', color: '#c0fc73', borderColor: '#72964b' };
const tabStyle: React.CSSProperties = { ...toolButton, padding: '8px 4px' };
const activeTabStyle: React.CSSProperties = { ...activeTool, padding: '8px 4px' };
const objectRow: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 7, width: '100%', textAlign: 'left', padding: '8px 9px', marginTop: 5, border: '1px solid #303644', borderRadius: 6, background: '#1c202b', color: '#d5d9e3', cursor: 'pointer', fontSize: 11 };
const selectedRow: React.CSSProperties = { color: '#c0fc73', background: '#27351f', borderColor: '#72964b' };
const controlStyle: React.CSSProperties = { padding: '7px 8px', border: '1px solid #303644', borderRadius: 7, background: '#1c202b', color: '#edf0f6', minWidth: 0, fontSize: 11 };
const inspectorField: React.CSSProperties = { display: 'grid', gap: 4, color: '#a9b1c4', fontSize: 10 };
