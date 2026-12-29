import { expect, test } from '@playwright/test';
import { hoverMainDisplay, openApp } from './helpers';

test('directional add opens a preconfigured display editor and Cancel removes the provisional display', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  await page.getByRole('button', { name: 'Add LED display right of CENTER' }).click();
  await expect(page.getByText('Edit LED Display', { exact: true })).toBeVisible();
  await expect(page.getByText('CENTER RIGHT', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Edit LED Display', { exact: true })).toHaveCount(0);
});

test('all four directional controls open the editor for the requested side', async ({ page }) => {
  await openApp(page);
  for (const direction of ['top', 'bottom', 'left', 'right']) {
    await hoverMainDisplay(page);
    await page.getByRole('button', { name: `Add LED display ${direction} of CENTER` }).click();
    await expect(page.getByText(`CENTER ${direction.toUpperCase()}`, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  }
});

test('existing display editor exposes panel specification, dimensions, curvature, and live preview', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  await page.getByTitle('Edit LED Display').click();
  await expect(page.getByText('Edit LED Display', { exact: true })).toBeVisible();
  await expect(page.getByText('PANEL SPECS', { exact: true })).toBeVisible();
  await expect(page.getByText('TOTAL DIMENSIONS', { exact: true })).toBeVisible();
  await expect(page.getByText('3D Physical Curvature')).toBeVisible();
  await expect(page.getByText('Live 3D Preview', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
});

test('P3.9 50 cm cabinets calculate a 5 m × 3 m screen as 15 m² and 1280 × 768 px', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  await page.getByTitle('Edit LED Display').click();
  await page.getByLabel('Dimension input unit').selectOption('meters');
  const width = page.getByLabel('WIDTH');
  const height = page.getByLabel('HEIGHT');
  await expect(width).toHaveValue('5');
  await expect(height).toHaveValue('5');
  await height.fill('3');
  await page.getByRole('button', { name: 'Accept', exact: true }).click();
  await expect(page.getByText('15 m²', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /10 by 6 panels/ })).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).last().click();
  await page.getByRole('button', { name: /3D Stage/ }).click();
  await expect(page.getByText('1280 × 768 px', { exact: true }).first()).toBeVisible();
});
