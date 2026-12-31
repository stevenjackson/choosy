import { expect, test, type Page } from '@playwright/test';

const title = (page: Page) => page.locator('h1.title');
const askForMore = (page: Page) => page.getByRole('link', { name: 'Wait! Ask me 3 more' });

// Says Nope to this game, and waits until the page has moved on from it.
const nope = async (page: Page) => {
  const url = page.url();
  await page.getByRole('button', { name: 'Nope' }).click();
  await expect(page).not.toHaveURL(url);
};

// Starts a session and plays Scout until its interstitial. Scout takes at most five cards.
const finishScout = async (page: Page) => {
  await page.goto('/new?players=4&time=60');
  await page.getByRole('button', { name: /Start with/ }).click();
  await expect(page).toHaveURL(/\/scout\/\d+$/);
  for (let card = 0; card < 5 && !page.url().endsWith('/scout/done'); card++) await nope(page);
  await expect(page).toHaveURL(/\/scout\/done$/);
};

test('asking for more deals three games, counts them down, and offers more again', async ({
  page
}) => {
  await finishScout(page);
  await askForMore(page).click();

  for (const countdown of ['3 to go', '2 to go', 'Last one']) {
    await expect(page.getByRole('heading', { name: 'What about?' })).toContainText(countdown);
    await nope(page);
  }

  await expect(page).toHaveURL(/\/scout\/done$/);
  await expect(askForMore(page)).toBeVisible();
});

test('just right keeps the same game and the same count', async ({ page }) => {
  await finishScout(page);
  await askForMore(page).click();
  await expect(page).toHaveURL(/\/scout\/\d+\?until=\d+$/);
  const url = page.url();
  const game = (await title(page).textContent()) ?? '';

  await page.getByRole('link', { name: /Shorter, longer\?/ }).click();
  await page.getByRole('button', { name: 'Just right', exact: true }).click();

  await expect(page).toHaveURL(url);
  await expect(title(page)).toHaveText(game);
  await expect(page.getByRole('heading', { name: 'What about?' })).toContainText('3 to go');
});
