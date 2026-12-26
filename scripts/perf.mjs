#!/usr/bin/env node
/**
 * Lab measurements against a running production build. Prints JSON.
 * Page load is throttled to 10 Mbps / 40 ms with a 4x CPU slowdown; interaction runs are unthrottled.
 */
import { chromium } from '@playwright/test';
const URL_ = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch();
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const round = (n, d = 0) => Number(n.toFixed(d));

async function load({ cpu, network }) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  if (network) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 }); }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.addInitScript(() => {
    window.__p = { lcp: 0, cls: 0 };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { __p.lcp = e.startTime; __p.el = e.element?.className || e.element?.tagName; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) __p.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(URL_);
  await page.waitForTimeout(4500);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(150); }
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => ({ ...__p, bytes: performance.getEntriesByType('resource').reduce((a, e) => a + e.transferSize, 0) }));
  await ctx.close();
  return r;
}

async function interact() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await page.addInitScript(() => {
    localStorage['kinora.mock.settings'] = '{"latency":30}';
    window.__e = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.interactionId) __e.push(e.duration); })).observe({ type: 'event', durationThreshold: 16, buffered: true });
    window.__frames = () => { const t = []; let on = true; const f = (n) => { t.push(n); if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; const d = t.slice(1).map((x, i) => x - t[i]); return { n: d.length, over34: d.filter((x) => x > 34).length }; }; };
  });
  await page.goto(URL_);
  const rail = page.locator('[data-rail="recommended"]'), cards = rail.locator('[data-card]');
  await cards.first().waitFor();
  await rail.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(900);
  const frames = async (fn) => { await page.evaluate(() => { window.__stop = __frames(); }); await fn(); return page.evaluate(() => __stop()); };
  await cards.first().hover();
  const next = rail.getByRole('button', { name: /Next in/ }), prev = rail.getByRole('button', { name: /Previous in/ });
  const paging = await frames(async () => { await next.click(); await page.waitForTimeout(650); await prev.click(); await page.waitForTimeout(650); });
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6; };
  const nodes = async () => (await cdp.send('Memory.getDOMCounters')).nodes;
  const cycle = async (i) => { await cards.nth(i % 5).hover(); await page.waitForTimeout(820); await page.keyboard.press('Escape'); await page.waitForTimeout(260); await page.mouse.move(2, 400); };
  const preview = await frames(async () => { for (let i = 0; i < 5; i++) await cycle(i); });
  const a = { heapMB: round(await heap(), 1), nodes: await nodes() };
  for (let i = 0; i < 15; i++) await cycle(i);
  const b = { heapMB: round(await heap(), 1), nodes: await nodes() };
  await cards.nth(1).click(); await page.waitForTimeout(700);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Search' }).click(); await page.keyboard.type('risk', { delay: 60 }); await page.waitForTimeout(900);
  const events = await page.evaluate(() => __e);
  const videos = await page.evaluate(() => document.querySelectorAll('video').length);
  await ctx.close();
  return { paging, preview, after5Previews: a, after20Previews: b, slowestInteractionMs: Math.max(0, ...events), videosLeft: videos };
}

const throttled = [], plain = [];
for (let i = 0; i < 3; i++) throttled.push(await load({ cpu: 4, network: true }));
plain.push(await load({ cpu: 1, network: false }));
const report = {
  throttled: { lcpMs: round(median(throttled.map((r) => r.lcp))), cls: round(Math.max(...throttled.map((r) => r.cls)), 4), transferKB: round(median(throttled.map((r) => r.bytes)) / 1024), element: throttled[0].el },
  unthrottled: { lcpMs: round(plain[0].lcp), cls: round(plain[0].cls, 4) },
  interaction: await interact(),
};
console.log(JSON.stringify(report, null, 2));
await browser.close();
