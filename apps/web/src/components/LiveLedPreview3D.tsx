import React, { useEffect, useRef, useState } from 'react';
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  GridHelper,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CabinetProfile, CurvatureSection, LedSurface } from '@riggrid/core';

type PreviewAngle = '3d' | 'front' | 'top' | 'rear';

interface LiveLedPreview3DProps {
  surface: LedSurface;
  cabinet: CabinetProfile;
  sections: CurvatureSection[];
  previewAngle: PreviewAngle;
  resetKey: number;
  baseColor: string;
  onOrbitStart: () => void;
}

interface OrbitState {
  yaw: number;
  pitch: number;
  zoom: number;
  targetX: number;
  targetY: number;
}

function calculateCurvature(sections: CurvatureSection[]) {
  const internal = sections.reduce(
    (total, section) => total + Math.max(0, section.columns - 1) * section.curveDeg,
    0
  );
  const boundaries = sections.slice(0, -1).reduce(
    (total, section, index) => total + (section.curveDeg + sections[index + 1].curveDeg) / 2,
    0
  );
  return internal + boundaries;
}

function calculateEdges(sections: CurvatureSection[], panelWidth: number) {
  const totalArc = calculateCurvature(sections);
  let angle = (totalArc * Math.PI) / 360;
  let x = 0;
  let z = 0;
  const edges = [{ x, z }];
  let placed = 0;
  const totalPanels = sections.reduce((total, section) => total + section.columns, 0);

  for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex += 1) {
    const section = sections[sectionIndex];
    const next = sections[sectionIndex + 1];
    for (let column = 0; column < section.columns; column += 1) {
      x += Math.cos(angle) * panelWidth;
      z += Math.sin(angle) * panelWidth;
      edges.push({ x, z });
      placed += 1;
      if (placed < totalPanels) {
        const jointAngle = column < section.columns - 1 || !next
          ? section.curveDeg
          : (section.curveDeg + next.curveDeg) / 2;
        angle -= (jointAngle * Math.PI) / 180;
      }
    }
  }

  return { edges, totalArc };
}

function createFrontTexture(surface: LedSurface, cabinet: CabinetProfile, color: string) {
  const canvas = document.createElement('canvas');
  const panelWidth = 160;
  const width = Math.min(4096, Math.max(640, surface.columns * panelWidth));
  const height = Math.min(4096, Math.max(640, surface.rows * panelWidth));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new CanvasTexture(canvas);

  const cellW = width / surface.columns;
  const cellH = height / surface.rows;
  const alt = new Color(color);
  alt.multiplyScalar(0.72);
  const altHex = `#${alt.getHexString()}`;

  for (let row = 0; row < surface.rows; row += 1) {
    for (let column = 0; column < surface.columns; column += 1) {
      const x = column * cellW;
      const y = row * cellH;
      ctx.fillStyle = (row + column) % 2 === 0 ? color : altHex;
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = 'rgba(8,18,45,0.8)';
      ctx.lineWidth = Math.max(2, width / 900);
      ctx.strokeRect(x, y, cellW, cellH);

      ctx.fillStyle = 'rgba(220,238,255,0.68)';
      ctx.font = `600 ${Math.max(12, Math.min(26, cellW * 0.18))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(row * surface.columns + column + 1).padStart(2, '0'), x + cellW / 2, y + cellH / 2);
    }
  }

  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.43;
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = Math.max(2, width / 720);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.setLineDash([width * 0.012, width * 0.009]);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.36)';
  ctx.lineWidth = Math.max(1, width / 1500);
  ctx.beginPath();
  ctx.moveTo(width * 0.14, height * 0.14);
  ctx.lineTo(width * 0.86, height * 0.86);
  ctx.moveTo(width * 0.86, height * 0.14);
  ctx.lineTo(width * 0.14, height * 0.86);
  ctx.stroke();

  const areaLabel = `${((surface.columns * cabinet.widthMm * surface.rows * cabinet.heightMm) / 1_000_000).toFixed(0)} m²  ${((surface.columns * cabinet.widthMm) / 1000).toFixed(1)} × ${((surface.rows * cabinet.heightMm) / 1000).toFixed(1)} m`;
  const panelLabel = `P${cabinet.pixelPitchMm}  ${cabinet.widthMm / 10} × ${cabinet.heightMm / 10} cm`;
  const badgeFont = Math.max(14, Math.min(27, width * 0.018));
  ctx.font = `800 ${badgeFont}px ui-monospace, monospace`;
  ctx.textBaseline = 'middle';
  const leftWidth = ctx.measureText(areaLabel).width + badgeFont;
  ctx.fillStyle = '#00dbad';
  ctx.fillRect(0, 0, leftWidth, badgeFont * 1.8);
  ctx.fillStyle = '#04130f';
  ctx.textAlign = 'left';
  ctx.fillText(areaLabel, badgeFont * 0.5, badgeFont * 0.9);
  const rightWidth = ctx.measureText(panelLabel).width + badgeFont;
  ctx.fillStyle = '#00dbad';
  ctx.fillRect(width - rightWidth, 0, rightWidth, badgeFont * 1.8);
  ctx.fillStyle = '#04130f';
  ctx.textAlign = 'right';
  ctx.fillText(panelLabel, width - badgeFont * 0.5, badgeFont * 0.9);

  const title = surface.name.toUpperCase();
  const titleFont = Math.max(38, Math.min(130, height * 0.11));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${titleFont}px "Arial Narrow", Impact, sans-serif`;
  const titleScale = (width * 0.72) / Math.max(1, ctx.measureText(title).width);
  ctx.save();
  ctx.translate(centerX, height * 0.43);
  ctx.scale(titleScale, 1);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.92)';
  ctx.lineWidth = Math.max(5, titleFont * 0.1);
  ctx.strokeText(title, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, 0, 0);
  ctx.restore();

  const resolution = `W ${surface.columns * cabinet.pixelsW} × H ${surface.rows * cabinet.pixelsH}`;
  const resolutionFont = Math.max(18, Math.min(35, height * 0.035));
  ctx.font = `700 ${resolutionFont}px ui-monospace, monospace`;
  const resolutionWidth = ctx.measureText(resolution).width + resolutionFont * 1.7;
  const resolutionY = height * 0.51;
  ctx.fillStyle = 'rgba(2,6,12,0.9)';
  ctx.fillRect(centerX - resolutionWidth / 2, resolutionY - resolutionFont * 0.8, resolutionWidth, resolutionFont * 1.6);
  ctx.fillStyle = '#e2e8f0';
  ctx.textBaseline = 'middle';
  ctx.fillText(resolution, centerX, resolutionY);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createRearTexture(columns: number, rows: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(512, columns * 96);
  canvas.height = Math.max(512, rows * 96);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#03070d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(100,116,139,0.28)';
    ctx.lineWidth = 2;
    for (let column = 0; column <= columns; column += 1) {
      const x = (column / columns) * canvas.width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let row = 0; row <= rows; row += 1) {
      const y = (row / rows) * canvas.height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export const LiveLedPreview3D: React.FC<LiveLedPreview3DProps> = ({
  surface,
  cabinet,
  sections,
  previewAngle,
  resetKey,
  baseColor,
  onOrbitStart,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<PerspectiveCamera | null>(null);
  const wallGroupRef = useRef<Group | null>(null);
  const gridRef = useRef<GridHelper | null>(null);
  const markerRef = useRef<Mesh | null>(null);
  const targetCameraRef = useRef(new Vector3());
  const cameraTargetRef = useRef(new Vector3());
  const orbitRef = useRef<OrbitState>({ yaw: -0.42, pitch: 0.2, zoom: 1, targetX: 0, targetY: 0 });
  const draggingRef = useRef<{ x: number; y: number; mode: 'orbit' | 'pan' } | null>(null);
  const [orbit, setOrbit] = useState<OrbitState>({ yaw: -0.42, pitch: 0.2, zoom: 1, targetX: 0, targetY: 0 });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      host.dataset.webglUnavailable = 'true';
      return;
    }

    const scene = new Scene();
    scene.background = new Color('#070a10');
    const camera = new PerspectiveCamera(36, 1, 0.1, 200);
    cameraRef.current = camera;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D LED wall preview');
    host.appendChild(renderer.domElement);

    const grid = new GridHelper(30, 60, new Color('#193244'), new Color('#101b26'));
    grid.position.y = -2.6;
    scene.add(grid);
    gridRef.current = grid;

    const wallGroup = new Group();
    scene.add(wallGroup);
    wallGroupRef.current = wallGroup;

    const markerGeometry = new BufferGeometry();
    markerGeometry.setAttribute('position', new Float32BufferAttribute([
      -0.22, 0.012, 0.1,
      0.22, 0.012, 0.1,
      0, 0.012, -0.28,
    ], 3));
    markerGeometry.computeVertexNormals();
    const marker = new Mesh(markerGeometry, new MeshBasicMaterial({ color: '#00dbad', side: DoubleSide }));
    marker.position.set(0, -2.65, 3.4);
    scene.add(marker);
    markerRef.current = marker;

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frameId = 0;
    const render = () => {
      frameId = window.requestAnimationFrame(render);
      camera.position.lerp(targetCameraRef.current, 0.14);
      camera.lookAt(cameraTargetRef.current);
      renderer.render(scene, camera);
    };
    render();

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      const textures = new Set<Texture>();
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof Line) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if ('map' in material && material.map) textures.add(material.map as Texture);
            material.dispose();
          });
        }
      });
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      cameraRef.current = null;
      wallGroupRef.current = null;
      gridRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const wallGroup = wallGroupRef.current;
    if (!wallGroup) return;
    const oldTextures = new Set<Texture>();
    for (const child of [...wallGroup.children]) {
      wallGroup.remove(child);
      if (child instanceof Mesh) {
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          if ('map' in material && material.map) oldTextures.add(material.map as Texture);
          material.dispose();
        });
      }
    }
    oldTextures.forEach((texture) => texture.dispose());

    const panelWidth = cabinet.widthMm / 1000;
    const panelHeight = cabinet.heightMm / 1000;
    const { edges } = calculateEdges(sections, panelWidth);
    const averageX = edges.reduce((sum, edge) => sum + edge.x, 0) / edges.length;
    const averageZ = edges.reduce((sum, edge) => sum + edge.z, 0) / edges.length;
    const frontTexture = createFrontTexture(surface, cabinet, baseColor);
    const rearTexture = createRearTexture(surface.columns, surface.rows);
    const columns = Math.max(1, surface.columns);
    const rows = Math.max(1, surface.rows);
    const gap = Math.min(panelWidth, panelHeight) * 0.012;
    const floorY = -(rows * panelHeight) / 2 - 0.08;
    if (gridRef.current) gridRef.current.position.y = floorY;
    if (markerRef.current) {
      const audienceEdge = Math.max(...edges.map((edge) => edge.z - averageZ));
      markerRef.current.position.set(0, floorY + 0.018, audienceEdge + 0.7);
    }

    for (let column = 0; column < columns; column += 1) {
      const edgeA = edges[column];
      const edgeB = edges[column + 1];
      const angle = Math.atan2(edgeB.z - edgeA.z, edgeB.x - edgeA.x);
      const centerX = (edgeA.x + edgeB.x) / 2 - averageX;
      const centerZ = (edgeA.z + edgeB.z) / 2 - averageZ;
      const normalX = -Math.sin(angle);
      const normalZ = Math.cos(angle);
      for (let row = 0; row < rows; row += 1) {
        const geometry = new PlaneGeometry(panelWidth - gap, panelHeight - gap);
        const uv = geometry.attributes.uv;
        for (let vertex = 0; vertex < uv.count; vertex += 1) {
          uv.setX(vertex, (column + uv.getX(vertex)) / columns);
          uv.setY(vertex, (rows - row - 1 + uv.getY(vertex)) / rows);
        }
        uv.needsUpdate = true;
        const y = (rows * panelHeight) / 2 - (row + 0.5) * panelHeight;
        const front = new Mesh(geometry, new MeshBasicMaterial({ map: frontTexture, side: DoubleSide }));
        front.position.set(centerX + normalX * 0.004, y, centerZ + normalZ * 0.004);
        front.rotation.y = -angle;
        wallGroup.add(front);

        const back = new Mesh(geometry, new MeshBasicMaterial({ map: rearTexture, side: DoubleSide }));
        back.position.set(centerX - normalX * 0.004, y, centerZ - normalZ * 0.004);
        back.rotation.y = -angle + Math.PI;
        wallGroup.add(back);
      }
    }
    wallGroup.position.y = 0;
  }, [surface, cabinet, sections, baseColor]);

  useEffect(() => {
    if (resetKey > 0) {
      const next = { yaw: -0.42, pitch: 0.2, zoom: 1, targetX: 0, targetY: 0 };
      orbitRef.current = next;
      setOrbit(next);
    }
  }, [resetKey]);

  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;
    let yaw = orbit.yaw;
    let pitch = orbit.pitch;
    if (previewAngle === 'front') {
      yaw = 0;
      pitch = 0.04;
    } else if (previewAngle === 'rear') {
      yaw = Math.PI;
      pitch = 0.04;
    } else if (previewAngle === 'top') {
      yaw = 0;
      pitch = 1.42;
    }
    camera.up.set(0, 1, 0);
    if (previewAngle === 'top') camera.up.set(0, 0, -1);
    const totalWidth = (surface.columns * cabinet.widthMm) / 1000;
    const totalHeight = (surface.rows * cabinet.heightMm) / 1000;
    const distance = (Math.max(totalWidth, totalHeight) * 2.15) / orbit.zoom;
    const horizontal = Math.cos(pitch) * distance;
    targetCameraRef.current.set(
      Math.sin(yaw) * horizontal,
      Math.sin(pitch) * distance,
      Math.cos(yaw) * horizontal
    );
    cameraTargetRef.current.set(orbit.targetX, orbit.targetY, 0);
  }, [previewAngle, orbit, surface.columns, surface.rows, cabinet.widthMm, cabinet.heightMm]);

  useEffect(() => {
    if (previewAngle === '3d') return;
    const next = { ...orbitRef.current, targetX: 0, targetY: 0 };
    orbitRef.current = next;
    setOrbit(next);
  }, [previewAngle]);

  const updateOrbit = (next: OrbitState) => {
    orbitRef.current = next;
    setOrbit(next);
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const handleWheel = (event: WheelEvent) => {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
      const factor = Math.exp(-event.deltaY * 0.0012);
      updateOrbit({ ...orbitRef.current, zoom: Math.max(0.45, Math.min(3, orbitRef.current.zoom * factor)) });
    };
    const preventContextMenu = (event: MouseEvent) => event.preventDefault();
    host.addEventListener('wheel', handleWheel, { passive: false });
    host.addEventListener('contextmenu', preventContextMenu);
    return () => {
      host.removeEventListener('wheel', handleWheel);
      host.removeEventListener('contextmenu', preventContextMenu);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={`${surface.name} LED display, ${surface.columns} by ${surface.rows} panels, ${previewAngle} view`}
      onPointerDown={(event) => {
        if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
        event.preventDefault();
        onOrbitStart();
        event.currentTarget.setPointerCapture(event.pointerId);
        draggingRef.current = { x: event.clientX, y: event.clientY, mode: event.button === 0 ? 'orbit' : 'pan' };
      }}
      onPointerMove={(event) => {
        const previous = draggingRef.current;
        if (!previous) return;
        const dx = event.clientX - previous.x;
        const dy = event.clientY - previous.y;
        draggingRef.current = { ...previous, x: event.clientX, y: event.clientY };
        if (previous.mode === 'orbit') {
          updateOrbit({
            ...orbitRef.current,
            yaw: orbitRef.current.yaw + dx * 0.008,
            pitch: Math.max(-1.45, Math.min(1.45, orbitRef.current.pitch - dy * 0.008)),
          });
        } else {
          const dimensions = Math.max(surface.columns * cabinet.widthMm / 1000, surface.rows * cabinet.heightMm / 1000);
          const worldPerPixel = dimensions * 2.15 / orbitRef.current.zoom / Math.max(1, event.currentTarget.clientHeight);
          updateOrbit({
            ...orbitRef.current,
            targetX: Math.max(-dimensions * 0.75, Math.min(dimensions * 0.75, orbitRef.current.targetX - dx * worldPerPixel)),
            targetY: Math.max(-dimensions * 0.75, Math.min(dimensions * 0.75, orbitRef.current.targetY + dy * worldPerPixel)),
          });
        }
      }}
      onPointerUp={(event) => {
        draggingRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={() => { draggingRef.current = null; }}
      style={{
        width: '100%',
        height: 'clamp(240px, 52vh, 520px)',
        minHeight: 0,
        overflow: 'hidden',
        background: '#070a10',
        cursor: draggingRef.current ? (draggingRef.current.mode === 'pan' ? 'move' : 'grabbing') : 'grab',
        touchAction: 'none',
      }}
    />
  );
};
