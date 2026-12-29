import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('XML export contains the current LED display and pixel dimensions', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Export & Share' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Resolume Arena Screen Setup/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.xml$/);
  const path = await download.path();
  if (!path) throw new Error('XML download did not produce a file');
  const xml = await readFile(path, 'utf8');
  expect(xml).toContain('<Screen name="CENTER"');
  expect(xml).toContain('width="1280" height="1280"');
});

test('native PNG export has the screen resolution as its image dimensions', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Export & Share' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /PNG Pixel Map/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const path = await download.path();
  if (!path) throw new Error('PNG download did not produce a file');
  const png = await readFile(path);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(1280);
  expect(png.readUInt32BE(20)).toBe(1280);
});
