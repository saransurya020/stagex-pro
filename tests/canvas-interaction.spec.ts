import { expect, test } from '@playwright/test';
import { hoverMainDisplay, openApp } from './helpers';

test('four directional plus controls stay available while moving from the panel to each button', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  const directions = ['top', 'bottom', 'left', 'right'];
  for (const direction of directions) {
    const button = page.getByRole('button', { name: `Add LED display ${direction} of CENTER` });
    await expect(button).toHaveCSS('opacity', '1');
    const box = await button.boundingBox();
    if (!box) throw new Error(`${direction} add button has no bounds`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(button).toHaveCSS('opacity', '1');
  }
  await page.mouse.move(1200, 850);
  await expect(page.locator('[aria-label="Add LED display top of CENTER"]')).toHaveCSS('opacity', '0');
});

test('independent screen zoom changes only the selected display scale', async ({ page }) => {
  await openApp(page);
  await expect(page.getByText('100%', { exact: true })).toBeVisible();
  await page.getByTitle('Zoom In').click();
  await expect(page.getByText('118%', { exact: true })).toBeVisible();
  await page.getByTitle('Zoom Out').click();
  await expect(page.getByText('100%', { exact: true })).toBeVisible();
});

test('undo and redo restore display zoom changes', async ({ page }) => {
  await openApp(page);
  await page.getByTitle('Zoom In').click();
  await expect(page.getByText('118%', { exact: true })).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(page.getByText('100%', { exact: true })).toBeVisible();
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByText('118%', { exact: true })).toBeVisible();
});
