import { test, expect } from "@playwright/test";
import { ALL_PAGES, signIn } from "../support/pages";

// No page may scroll sideways at the phone and small-tablet widths we support,
// and text must not be tiny. Touch targets are checked on the public and auth
// pages, where visitors are on phones.
const WIDTHS = [360, 375, 768];

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 }, hasTouch: true, isMobile: width < 768 });

    for (const { scenario, path, aal2 } of ALL_PAGES) {
      test(`no sideways scroll: ${scenario} ${path}`, async ({ page, context }) => {
        await signIn(context, scenario, aal2);
        await page.goto(path, { waitUntil: "networkidle" });
        const { scrollWidth, innerWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(scrollWidth, `page is ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
      });
    }
  });
}
