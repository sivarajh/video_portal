#!/usr/bin/env node
/** Captures docs/screenshots from a running build: `npm run build && npm run preview`, then `npm run screenshots`. */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const URL_ = process.env.BASE_URL ?? 'http://127.0.0.1:4173', out = 'docs/screenshots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
async function shot(name, path, { width = 1440, height = 900, touch = false, act, wait = 1100 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width > 2000 ? 1 : 2, hasTouch: touch, isMobile: touch && width < 768 });
  const page = await ctx.newPage();
  await page.goto(URL_ + path);
  await page.waitForLoadState('networkidle').catch(() => {});
  await act?.(page);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 82 });
  await ctx.close();
}
const toRail = (id, card) => async (p) => {
  const r = p.locator(`[data-rail="${id}"]`);
  await r.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(700);
  await r.locator('[data-card]').nth(card).hover();
  await p.locator('[data-preview-layer][data-state="PLAYING"]').waitFor();
};
const seekHover = async (p) => {
  await p.waitForFunction(() => (document.querySelector('video')?.currentTime ?? 0) > 301);
  await p.keyboard.press('c');
  const b = await p.getByRole('slider', { name: 'Seek' }).boundingBox();
  await p.mouse.move(b.x + b.width * 0.62, b.y + 12);
};
const jobs = [
  () => shot('desktop-home', '/', { wait: 300 }),
  () => shot('desktop-home-1920', '/', { width: 1920, height: 1080, wait: 300 }),
  () => shot('desktop-home-2560', '/', { width: 2560, height: 1440, wait: 300 }),
  () => shot('desktop-preview-start', '/', { act: toRail('recommended', 0) }),
  () => shot('desktop-preview-center', '/', { act: toRail('trending', 2) }),
  () => shot('desktop-preview-end', '/', { act: toRail('recommended', 4) }),
  () => shot('desktop-details', '/?title=agents-at-work'),
  () => shot('desktop-player', '/watch/the-migration?t=300', { act: seekHover, wait: 500 }),
  () => shot('desktop-search', '/search?q=risk'),
  () => shot('desktop-browse', '/browse'),
  () => shot('desktop-learning-paths', '/learning-paths'),
  () => shot('tablet-home', '/', { width: 768, height: 1024, touch: true, wait: 300 }),
  () => shot('tablet-landscape', '/', { width: 1024, height: 768, touch: true, wait: 300 }),
  () => shot('mobile-home', '/', { width: 390, height: 844, touch: true, wait: 300 }),
  () => shot('mobile-details', '/?title=the-long-view', { width: 390, height: 844, touch: true }),
  () => shot('mobile-player-landscape', '/watch/the-migration?t=300', { width: 844, height: 390, touch: true, wait: 1500 }),
];
const queue = [...jobs];
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await queue.shift()(); }));
await browser.close();
console.log(`${jobs.length} screenshots in ${out}`);
