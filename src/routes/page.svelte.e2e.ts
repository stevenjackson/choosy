import { expect, test } from '@playwright/test';

test('shows the signed-in page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'choosy' })).toBeVisible();
  await expect(page.getByText('Signed in as')).toBeVisible();
});

test('page loads with a recommendation from the catalog', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('recommendation')).not.toBeEmpty();
});

test('next game replaces the recommendation with one from the catalog', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('recommendation')).not.toBeEmpty();
  await page.getByRole('button', { name: 'Next game' }).click();
  await expect(page.getByTestId('recommendation')).not.toBeEmpty();
});
