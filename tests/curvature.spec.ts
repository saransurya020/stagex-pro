import { expect, test } from '@playwright/test';
import { hoverMainDisplay, openApp } from './helpers';

test('curvature supports ±15°, section add/remove, locking, and reset', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  await page.getByTitle('Edit LED Display').click();

  const addDivision = page.getByRole('button', { name: /ADD DIVISION/ });
  await addDivision.click();
  const sliders = page.locator('input[type="range"]');
  await expect(sliders).toHaveCount(2);
  await expect(page.getByText(/SECTION B/)).toBeVisible();

  await sliders.first().press('End');
  await expect(sliders.first()).toHaveValue('15');
  await sliders.first().press('Home');
  await expect(sliders.first()).toHaveValue('-15');

  await page.getByTitle('Lock Section').first().click();
  await expect(sliders.first()).toBeDisabled();
  await page.getByTitle('Unlock Section').first().click();
  await expect(sliders.first()).toBeEnabled();

  await page.getByTitle('Remove section and merge its panels into the adjacent section').first().click();
  await expect(sliders).toHaveCount(1);
  await page.getByTitle(/Reset Curvature to Flat/).click();
  await expect(sliders.first()).toHaveValue('0');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
});

test('3D Stage follows the curved cabinet path from the 2D Pixel Map', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  await page.getByTitle('Edit LED Display').click();
  const slider = page.locator('input[type="range"]').first();
  await slider.press('End');
  await page.getByRole('button', { name: 'Save', exact: true }).last().click();
  await page.getByRole('button', { name: /3D Stage/ }).click();

  const depths = await page.waitForFunction(() => {
    const scene = (window as Window & { __riggridStageScene?: { traverse: (callback: (object: { userData?: { entityId?: string }; children?: Array<{ position: { x: number; z: number }; isMesh?: boolean }> }) => void) => void } }).__riggridStageScene;
    let wall: { children?: Array<{ position: { x: number; z: number }; isMesh?: boolean }> } | undefined;
    scene?.traverse((object) => { if (object.userData?.entityId === 'screen:surf-main') wall = object; });
    const columns = new Map<number, number[]>();
    for (const panel of wall?.children ?? []) {
      if (!panel.isMesh) continue;
      const key = Math.round(panel.position.x * 1000) / 1000;
      columns.set(key, [...(columns.get(key) ?? []), panel.position.z]);
    }
    const values = [...columns.entries()].map(([x, zs]) => ({ x, z: zs.reduce((sum, value) => sum + value, 0) / zs.length })).sort((a, b) => a.x - b.x);
    if (values.length < 3) return null;
    return { edgeDepth: (values[0].z + values.at(-1)!.z) / 2, centerDepth: values[Math.floor(values.length / 2)].z };
  });
  const result = await depths.jsonValue() as { edgeDepth: number; centerDepth: number };
  expect(result.centerDepth).toBeGreaterThan(result.edgeDepth);
});
