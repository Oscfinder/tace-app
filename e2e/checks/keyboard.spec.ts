import { test, expect, type Page } from "@playwright/test";
import { signIn } from "../support/pages";

// Keyboard-only use: every stop of the Tab key must show where the focus is, and
// the Tab key must be able to reach controls without getting stuck.
const PAGES = [
  { scenario: "none", path: "/" },
  { scenario: "none", path: "/apply" },
  { scenario: "none", path: "/contact" },
  { scenario: "none", path: "/login" },
  { scenario: "none", path: "/signup/member" },
  { scenario: "sponsor", path: "/dashboard/sponsor" },
  { scenario: "mentor", path: "/dashboard/mentor/messages/mm1" },
  { scenario: "child_active", path: "/dashboard/beneficiary/mentor/messages" },
  { scenario: "member", path: "/dashboard/member" },
  { scenario: "admin", path: "/dashboard/admin", aal2: true },
];

// Presses Tab up to 60 times and returns every control that got the focus without
// any visible sign of it (no outline, no ring on it or on its wrapper).
async function tabAudit(page: Page) {
  const seen = new Set<string>();
  const invisible: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const outline = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
      const ring = s.boxShadow !== "none" && s.boxShadow !== "";
      // Some controls draw the focus on a wrapper (a custom checkbox), so also accept a ring there.
      const parent = el.parentElement ? getComputedStyle(el.parentElement) : null;
      const wrapRing = !!parent && parent.boxShadow !== "none";
      return {
        key: `${el.tagName}#${el.id}.${(el.className?.toString() ?? "").slice(0, 40)}|${el.textContent?.trim().slice(0, 20)}`,
        visible: outline || ring || wrapRing,
      };
    });
    if (!info) continue;
    if (seen.has(info.key)) break; // went all the way round
    seen.add(info.key);
    if (!info.visible) invisible.push(info.key);
  }
  return { reached: seen.size, invisible };
}

for (const { scenario, path, aal2 } of PAGES) {
  test(`keyboard focus is visible: ${scenario} ${path}`, async ({ page, context }) => {
    await signIn(context, scenario, aal2);
    await page.goto(path, { waitUntil: "networkidle" });
    const { reached, invisible } = await tabAudit(page);
    expect(reached, "Tab reaches at least one control").toBeGreaterThan(0);
    expect(invisible).toEqual([]);
  });
}

// Negative control: if the focus ring is taken away, this audit must notice. (Without
// this, a check that can never fail would look like a pass.)
test("the focus check itself catches a page with the focus ring removed", async ({ page }) => {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "*, *:focus, *:focus-visible { outline: none !important; box-shadow: none !important; }" });
  const { reached, invisible } = await tabAudit(page);
  expect(reached).toBeGreaterThan(0);
  expect(invisible.length).toBeGreaterThan(0);
});
