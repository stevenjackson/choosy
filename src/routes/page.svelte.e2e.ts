import { expect, test } from '@playwright/test';

test('shows the signed-in page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'choosy' })).toBeVisible();
  await expect(page.getByText('Signed in as')).toBeVisible();
});

test('next game shows a recommendation from the catalog', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Next game' });
  const recommendation = page.getByTestId('recommendation');

  // A click before Svelte hydrates does nothing, so retry until the game appears.
  await expect(async () => {
    await button.click();
    await expect(recommendation).not.toBeEmpty({ timeout: 1000 });
  }).toPass();
});
