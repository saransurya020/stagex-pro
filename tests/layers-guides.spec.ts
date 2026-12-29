import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('layer toggles are independent and persist after reload', async ({ page }) => {
  await openApp(page);
  const area = page.getByText('Area & Physical Size').locator('..').getByRole('checkbox');
  const resolution = page.getByText(/Pixel Resolution/).locator('..').getByRole('checkbox');
  await expect(area).toBeChecked();
  await expect(resolution).toBeChecked();
  await area.uncheck();
  await expect(area).not.toBeChecked();
  await expect(resolution).toBeChecked();
  await page.reload();
  await expect(page.getByText('Area & Physical Size').locator('..').getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByText(/Pixel Resolution/).locator('..').getByRole('checkbox')).toBeChecked();
});
