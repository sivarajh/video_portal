import { cards, expect, openRail, preview, rail, test } from './helpers';

test('closing the details view while it opens starts from where it is', async ({ page }) => {
  await page.goto('/');
  const card = cards(await openRail(page, 'recommended')).nth(1);
  await page.evaluate(() => {
    const seen: number[] = ((window as unknown as { widths: number[] }).widths = []);
    let pressed = false;
    const tick = () => {
      const d = document.querySelector('[role=dialog]');
      if (d) seen.push(d.getBoundingClientRect().width);
      // Tied to progress, not to a timer, so a slow machine still interrupts it part-way.
      if (!pressed && seen.at(-1)! > 300) { pressed = true; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
      requestAnimationFrame(tick);
    };
    tick();
  });
  // Keyboard-style activation, so no hover preview is involved.
  await card.evaluate((e: HTMLElement) => e.click());
  await expect.poll(() => page.evaluate(() => (window as unknown as { widths: number[] }).widths.length)).toBeGreaterThan(3);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const widths = await page.evaluate(() => (window as unknown as { widths: number[] }).widths);
  const peak = widths.indexOf(Math.max(...widths));
  // Full size is 960. Reaching it would mean closing restarted from the open pose.
  expect(widths[peak]!).toBeLessThan(959);
  for (let i = 1; i < widths.length; i++) if (i > peak) expect(widths[i]!).toBeLessThanOrEqual(widths[i - 1]! + 1);
  await expect(page).not.toHaveURL(/title=/);
});

test('Back returns to the same place on a page', async ({ page }) => {
  await page.goto('/browse');
  await expect(page.locator('main [data-card]').first()).toBeVisible();
  await page.mouse.move(2, 400);
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
  await page.getByRole('link', { name: 'My List', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My List' })).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
});

test('cards scrolling under a resting pointer do not open previews', async ({ page }) => {
  await page.goto('/');
  await openRail(page, 'continue-watching');
  await page.mouse.move(500, 500);
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, 14);
    await page.waitForTimeout(50);
    if (i > 8) await expect(preview(page)).toHaveCount(0, { timeout: 1 });
  }
});

test('every preview control fits in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await openRail(page, 'continue-watching');
  await cards(rail(page, 'continue-watching')).nth(1).hover();
  await expect(preview(page)).toHaveAttribute('data-state', 'PLAYING');
  const box = (await preview(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390);
  for (const b of await preview(page).getByRole('button').all()) { const r = (await b.boundingBox())!; expect(r.x + r.width).toBeLessThanOrEqual(box.x + box.width); }
});

test('the hero title settles above the buttons on every title', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('section[data-phase]');
  for (const name of ['Heat', 'Horizon Three']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(hero).toHaveAttribute('data-phase', 'playing');
    const gap = async () => { const t = (await hero.locator('h1').boundingBox())!, b = (await hero.getByRole('button', { name: 'More Info' }).boundingBox())!; return b.y - t.y - t.height; };
    await expect.poll(gap).toBeLessThan(70);
    expect(await gap()).toBeGreaterThan(20);
  }
});
