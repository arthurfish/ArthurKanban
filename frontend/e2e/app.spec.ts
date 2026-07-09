import { test, expect } from '@playwright/test';

test('page loads and shows kanban lanes', async ({ page }) => {
  await page.goto('http://localhost:9877');
  await page.waitForSelector('[data-testid="lane"]', { timeout: 10000 });
  const lanes = await page.locator('[data-testid="lane"]').count();
  expect(lanes).toBe(3);
});
