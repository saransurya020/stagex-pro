import { expect, Page } from '@playwright/test';

export async function openApp(page: Page) {
  await page.goto('/');
  await expect(page.locator('#root')).toBeVisible();
  await expect(page.locator('canvas').first()).toBeVisible();
}

export async function hoverMainDisplay(page: Page) {
  const canvas = page.locator('canvas').first();
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('2D workspace canvas has no visible bounds');
  // The demo CENTER screen is initially 10 × 10 panels at the workspace origin.
  await page.mouse.move(bounds.x + 682, bounds.y + 372);
  await expect(page.getByRole('button', { name: 'Add LED display top of CENTER' })).toHaveCSS('opacity', '1');
}
