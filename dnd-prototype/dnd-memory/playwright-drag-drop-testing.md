---
name: playwright-drag-drop-testing
description: 使用 Playwright 测试 dnd-kit 拖拽功能的方法与示例
metadata: 
  node_type: memory
  type: reference
  originSessionId: 7385251c-fd21-4b02-9beb-77a76202a195
---

# Playwright 测试 dnd-kit 拖拽

## 环境准备

```bash
npm install -D @playwright/test
```

如果 `npx playwright install chromium` 下载失败（网络问题），可以使用**系统已安装的 Chrome**：

```ts
import { chromium } from '@playwright/test';

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
});
```

## 为什么不能使用 Playwright 的 dragTo

- `dragTo` 基于 HTML5 Drag & Drop API
- dnd-kit 默认使用 PointerSensor，监听 `pointerdown`/`pointermove`/`pointerup`
- 因此必须使用原始鼠标事件：`mouse.move()`、`mouse.down()`、`mouse.up()`

## 测试脚本示例

```ts
import { test, expect, chromium } from '@playwright/test';

test('kanban drag and drop across lanes', async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:9877');
  await page.waitForSelector('[data-taskid="task-1"]', { timeout: 10000 });

  const sourceCard = page.locator('[data-taskid="task-1"]');
  const targetLane = page.locator('[data-laneid="in_progress"]');

  const sourceBox = await sourceCard.boundingBox();
  const targetBox = await targetLane.boundingBox();
  if (!sourceBox || !targetBox) throw new Error('bounding box not found');

  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + sourceBox.height / 2;
  const endX = targetBox.x + targetBox.width / 2;
  const endY = targetBox.y + 120;

  // 关键：先移动、按下，再小幅移动以满足 activationConstraint distance: 5
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 15, startY + 5, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 20 });
  await page.waitForTimeout(200);
  await page.mouse.up();

  await page.waitForTimeout(1000);

  // 验证：task-1 不再在 pending，而是在 in_progress
  const pendingHasCard = await page
    .locator('[data-laneid="pending"]')
    .locator('[data-taskid="task-1"]')
    .count() > 0;
  const inProgressHasCard = await page
    .locator('[data-laneid="in_progress"]')
    .locator('[data-taskid="task-1"]')
    .count() > 0;

  expect(pendingHasCard).toBe(false);
  expect(inProgressHasCard).toBe(true);

  await browser.close();
});
```

## 关键点

1. **给组件加 `data-*` 属性**，便于测试选择：
   - `data-taskid="task-1"`
   - `data-laneid="in_progress"`
   - `data-testid="task-card"` / `data-testid="lane"`

2. **先小幅移动再长距离移动**：dnd-kit 的 `PointerSensor` 通常配置 `activationConstraint: { distance: 5 }`，需要先移动 5px 以上才开始拖拽

3. **使用 `page.waitForTimeout` 给 DOM 重绘留时间**

4. **用 `boundingBox()` 计算中心点**，避免硬编码坐标

## Why

dnd-kit 的 PointerSensor 对合成事件的响应方式与 HTML5 DnD 不同。Playwright 原始鼠标事件能触发真正的 pointer 事件，从而正确驱动 dnd-kit。

## How to apply

- 将该测试脚本复制到 `playwright-tests/kanban.spec.ts`
- 配置 `playwright.config.ts`
- 运行 `npx playwright test`

## Related

- [[kanban-component-code]] 组件代码中已包含 `data-taskid` 和 `data-laneid`
- [[vite-port-issues-windows]] Windows 下 Vite 端口问题
