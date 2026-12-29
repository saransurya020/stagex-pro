import { getCabinetProfile } from '../hardware/registry.js';
import { ProjectConfig } from '../types.js';

/**
 * Generates an ASCII R12-compatible 1:1 millimeter DXF blueprint
 * with dedicated layers: STAGEX_SCREENS and STAGEX_LABELS.
 */
export function generateBlueprintDxf(project: ProjectConfig): string {
  const entities: string[] = [];

  for (const surface of project.surfaces) {
    const cab = getCabinetProfile(surface.cabinetProfileId);
    const totalW = surface.columns * cab.widthMm;
    const totalH = surface.rows * cab.heightMm;

    // Draw each cabinet rectangle on STAGEX_SCREENS
    for (let c = 0; c < surface.columns; c++) {
      for (let r = 0; r < surface.rows; r++) {
        const x1 = surface.originXMm + c * cab.widthMm;
        const y1 = surface.originYMm + r * cab.heightMm;
        const x2 = x1 + cab.widthMm;
        const y2 = y1 + cab.heightMm;

        entities.push(dxfLine('STAGEX_SCREENS', x1, y1, x2, y1));
        entities.push(dxfLine('STAGEX_SCREENS', x2, y1, x2, y2));
        entities.push(dxfLine('STAGEX_SCREENS', x2, y2, x1, y2));
        entities.push(dxfLine('STAGEX_SCREENS', x1, y2, x1, y1));
      }
    }

    // Surface label
    entities.push(
      dxfText(
        'STAGEX_LABELS',
        surface.originXMm,
        surface.originYMm + totalH + 250,
        150,
        `${surface.name} (${totalW}x${totalH}mm | ${surface.columns * cab.pixelsW}x${surface.rows * cab.pixelsH}px)`
      )
    );
  }

  return `0
SECTION
2
HEADER
9
$INSUNITS
70
4
0
ENDSEC
0
SECTION
2
ENTITIES
${entities.join('\n')}
0
ENDSEC
0
EOF
`;
}

function dxfLine(layer: string, x1: number, y1: number, x2: number, y2: number): string {
  return `0
LINE
8
${layer}
10
${x1.toFixed(2)}
20
${y1.toFixed(2)}
30
0.0
11
${x2.toFixed(2)}
21
${y2.toFixed(2)}
31
0.0`;
}

function dxfText(layer: string, x: number, y: number, height: number, text: string): string {
  const clean = text.replace(/[\r\n]/g, ' ');
  return `0
TEXT
8
${layer}
10
${x.toFixed(2)}
20
${y.toFixed(2)}
30
0.0
40
${height.toFixed(2)}
1
${clean}`;
}
