import { getCabinetProfile } from '../hardware/registry.js';
import { ProjectConfig } from '../types.js';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a deterministic Resolume Arena Advanced Output XML preset
 * mapping each LedSurface as a distinct Screen/Slice in a unified composition.
 */
export function generateResolumeScreenSetupXml(project: ProjectConfig): string {
  let cursorX = 0;
  let totalCompWidth = 0;
  let maxCompHeight = 0;

  const surfaceRects = project.surfaces.map((surface) => {
    const cab = getCabinetProfile(surface.cabinetProfileId);
    const w = surface.columns * cab.pixelsW;
    const h = surface.rows * cab.pixelsH;
    const x = cursorX;
    cursorX += w;
    totalCompWidth += w;
    maxCompHeight = Math.max(maxCompHeight, h);
    return { surface, w, h, x, y: 0 };
  });

  const safeW = Math.max(1920, totalCompWidth);
  const safeH = Math.max(1080, maxCompHeight);

  const screenBlocks = surfaceRects
    .map(({ surface, w, h, x, y }, idx) => {
      const name = escapeXml(surface.name);
      return `    <Screen name="${name}" id="${idx + 1}" width="${w}" height="${h}">
      <layers>
        <Slice name="${name} - Main" id="${idx + 101}" enabled="1">
          <InputRect x="${x}" y="${y}" width="${w}" height="${h}" />
          <OutputRect x="0" y="0" width="${w}" height="${h}" />
        </Slice>
      </layers>
    </Screen>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<XmlState name="${escapeXml(project.name)}">
  <versionInfo name="STAGEX PRO" majorVersion="1" minorVersion="0" />
  <ScreenSetup name="${escapeXml(project.name)}" width="${safeW}" height="${safeH}" mode="${project.mode}">
${screenBlocks}
  </ScreenSetup>
</XmlState>
`;
}
