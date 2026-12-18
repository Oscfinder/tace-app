import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { ALL_PAGES, signIn } from "../support/pages";

// WCAG 2.1 A and AA rules, on every public page and every dashboard page.
// "serious" and "critical" findings fail the test (the 5D acceptance bar).
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

for (const { scenario, path, aal2 } of ALL_PAGES) {
  test(`axe: ${scenario} ${path}`, async ({ page, context }) => {
    await signIn(context, scenario, aal2);
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status(), "page loads").toBeLessThan(500);
    // Pages that send the visitor elsewhere (for example not signed in) are
    // checked at the place they land.
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(
      bad.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`),
    ).toEqual([]);
  });
}
