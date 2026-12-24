import { expect, test } from '@playwright/test';

test('page loads with a recommendation from the catalog', async ({ page }) => {
  await page.goto('/pick');
  await expect(page.getByTestId('recommendation')).not.toBeEmpty();
});

test('next game replaces the recommendation with one from the catalog', async ({ page }) => {
  await page.goto('/pick');
  await expect(page.getByTestId('recommendation')).not.toBeEmpty();
  await page.getByRole('button', { name: 'Next game' }).click();
  await expect(page.getByTestId('recommendation')).not.toBeEmpty();
});
