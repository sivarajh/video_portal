import { expect, test as base, type Locator, type Page } from '@playwright/test';

/** Fails any test that logs a console error or throws, and speeds up the mock network. */
export const test = base.extend<{ mock: Record<string, unknown>; guard: void }>({
  mock: [{}, { option: true }],
  guard: [async ({ page, mock }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
    await page.addInitScript((s) => { localStorage['kinora.mock.settings'] ??= JSON.stringify(s); }, { latency: 40, ...mock });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };
export const preview = (p: Page) => p.locator('[data-preview-layer]');
export const rail = (p: Page, id: string) => p.locator(`[data-rail="${id}"]`);
export const cards = (r: Locator) => r.locator('[data-card]');
export const openRail = async (p: Page, id: string) => {
  const r = rail(p, id);
  // Rails load as they come near, so walk down until this one has.
  await expect(async () => { await r.evaluate((e) => e.scrollIntoView({ block: 'center' })); await expect(cards(r).first()).toBeVisible({ timeout: 500 }); }).toPass();
  await p.mouse.move(2, 400);
  return r;
};
/** Page scroll and layout have stopped moving. */
export const settle = (l: Locator) => expect(async () => { const a = await l.boundingBox(); await l.page().waitForTimeout(120); expect(await l.boundingBox()).toEqual(a); }).toPass();
export const videoTime = (p: Page) => p.locator('video').first().evaluate((v: HTMLVideoElement) => v.currentTime);
