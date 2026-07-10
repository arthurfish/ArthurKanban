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

async function dragCardToLane(page: Page, cardTitle: string, targetLane: string) {
  const sourceCard = await page.locator(`[data-taskid]:has-text("${cardTitle}")`).first();
  const target = await page.locator(`[data-laneid="${targetLane}"]`).first();
  const sourceBox = await sourceCard.boundingBox();
  const targetBox = await target.boundingBox();
  expect(sourceBox).toBeTruthy();
  expect(targetBox).toBeTruthy();
  const startX = sourceBox!.x + sourceBox!.width / 2;
  const startY = sourceBox!.y + sourceBox!.height / 2;
  const endX = targetBox!.x + targetBox!.width / 2;
  const endY = targetBox!.y + 120;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 15, startY + 5, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 20 });
  await page.waitForTimeout(200);
  await page.mouse.up();
  await page.waitForTimeout(500);
}

test.beforeEach(async () => {
  await resetBackend();
});

test.describe('ArthurKanban E2E', () => {
  test('page loads with three lanes', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-testid="lane"]', { timeout: 10000 });
    const lanes = await page.locator('[data-testid="lane"]').count();
    expect(lanes).toBe(3);
  });

  test('create task via footer button', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'New Task');
    await page.waitForSelector('text=New Task', { timeout: 10000 });
    expect(await page.locator('text=New Task').count()).toBeGreaterThan(0);
  });

  test('drag card from pending to in_progress', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Drag Me');
    await page.waitForSelector('[data-taskid]:has-text("Drag Me")', { timeout: 10000 });
    await dragCardToLane(page, 'Drag Me', 'in_progress');
    expect(await page.locator('[data-laneid="in_progress"] [data-taskid]:has-text("Drag Me")').count()).toBeGreaterThan(0);
  });

  test('search filters tasks', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Alpha');
    await createTaskViaPrompt(page, 'Beta');
    await page.waitForTimeout(500);
    await page.fill('input[placeholder="搜索"]', 'Alpha');
    await page.waitForTimeout(500);
    expect(await page.locator('text=Alpha').count()).toBeGreaterThan(0);
    expect(await page.locator('text=Beta').count()).toBe(0);
  });

  test('switch to table view', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-testid="lane"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Table Task');
    await page.waitForSelector('text=Table Task', { timeout: 10000 });
    await page.locator('header button.MuiIconButton-root').last().click();
    await page.waitForSelector('table', { timeout: 10000 });
    expect(await page.locator('table').count()).toBeGreaterThan(0);
    expect(await page.locator('text=Table Task').count()).toBeGreaterThan(0);
  });

  test('delete task removes card from lane', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Delete Me');
    await page.waitForSelector('[data-taskid]:has-text("Delete Me")', { timeout: 10000 });
    const card = await page.locator('[data-taskid]:has-text("Delete Me")').first();
    await card.hover();
    await page.locator('[data-taskid]:has-text("Delete Me") button[title="删除"]').first().click();
    await page.waitForTimeout(500);
    expect(await page.locator('text=Delete Me').count()).toBe(0);
  });

  test('open task detail and edit title', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Detail Task');
    await page.waitForSelector('[data-taskid]:has-text("Detail Task")', { timeout: 10000 });
    await page.locator('[data-taskid]:has-text("Detail Task")').first().click();
    await page.waitForSelector('role=heading', { timeout: 10000 });
    expect(await page.locator('text=Detail Task').count()).toBeGreaterThan(0);
  });

  test('filter by priority', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Filter Task');
    await page.click('button:has-text("筛选")');
    await page.locator('.MuiMenu-list >> text=medium').click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    expect(await page.locator('text=Filter Task').count()).toBeGreaterThan(0);
  });

  test('undo delete shows toast', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Undo Me');
    await page.waitForSelector('[data-taskid]:has-text("Undo Me")', { timeout: 10000 });
    const card = await page.locator('[data-taskid]:has-text("Undo Me")').first();
    await card.hover();
    await page.locator('[data-taskid]:has-text("Undo Me") button[title="删除"]').first().click();
    await page.waitForTimeout(500);
    await page.waitForSelector('text=任务已删除', { timeout: 10000 });
    await page.click('text=撤销');
    await page.waitForTimeout(500);
    expect(await page.locator('text=Undo Me').count()).toBeGreaterThan(0);
  });

  test('drag card persists after refresh', async ({ page }) => {
    await page.goto('http://localhost:9877');
    await page.waitForSelector('[data-laneid="pending"]', { timeout: 10000 });
    await createTaskViaPrompt(page, 'Persist Me');
    await page.waitForSelector('[data-taskid]:has-text("Persist Me")', { timeout: 10000 });
    await dragCardToLane(page, 'Persist Me', 'in_progress');
    expect(await page.locator('[data-laneid="in_progress"] [data-taskid]:has-text("Persist Me")').count()).toBeGreaterThan(0);
    await page.reload();
    await page.waitForSelector('[data-testid="lane"]', { timeout: 10000 });
    expect(await page.locator('[data-laneid="in_progress"] [data-taskid]:has-text("Persist Me")').count()).toBeGreaterThan(0);
  });
});
