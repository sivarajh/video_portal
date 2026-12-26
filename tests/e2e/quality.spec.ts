import AxeBuilder from '@axe-core/playwright';
import { cards, expect, openRail, preview, rail, test } from './helpers';

const sizes = [[375, 812], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]] as const;
for (const [width, height] of sizes) {
  test(`layout holds at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const r = rail(page, 'recommended');
    await expect(cards(r).first()).toBeAttached();
    const visible = await cards(r).evaluateAll((els) => els.filter((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }).length);
    const [min, max] = width >= 1920 ? [6, 7] : width >= 1440 ? [5, 6] : width >= 1200 ? [5, 5] : width >= 992 ? [4, 4] : width >= 768 ? [3, 4] : [2, 3];
    expect(visible).toBeGreaterThanOrEqual(min); expect(visible).toBeLessThanOrEqual(max);
    for (const path of ['/', '/browse', '/learning-paths', '/?title=silicon']) {
      await page.goto(path);
      await expect(page.locator('main [data-card], main ol button').first()).toBeAttached();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    }
  });
}

const scan = (page: import('@playwright/test').Page) => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze().then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`));
test('no WCAG A/AA violations that axe can detect', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/', '/browse', '/categories', '/my-list', '/continue-watching', '/learning-paths', '/search?q=risk', '/?title=ask-better-questions', '/watch/latency']) {
    await page.goto(path);
    await expect(page.locator(path.startsWith('/watch') ? 'video' : 'main [data-card], main li a, main ol button').first()).toBeAttached();
    await page.waitForTimeout(700);
    expect(await scan(page), path).toEqual([]);
  }
  await page.goto('/');
  await cards(await openRail(page, 'recommended')).nth(1).hover();
  await expect(preview(page)).toHaveAttribute('data-state', 'PREVIEW_READY');
  expect(await scan(page), 'preview').toEqual([]);
});
