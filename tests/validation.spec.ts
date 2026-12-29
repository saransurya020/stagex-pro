import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('starter hardware stays in conceptual mode until cabinet datasheets are supplied', async ({ page }) => {
  await openApp(page);
  await expect(page.getByRole('button', { name: 'CONCEPT' })).toBeVisible();
  await page.getByRole('button', { name: /Data Routing/ }).click();
  await expect(page.getByText('CONCEPTUAL ESTIMATE · NOT FOR ENGINEERING SIGN-OFF')).toBeVisible();
  await expect(page.getByText(/uses unverified conceptual cabinet/)).toHaveCount(0);
  await expect(page.getByText(/cabinet curve limit not supplied/).first()).toBeVisible();
  await expect(page.getByText(/cabinet weight not supplied/).first()).toBeVisible();
});
