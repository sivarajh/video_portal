import { cards, expect, openRail, preview, rail, settle, test } from './helpers';

test('1. home loads with a hero and at least 8 rails of 12', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Long View');
  await expect(cards(rail(page, 'continue-watching')).first()).toBeVisible();
  const ids = await page.locator('[data-rail]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.rail!));
  let full = 0;
  for (const id of ids) if ((await cards(await openRail(page, id)).count()) >= 12) full++;
  expect(full).toBeGreaterThanOrEqual(8);
});

test('2. hero crossfades to a muted preview and pauses off screen', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('section[data-phase]'), video = hero.locator('video');
  await expect(hero).toHaveAttribute('data-phase', 'poster');
  await expect(hero).toHaveAttribute('data-phase', 'playing');
  await expect(video).toHaveCSS('opacity', '1');
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted && !v.paused)).toBe(true);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.evaluate(() => scrollTo(0, 1200));
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
  // Skip to the end: the poster returns and a replay is offered.
  await video.evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 0.3; });
  await expect(hero).toHaveAttribute('data-phase', 'ended');
  await expect(video).toHaveCSS('opacity', '0');
  await page.getByRole('button', { name: 'Replay preview' }).click();
  await expect(hero).toHaveAttribute('data-phase', 'playing');
});

test('2b. hero keeps its poster when the preview fails', async ({ page }) => {
  await page.route('**/heroes/*.mp4', (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: 'not a video' }));
  await page.goto('/');
  const hero = page.locator('section[data-phase]');
  await expect(hero).toHaveAttribute('data-phase', 'failed');
  await expect(hero.locator('img')).toHaveCSS('opacity', '1');
  await expect(hero.locator('video')).toHaveCSS('opacity', '0');
});

test('3. header turns opaque on scroll and clear again at the top', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('header');
  await expect(header).toHaveAttribute('data-solid', 'false');
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 700);
  await expect(header).toHaveAttribute('data-solid', 'true');
  await expect(header).toBeInViewport();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(header).toHaveAttribute('data-solid', 'false');
});

test('3b. menus close on Escape and on an outside click', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Profile and settings' });
  await button.click();
  await expect(page.getByRole('switch', { name: /Autoplay previews/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('switch').first()).toBeHidden();
  await expect(button).toBeFocused();
  await button.click();
  await page.mouse.click(500, 300);
  await expect(page.getByRole('switch').first()).toBeHidden();
});

test('4. rail pages with arrows, survives rapid clicks and keeps its own position', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'trending'), list = r.locator('ul').first();
  await cards(r).first().hover();
  const next = r.getByRole('button', { name: /Next in/ }), prev = r.getByRole('button', { name: /Previous in/ });
  await expect(prev).toBeHidden();
  await next.click();
  await expect(cards(r).nth(5)).toBeInViewport({ ratio: 0.99 });
  await expect(prev).toBeVisible();
  await next.click(); await next.click({ force: true, timeout: 1000 }).catch(() => undefined);
  await expect(next).toBeHidden();
  await expect(cards(r).last()).toBeInViewport({ ratio: 0.99 });
  const x = await list.evaluate((e) => e.scrollLeft);
  await openRail(page, 'recent');
  expect(await rail(page, 'recent').locator('ul').first().evaluate((e) => e.scrollLeft)).toBe(0);
  expect(await list.evaluate((e) => e.scrollLeft)).toBe(x);
});

test('5. a card expands into a playing preview without moving its neighbours', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended'), card = cards(r).nth(2);
  await settle(card);
  const before = await cards(r).evaluateAll((e) => e.slice(0, 5).map((x) => JSON.stringify(x.getBoundingClientRect())));
  const box = (await card.boundingBox())!;
  await card.hover();
  await page.waitForTimeout(200);
  await expect(preview(page)).toHaveCount(0);
  await expect(preview(page)).toHaveAttribute('data-state', 'PLAYING');
  const p = (await preview(page).boundingBox())!;
  expect(p.width / box.width).toBeGreaterThanOrEqual(1.35);
  expect(p.width / box.width).toBeLessThanOrEqual(1.5);
  expect(Math.abs(p.x + p.width / 2 - (box.x + box.width / 2))).toBeLessThan(2);
  expect(await cards(r).evaluateAll((e) => e.slice(0, 5).map((x) => JSON.stringify(x.getBoundingClientRect())))).toEqual(before);
  // Moving within the preview keeps it open; leaving closes it.
  await preview(page).getByRole('button', { name: 'More details' }).hover();
  await page.waitForTimeout(500);
  await expect(preview(page)).toHaveCount(1);
  await page.mouse.move(4, 4);
  await expect(preview(page)).toHaveCount(0);
});

test('6. sweeping across cards never shows two previews or plays two videos', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended');
  await settle(cards(r).first());
  await page.evaluate(() => {
    const w = window as unknown as { max: number; playing: number };
    w.max = 0; w.playing = 0;
    const tick = () => {
      w.max = Math.max(w.max, document.querySelectorAll('[data-preview-layer]').length);
      w.playing = Math.max(w.playing, [...document.querySelectorAll('video')].filter((v) => !v.paused).length);
      requestAnimationFrame(tick);
    };
    tick();
  });
  const boxes = await Promise.all([0, 1, 2, 3, 4].map(async (i) => (await cards(r).nth(i).boundingBox())!));
  const go = (i: number) => page.mouse.move(boxes[i]!.x + 100, boxes[i]!.y + 60, { steps: 3 });
  for (const i of [0, 1, 2, 3, 4, 3, 2, 1]) { await go(i); await page.waitForTimeout(70); }
  await expect(preview(page)).toHaveCount(0);
  await go(4); await page.waitForTimeout(900);
  await go(0); await page.waitForTimeout(900);
  await expect(preview(page)).toHaveCount(1);
  await expect(preview(page)).toHaveAttribute('data-video', (await cards(r).first().getAttribute('data-card'))!);
  expect(await page.evaluate(() => (window as unknown as { max: number }).max)).toBe(1);
  expect(await page.evaluate(() => (window as unknown as { playing: number }).playing)).toBeLessThanOrEqual(1);
});

test('7. first card expands right, last expands left, and neither is clipped', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended');
  for (const [i, anchor] of [[0, 'start'], [4, 'end']] as const) {
    const card = cards(r).nth(i);
    await settle(card);
    const c = (await card.boundingBox())!;
    await card.hover();
    await expect(preview(page)).toHaveAttribute('data-state', /PREVIEW_READY|PLAYING/);
    await expect(preview(page)).toHaveAttribute('data-anchor', anchor);
    const p = (await preview(page).boundingBox())!;
    if (anchor === 'start') expect(Math.abs(p.x - c.x)).toBeLessThan(2); else expect(Math.abs(p.x + p.width - (c.x + c.width))).toBeLessThan(2);
    expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x + p.width).toBeLessThanOrEqual(1440); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y + p.height).toBeLessThanOrEqual(900);
    await page.keyboard.press('Escape');
    await expect(preview(page)).toHaveCount(0);
    await page.mouse.move(2, 400);
  }
});

test('7b. paging the rail closes an open preview', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended');
  await cards(r).nth(1).hover();
  await expect(preview(page)).toHaveCount(1);
  await r.locator('ul').first().evaluate((e) => { e.scrollLeft = 300; });
  await expect(preview(page)).toHaveCount(0);
});

test('repeated previews leave no players behind', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended');
  for (let i = 0; i < 6; i++) { await cards(r).nth(i % 4).hover(); await expect(preview(page)).toHaveAttribute('data-state', 'PLAYING'); await page.keyboard.press('Escape'); await expect(preview(page)).toHaveCount(0); await page.mouse.move(2, 400); }
  await expect(page.locator('video')).toHaveCount(1);
});
