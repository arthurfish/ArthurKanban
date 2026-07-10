import { test, expect, Page } from '@playwright/test';

async function resetBackend() {
  await fetch('http://localhost:3001/reset', { method: 'POST' });
}

async function createTaskViaPrompt(page: Page, title: string) {
  page.once('dialog', async (dialog) => {
    if (dialog.type() === 'prompt') {
      await dialog.accept(title);
    }
  });
  await page.click('[data-laneid="pending"] button:has-text("添加卡片")');
  await page.waitForTimeout(300);
}

test.beforeEach(async () => {
  await resetBackend();
});

test.describe('ArthurKanban Increment 1 - S1~S5', () => {
  test('S1 dark mode toggle adds dark class to html', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-testid="app-header"]', { timeout: 10000 });
    // Initially light
    expect(await page.locator('html').getAttribute('class') ?? '').not.toContain('dark');
    await page.locator('[data-testid="theme-toggle"]').click();
    await page.waitForTimeout(300);
    const darkClass = await page.locator('html').getAttribute('class') ?? '';
    expect(darkClass).toContain('dark');
  });

  test('S2 shortcut isolated while typing in search', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-testid="global-search-input"]', { timeout: 10000 });
    await page.locator('[data-testid="global-search-input"]').focus();
    await page.keyboard.type('a');
    await page.waitForTimeout(300);
    // Input should contain "a"
    const value = await page.locator('[data-testid="global-search-input"]').inputValue();
    expect(value).toBe('a');
    // No new task card should have been created from the "a" shortcut
    const cards = await page.locator('[data-testid="task-card"]').count();
    expect(cards).toBe(0);
  });

  test('S3 shortcut s focuses search input', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-testid="global-search-input"]', { timeout: 10000 });
    // Click somewhere to ensure body focus (not an input)
    await page.locator('[data-testid="app-header"]').click();
    await page.waitForTimeout(200);
    await page.keyboard.press('s');
    await page.waitForTimeout(300);
    const active = await page.evaluate(() => {
      const el = document.activeElement;
      return el?.getAttribute('data-testid');
    });
    expect(active).toBe('global-search-input');
  });

  test('S4 offline read-only mode', async ({ page, context }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Offline Task');
    await page.waitForSelector('[data-taskid]:has-text("Offline Task")', { timeout: 10000 });

    // Emulate offline
    await context.setOffline(true);
    await page.waitForTimeout(500);

    // Offline banner visible
    await page.waitForSelector('[data-testid="offline-banner"]', { timeout: 10000 });

    // Add button should be disabled
    const addBtn = page.locator('[data-laneid="pending"] button:has-text("添加卡片")');
    await expect(addBtn).toBeDisabled();

    // Hover the card; delete button should not appear (readOnly hides it)
    const card = page.locator('[data-taskid]:has-text("Offline Task")').first();
    await card.hover();
    await page.waitForTimeout(300);
    const deleteBtns = await page.locator('[data-taskid]:has-text("Offline Task") button[title="删除"]').count();
    expect(deleteBtns).toBe(0);

    await context.setOffline(false);
  });

  test('S5 statistics view renders three charts', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-testid="lane"]', { timeout: 10000 });
    // Create some tasks so charts have data
    await createTaskViaPrompt(page, 'Stat A');
    await createTaskViaPrompt(page, 'Stat B');
    await page.waitForTimeout(500);

    // Switch to statistics view by cycling the view toggle (kanban -> table -> statistics)
    await page.locator('[data-testid="view-toggle"]').click(); // -> table
    await page.waitForTimeout(300);
    await page.locator('[data-testid="view-toggle"]').click(); // -> statistics
    await page.waitForTimeout(800);

    // ECharts renders into <canvas> inside a div with _echarts_instance_
    const chartContainers = await page.locator('canvas').count();
    expect(chartContainers).toBeGreaterThanOrEqual(3);
  });
});
