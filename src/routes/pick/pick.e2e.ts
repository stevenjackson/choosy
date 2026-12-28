import { expect, test, type Page } from '@playwright/test';

// Picking needs a current session, so start one from the setup page first.
const startSession = async (page: Page) => {
  await page.goto('/new?players=4&time=60');
  await page.getByRole('button', { name: /Start with/ }).click();
  await expect(page).toHaveURL(/\/scout\/\d+$/);
};

// Opens the playtime trait. It's a link, so this works before the page has hydrated.
const openPlaytime = async (page: Page) => {
  await page.getByRole('link', { name: /Shorter, longer\?/ }).click();
  await expect(page.getByRole('button', { name: 'Just right', exact: true })).toBeVisible();
};

test('page loads with a game to consider', async ({ page }) => {
  await startSession(page);
  await expect(page.locator('h1.title')).not.toBeEmpty();
  await expect(page.getByRole('button', { name: 'Yes' })).toBeVisible();
});

// Shorter is only offered when a shorter game is still left, so move on until this game offers it.
const gameWithShorter = async (page: Page) => {
  for (let attempt = 0; attempt < 20; attempt++) {
    await openPlaytime(page);
    if (await page.getByRole('button', { name: 'Shorter', exact: true }).isVisible()) return;
    await page.goto('/pick');
  }
  throw new Error('No game offered Shorter');
};

test('picking shorter loads a new game', async ({ page }) => {
  await startSession(page);
  await gameWithShorter(page);
  const before = await page.locator('h1.title').textContent();
  await page.getByRole('button', { name: 'Shorter', exact: true }).click();
  await expect(page).toHaveURL(/\/scout\/\d+$/);
  await expect(page.locator('h1.title')).not.toHaveText(before ?? '');
});

test('just right stays on the same game', async ({ page }) => {
  await startSession(page);
  const gameUrl = page.url();
  await openPlaytime(page);
  await page.getByRole('button', { name: 'Just right', exact: true }).click();
  await expect(page).toHaveURL(gameUrl);
  await expect(page.getByRole('button', { name: 'Yes' })).toBeVisible();
});

test('nope brings up another pick', async ({ page }) => {
  await startSession(page);
  await page.getByRole('button', { name: 'Nope' }).click();
  await expect(page).toHaveURL(/\/scout\/\d+$/);
  await expect(page.locator('h1.title')).not.toBeEmpty();
});
