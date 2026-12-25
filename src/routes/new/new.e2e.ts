import { expect, test } from '@playwright/test';

test('setup shows the players and time from the URL', async ({ page }) => {
  await page.goto('/new?players=6&time=120');
  await expect(page.locator('output.value')).toHaveText('6');
  await expect(page.locator('#time-slider')).toHaveAttribute('aria-valuetext', '2 hours');
});

test('invalid values fall back to the defaults', async ({ page }) => {
  await page.goto('/new?players=9&time=61');
  await expect(page.locator('output.value')).toHaveText('4');
  await expect(page.locator('#time-slider')).toHaveAttribute('aria-valuetext', '1 hour');
});

test('increasing players keeps the time', async ({ page }) => {
  await page.goto('/new?players=4&time=90');
  await page.getByRole('link', { name: 'Increase players' }).click();
  await expect(page).toHaveURL(/players=5&time=90$/);
  await expect(page.locator('output.value')).toHaveText('5');
  await expect(page.locator('#time-slider')).toHaveAttribute('aria-valuetext', '1.5 hours');
});

test('solo is allowed and the minimum stops at one', async ({ page }) => {
  await page.goto('/new?players=1&time=240');
  await expect(page.locator('output.value')).toHaveText('1');
  await expect(page.locator('#time-slider')).toHaveAttribute('aria-valuetext', '4+ hours');
  await expect(page.getByRole('link', { name: 'Decrease players' })).toHaveAttribute(
    'aria-disabled',
    'true'
  );
});
