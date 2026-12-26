import { cards, expect, openRail, preview, settle, test, videoTime } from './helpers';

test('12. touch: swipe a rail, tap for details, play', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended'), list = r.locator('ul').first();
  const b = (await list.boundingBox())!, y = b.y + b.height / 2;
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y }] });
  for (let i = 1; i <= 12; i++) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320 - i * 20, y }] }); await page.waitForTimeout(16); }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => list.evaluate((e) => e.scrollLeft)).toBeGreaterThan(120);
  const card = cards(r).nth(2);
  await card.tap();
  await expect(preview(page)).toHaveCount(0);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await settle(dialog);
  const d = (await dialog.boundingBox())!;
  expect(d.width).toBe(page.viewportSize()!.width);
  await dialog.getByRole('button', { name: /^(Play|Resume)$/ }).tap();
  await expect.poll(() => videoTime(page)).toBeGreaterThan(0.3);
  await expect(page.locator('[data-controls]')).toHaveAttribute('data-controls', 'false', { timeout: 6000 });
  await page.touchscreen.tap(200, 400);
  await expect(page.locator('[data-controls]')).toHaveAttribute('data-controls', 'true');
});

test('tab bar navigates and targets are large enough', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const l of await nav.getByRole('link').all()) { const b = (await l.boundingBox())!; expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44); }
  await nav.getByRole('link', { name: 'My List' }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'My List' })).toBeVisible();
});
