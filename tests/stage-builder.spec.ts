import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test.setTimeout(60_000);

test('Stage View can add a lighting fixture and edit its transform', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /3D Stage/ }).click();
  await page.getByRole('button', { name: 'Lighting', exact: true }).click();
  await page.getByRole('button', { name: 'Moving Head Beam', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Moving Head Beam 1', exact: true })).toBeVisible();
  await expect(page.getByLabel('Scale X')).toBeVisible();
  await page.getByRole('button', { name: 'Scale tool' }).click();
  await expect(page.getByLabel('Scale tool')).toHaveAttribute('title', 'Scale (R)');
});

test('Stage View screen presets add a synchronized LED display and can switch content mode', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /3D Stage/ }).click();
  await page.getByRole('combobox', { name: 'LED screen content' }).selectOption({ label: 'Pixel Map' });
  await page.getByRole('button', { name: 'Screens', exact: true }).click();
  await page.getByRole('button', { name: 'Right LED Wall', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Right LED Wall', exact: true }).last()).toBeVisible();
  await expect(page.getByText('Right LED Wall', { exact: true }).last()).toBeVisible();
  await page.getByRole('combobox', { name: 'LED screen content' }).selectOption({ label: 'Stage Artwork' });
  await expect(page.getByRole('img', { name: 'Interactive STAGEX PRO 3D stage preview' })).toBeVisible();
});
