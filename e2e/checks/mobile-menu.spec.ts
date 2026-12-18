import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { smallTargets } from "../support/interactive";

// The phone menu is closed on page load, so the page-wide checks never see it.
test.use({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });

test("the phone menu opens, is accessible, has big tap targets and closes again", async ({ page }) => {
  await page.goto("/about", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("button", { name: "Close menu" })).toBeVisible();
  for (const name of ["About", "Programmes", "Stories", "Donate", "Contact"]) {
    await expect(page.getByRole("link", { name }).first()).toBeVisible();
  }
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
  const small = await smallTargets(page);
  expect(small.map((s) => `${s.width}x${s.height} ${s.selector} "${s.text}"`)).toEqual([]);
  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});
