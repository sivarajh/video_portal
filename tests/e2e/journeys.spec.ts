import { cards, expect, openRail, preview, rail, settle, test, videoTime } from './helpers';

test('8. details open from a card, keep scroll, and close with Back and Escape', async ({ page }) => {
  await page.goto('/');
  const r = await openRail(page, 'recommended'), card = cards(r).nth(1);
  await settle(card);
  const y = await page.evaluate(() => scrollY);
  await card.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Chapters' })).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'More like this' })).toBeAttached();
  await expect(preview(page)).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(card).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await card.click();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL('/');
});

test('9. HLS playback starts, saves its place and resumes', async ({ page }) => {
  await page.goto('/?title=edge');
  await page.getByRole('dialog').getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page).toHaveURL(/watch\/edge/);
  await expect.poll(() => videoTime(page)).toBeGreaterThan(0.5);
  const duration = await page.locator('video').evaluate((v: HTMLVideoElement) => v.duration);
  expect(duration).toBeGreaterThan(1700);
  await page.keyboard.press('5');
  await expect.poll(() => videoTime(page)).toBeGreaterThan(duration * 0.5 + 0.5);
  await page.mouse.move(600, 500);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Resume' })).toBeVisible();
  await page.goto('/');
  await expect(cards(rail(page, 'continue-watching')).first()).toHaveAttribute('data-card', 'edge');
  await cards(rail(page, 'continue-watching')).first().click();
  await expect.poll(() => videoTime(page)).toBeGreaterThan(duration * 0.5);
});

test('9b. player controls: captions, speed, quality, keyboard and auto-hide', async ({ page }) => {
  await page.goto('/watch/latency?t=30');
  const stage = page.locator('[data-controls]');
  await expect.poll(() => videoTime(page)).toBeGreaterThan(30);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => videoTime(page)).toBeGreaterThan(40);
  await page.keyboard.press('c');
  await expect(page.locator('[data-captions]')).toBeVisible();
  await page.mouse.move(400, 400);
  await page.getByRole('button', { name: 'Speed' }).click();
  await page.getByRole('menuitemradio', { name: '1.5×' }).click();
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(1.5);
  await page.getByRole('button', { name: 'Quality' }).click();
  await expect(page.getByRole('menuitemradio')).toHaveText([/Auto/, '720p', '540p', '360p']);
  await page.getByRole('menuitemradio', { name: '360p' }).click();
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.videoHeight), { timeout: 15_000 }).toBe(360);
  await page.mouse.move(400, 300);
  await page.mouse.click(700, 300);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.waitForTimeout(3400);
  await expect(stage).toHaveAttribute('data-controls', 'true');
  await page.keyboard.press('k');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(stage).toHaveAttribute('data-controls', 'false', { timeout: 6000 });
});

test('9c. MPEG-DASH plays to the end and offers the next title', async ({ page }) => {
  await page.goto('/watch/the-checklist');
  await expect.poll(() => videoTime(page)).toBeGreaterThan(0.5);
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.duration)).toBeCloseTo(102.4, 0);
  await page.keyboard.press('9');
  await page.locator('video').evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 1.5; });
  await expect(page.getByRole('region', { name: 'Up next' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Watch again' })).toBeVisible();
  await page.getByRole('button', { name: 'Play now' }).click();
  await expect(page).not.toHaveURL(/the-checklist/);
});

test('9d. a title outside the user’s role is refused by the server', async ({ page }) => {
  await page.goto('/watch/succession');
  await expect(page.getByRole('alert')).toContainText('role does not include this title');
});

test.describe('expiring grants', () => {
  test.use({ mock: { grantTtlMs: 6000 } });
  test('9e. playback carries on through a renewed URL', async ({ page }) => {
    await page.goto('/watch/latency?t=60');
    await expect.poll(() => videoTime(page)).toBeGreaterThan(60.5);
    await page.waitForTimeout(5500);
    await expect.poll(() => videoTime(page)).toBeGreaterThan(64);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});

test('10. My List stays consistent across rail, preview, modal and reload', async ({ page }) => {
  await page.goto('/?title=silicon');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Add to My List' }).first().click();
  await expect(page.getByText('Added to My List')).toBeVisible();
  await page.goto('/my-list');
  await expect(cards(page.locator('main')).first()).toHaveAttribute('data-card', 'silicon');
  await cards(page.locator('main')).first().hover();
  await preview(page).getByRole('button', { name: 'Remove from My List' }).click();
  await expect(page.locator('main [data-card="silicon"]')).toHaveCount(0);
});

test.describe('failing watchlist', () => {
  test.use({ mock: { fail: ['watchlist.add'] } });
  test('10b. a failed add rolls back and says so', async ({ page }) => {
    await page.goto('/?title=silicon');
    const add = page.getByRole('dialog').getByRole('button', { name: 'Add to My List' }).first();
    await add.click();
    await expect(page.getByText('Could not add Silicon. Try again.')).toBeVisible();
    await expect(add).toBeVisible();
  });
});

test('11. search expands, shows results, handles nothing found, and clears', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Search' }).click();
  const input = page.getByRole('textbox', { name: /Search titles/ });
  await expect(input).toBeFocused();
  await input.pressSequentially('payment', { delay: 40 });
  await expect(page.getByRole('heading', { name: /results? for payment/ })).toBeVisible();
  await input.press('ArrowDown');
  await expect(cards(page.locator('main')).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Anatomy of a Payment' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await input.fill('zzzz');
  await expect(page.getByRole('heading', { name: 'No results for zzzz' })).toBeVisible();
  await input.press('Escape');
  await expect(page).toHaveURL('/');
});

test('13. keyboard only: rail, preview, details, player', async ({ page }) => {
  await page.goto('/');
  await openRail(page, 'recommended');
  const first = cards(rail(page, 'recommended')).first();
  await first.focus();
  await page.keyboard.press('ArrowRight');
  const second = cards(rail(page, 'recommended')).nth(1);
  await expect(second).toBeFocused();
  await expect(preview(page)).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(preview(page).getByRole('button', { name: /^Play|^Resume/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(second).toBeFocused();
  await expect(preview(page)).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/watch\//);
  await expect.poll(() => videoTime(page)).toBeGreaterThan(0.3);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('14. nothing autoplays or slides, and everything still works', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2500);
    await expect(page.locator('section[data-phase]')).toHaveAttribute('data-phase', 'poster');
    const r = await openRail(page, 'recommended');
    await cards(r).nth(1).hover();
    await expect(preview(page)).toHaveAttribute('data-state', 'PREVIEW_READY');
    await page.waitForTimeout(500);
    await expect(preview(page)).toHaveAttribute('data-state', 'PREVIEW_READY');
    await preview(page).getByRole('button', { name: 'More details' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
