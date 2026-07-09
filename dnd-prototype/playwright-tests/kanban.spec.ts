import { test, expect, chromium } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const testResultsDir = path.join(process.cwd(), 'test-results');
if (!fs.existsSync(testResultsDir)) {
  fs.mkdirSync(testResultsDir, { recursive: true });
}

test('kanban drag and drop across lanes', async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  });

  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
  });

  const page = await context.newPage();
  await page.goto('http://localhost:9877');

  // Wait for the kanban board to render
  await page.waitForSelector('[data-taskid="task-1"]', { timeout: 10000 });

  // Take initial screenshot
  await page.screenshot({ path: path.join(testResultsDir, 'kanban-initial.png') });

  // Find source card using the data attribute
  const sourceCard = page.locator('[data-taskid="task-1"]');
  await expect(sourceCard).toBeVisible();

  // Find target lane body (the in_progress lane)
  const targetLane = page.locator('[data-laneid="in_progress"]');
  await expect(targetLane).toBeVisible();

  // Get bounding boxes
  const sourceBox = await sourceCard.boundingBox();
  const targetBox = await targetLane.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error('Could not get bounding boxes for drag');
  }

  // Start from the center of the source card
  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + sourceBox.height / 2;

  // Target: middle of the in_progress lane body, a bit below the header
  const endX = targetBox.x + targetBox.width / 2;
  const endY = targetBox.y + 120;

  console.log(`Drag from (${startX}, ${startY}) to (${endX}, ${endY})`);

  // Perform the drag using raw mouse events with enough distance to trigger activation
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  // Move a small distance first to satisfy activation constraint (distance: 5)
  await page.mouse.move(startX + 15, startY + 5, { steps: 5 });
  // Now drag over to the target lane
  await page.mouse.move(endX, endY, { steps: 20 });
  // Hold briefly then release
  await page.waitForTimeout(200);
  await page.mouse.up();

  // Wait for state update
  await page.waitForTimeout(1000);

  // Take after screenshot
  await page.screenshot({ path: path.join(testResultsDir, 'kanban-after-drag.png') });

  // Verify the card is no longer inside the pending lane (it moved)
  const pendingLane = page.locator('[data-laneid="pending"]');
  const inProgressLane = page.locator('[data-laneid="in_progress"]');

  const pendingHasCard = await pendingLane.locator('[data-taskid="task-1"]').count() > 0;
  const inProgressHasCard = await inProgressLane.locator('[data-taskid="task-1"]').count() > 0;

  console.log(`Pending has task-1: ${pendingHasCard}, In Progress has task-1: ${inProgressHasCard}`);

  expect(pendingHasCard).toBe(false);
  expect(inProgressHasCard).toBe(true);

  await browser.close();
});

test('kanban reorder within same lane', async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  });

  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
  });

  const page = await context.newPage();
  await page.goto('http://localhost:9877');

  // Wait for the kanban board to render
  await page.waitForSelector('[data-taskid="task-1"]', { timeout: 10000 });

  const sourceCard = page.locator('[data-taskid="task-1"]');
  const targetCard = page.locator('[data-taskid="task-2"]');
  await expect(sourceCard).toBeVisible();
  await expect(targetCard).toBeVisible();

  const sourceBox = await sourceCard.boundingBox();
  const targetBox = await targetCard.boundingBox();
  if (!sourceBox || !targetBox) {
    throw new Error('Could not get bounding boxes');
  }

  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + sourceBox.height / 2;
  const endX = targetBox.x + targetBox.width / 2;
  const endY = targetBox.y + targetBox.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 15, startY + 5, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 15 });
  await page.waitForTimeout(200);
  await page.mouse.up();

  await page.waitForTimeout(1000);

  await page.screenshot({ path: path.join(testResultsDir, 'kanban-reorder.png') });

  await browser.close();
});
