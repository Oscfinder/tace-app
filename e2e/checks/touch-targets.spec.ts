import { test, expect } from "@playwright/test";
import { ALL_PAGES, signIn } from "../support/pages";
import { smallTargets } from "../support/interactive";

// On a phone, every button, link and field must be at least 44 by 44 pixels.
// The admin area is a desktop tool and is not held to this on a phone.
test.use({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });

for (const { scenario, path, aal2 } of ALL_PAGES.filter((p) => p.scenario !== "admin")) {
  test(`touch targets 44px: ${scenario} ${path}`, async ({ page, context }) => {
    await signIn(context, scenario, aal2);
    await page.goto(path, { waitUntil: "networkidle" });
    const small = await smallTargets(page);
    expect(small.map((s) => `${s.width}x${s.height} ${s.selector} "${s.text}"`)).toEqual([]);
  });
}
