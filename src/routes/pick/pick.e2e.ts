import { expect, test, type Page } from '@playwright/test';

// Picking needs a current session, so start one from the setup page first.
const startSession = async (page: Page) => {
  await page.goto('/new?players=4&time=60');
  await page.getByRole('button', { name: /Start with/ }).click();
  await expect(page).toHaveURL(/\/pick$/);
};

test('page loads with a game to consider', async ({ page }) => {
  await startSession(page);
  await expect(page.locator('h1.title')).not.toBeEmpty();
  await expect(page.getByRole('button', { name: 'Yes' })).toBeVisible();
});

test('nope brings up another pick', async ({ page }) => {
  await startSession(page);
  await page.getByRole('button', { name: 'Nope' }).click();
  await expect(page).toHaveURL(/\/pick$/);
  await expect(page.locator('h1.title')).not.toBeEmpty();
});
