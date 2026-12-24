import { expect, test } from '@playwright/test';

test('home redirects to the new-session setup', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/new$/);
  await expect(page.getByRole('heading', { level: 1, name: 'What are we playing?' })).toBeVisible();
});

test('setup shows the players and time from the URL', async ({ page }) => {
  await page.goto('/new?players=6&time=120');
  await expect(page.getByLabel('6', { exact: true })).toBeChecked();
  await expect(page.getByLabel('2 hours')).toBeChecked();
});

test('invalid values fall back to the defaults', async ({ page }) => {
  await page.goto('/new?players=9&time=61');
  await expect(page.getByLabel('4', { exact: true })).toBeChecked();
  await expect(page.getByLabel('1 hour')).toBeChecked();
});

test('choosing a player count keeps the time', async ({ page }) => {
  await page.goto('/new?players=4&time=90');
  await page.getByLabel('5', { exact: true }).check();
  await expect(page).toHaveURL(/players=5&time=90$/);
  await expect(page.getByLabel('5', { exact: true })).toBeChecked();
  await expect(page.getByLabel('1 hr 30 min')).toBeChecked();
});

test('choosing a time keeps the player count', async ({ page }) => {
  await page.goto('/new?players=3&time=60');
  await page.getByLabel('4+ hours').check();
  await expect(page).toHaveURL(/players=3&time=240$/);
  await expect(page.getByLabel('3', { exact: true })).toBeChecked();
});

test('solo is allowed', async ({ page }) => {
  await page.goto('/new?players=1&time=240');
  await expect(page.getByLabel('1', { exact: true })).toBeChecked();
});
