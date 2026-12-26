import type { Page } from '@playwright/test';
import { expect, preview, test, videoTime } from './helpers';

/** Hovers the first search hit for `query` until its preview has run for `seconds`. */
async function watchTile(page: Page, query: string, seconds: number) {
  await page.goto(`/search?q=${encodeURIComponent(query)}`);
  await page.locator('main [data-card]').first().hover();
  await expect(preview(page)).toHaveAttribute('data-state', 'PLAYING');
  await expect.poll(() => videoTime(page), { intervals: [50] }).toBeGreaterThan(seconds);
}
/** Every position the full player reports, from its first frame. */
const recordPlayer = (page: Page) => page.evaluate(() => {
  const seen: number[] = ((window as unknown as { seen: number[] }).seen = []);
  const tick = () => { const v = document.querySelector<HTMLVideoElement>('[data-status] video'); if (v && !v.paused && v.readyState > 2) seen.push(v.currentTime); requestAnimationFrame(tick); };
  tick();
});
const playerStart = async (page: Page) => {
  await expect.poll(() => page.evaluate(() => (window as unknown as { seen: number[] }).seen.length)).toBeGreaterThan(5);
  return page.evaluate(() => (window as unknown as { seen: number[] }).seen[0]!);
};

for (const [query, format] of [['Old Growth', 'HLS'], ['The Checklist', 'DASH']] as const) {
  test(`clicking a playing tile carries on from the same moment (${format})`, async ({ page }) => {
    await watchTile(page, query, 2);
    await recordPlayer(page);
    const at = await videoTime(page);
    await preview(page).getByRole('button', { name: /^(Play|Resume)/ }).click();
    await expect(page.locator('[data-player-bridge]')).toHaveCount(1);
    await expect(page).toHaveURL(/\/watch\//);
    const start = await playerStart(page);
    expect(start).toBeGreaterThanOrEqual(at - 0.05);
    expect(start).toBeLessThan(at + 0.8);
    // The carried picture is gone once the stream shows its own, and playback crosses into the next segment.
    await expect(page.locator('[data-player-bridge], [data-status] canvas')).toHaveCount(0);
    await expect.poll(() => page.locator('[data-status] video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(7);
  });
}

test('the position carries through the details view into the player', async ({ page }) => {
  await watchTile(page, 'First Ninety Days', 2);
  const at = await videoTime(page);
  await preview(page).getByRole('button', { name: 'More details' }).click();
  const dialog = page.getByRole('dialog'), clip = dialog.locator('video');
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.currentTime), { intervals: [30] }).toBeGreaterThanOrEqual(at - 0.05);
  await expect(dialog.getByRole('button', { name: 'Pause preview' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Pause preview' }).click();
  const paused = await clip.evaluate((v: HTMLVideoElement) => v.currentTime);
  await recordPlayer(page);
  await dialog.getByRole('button', { name: 'Play', exact: true }).click();
  const start = await playerStart(page);
  expect(start).toBeGreaterThanOrEqual(paused - 0.05);
  expect(start).toBeLessThan(paused + 0.5);
});

test('saved progress wins over the preview position', async ({ page }) => {
  await watchTile(page, 'Silicon', 1);
  await recordPlayer(page);
  await preview(page).getByRole('button', { name: /^Resume/ }).click();
  expect(await playerStart(page)).toBeGreaterThan(60);
});
