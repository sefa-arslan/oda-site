// Rule 14 (layout-acceptance.md, owner rule 2026-12-02): headings never orphan a word.
// Copied from AI-CORE/skills/sa-skill-public-web-development/references/layout-acceptance.spec.mjs.
// Run: npx -y @playwright/test@1.63.0 test -c tests/playwright.config.mjs
// heading-wrap.routes.mjs exports ROUTES and optionally PENDING_OWNER (exact heading texts).
// Env: SITE_ROOT (folder to serve, see config), HW_ROUTES (comma list, overrides the default routes).
import { test, expect } from '@playwright/test';
import * as cfg from './heading-wrap.routes.mjs';

const routes = process.env.HW_ROUTES ? process.env.HW_ROUTES.split(',') : cfg.ROUTES;
// Headings waiting for an owner decision (rewording or smaller type). Reported as annotations, not failures.
const PENDING = new Set(cfg.PENDING_OWNER || []);
const WIDTHS = [1440, 1024, 768, 390, 360];

for (const width of WIDTHS) {
  test.describe(`@${width}`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    for (const route of routes) {
      test(`${route}: headings never orphan a word`, async ({ page }) => {
        const resp = await page.goto(route);
        expect(resp && resp.ok(), `HTTP status for ${route}`).toBeTruthy();
        await page.evaluate(() => document.fonts && document.fonts.ready);
        const { bad, checked } = await page.evaluate(() => {
          const out = []; let checked = 0;
          for (const h of document.querySelectorAll('h1, h2, h3, [data-display-heading]')) {
            if (!h.offsetParent) continue;
            const lines = new Map(); // rounded top -> word count
            const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
            let words = 0;
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
              const re = /\S+/g; let m;
              while ((m = re.exec(n.data))) {
                const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
                const rect = r.getClientRects()[0]; if (!rect) continue;
                const key = Math.round(rect.top / 4);
                lines.set(key, (lines.get(key) || 0) + 1); words += 1;
              }
            }
            checked += 1;
            if (words >= 3 && lines.size > 1 && [...lines.values()].some((c) => c === 1)) out.push(h.textContent.trim().slice(0, 80));
          }
          return { bad: out, checked };
        });
        // A 404 or an empty copy has no headings and would pass vacuously.
        expect(checked, 'visible headings measured').toBeGreaterThan(0);
        const pending = bad.filter((t) => PENDING.has(t));
        for (const t of pending) test.info().annotations.push({ type: 'pending-owner', description: t });
        const failing = bad.filter((t) => !PENDING.has(t));
        expect(failing, `orphaned word in: ${failing.join(' | ')}`).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, 'horizontal document overflow').toBeLessThanOrEqual(0);
      });
    }
  });
}
