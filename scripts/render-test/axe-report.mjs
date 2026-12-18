// Dev tool: runs axe on every page used by e2e/checks (against the fake Supabase)
// and prints the findings grouped by rule, with a few example elements.
// Start the fake Supabase and the app first (see README.md), then:
//   node scripts/render-test/axe-report.mjs [filter-substring] [--all] [--best]
// --best also runs axe best-practice rules (heading order, landmarks, ...).
// Without --all only serious and critical findings are shown.
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const base = `http://localhost:${process.env.PORT ?? 3123}`;
const filter = process.argv.slice(2).find((a) => !a.startsWith("--"));
const all = process.argv.includes("--all");

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function cookieFor(scn, aal2) {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const jwt = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "u", role: "authenticated", scn, exp, ...(aal2 ? { aal: "aal2" } : {}) })}.sig`;
  const s = { access_token: jwt, refresh_token: "r", token_type: "bearer", expires_in: 86400, expires_at: exp, user: { id: "u", aud: "authenticated", role: "authenticated", email: "t@t.dev" } };
  return { name: "sb-localhost-auth-token", value: `base64-${Buffer.from(JSON.stringify(s)).toString("base64url")}`, url: base };
}

// The page list lives in a TypeScript file; load it through a tiny regex-free
// import by asking Node to strip types.
const { ALL_PAGES } = await import("../../e2e/support/pages.ts");

const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "msedge" });
const byRule = new Map();
for (const { scenario, path, aal2 } of ALL_PAGES) {
  if (filter && !path.includes(filter) && !scenario.includes(filter)) continue;
  const ctx = await browser.newContext();
  if (scenario !== "none") await ctx.addCookies([cookieFor(scenario, aal2)]);
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: "networkidle" });
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", ...(process.argv.includes("--best") ? ["best-practice"] : [])]).analyze();
  for (const v of res.violations) {
    if (!all && v.impact !== "serious" && v.impact !== "critical") continue;
    const e = byRule.get(v.id) ?? { impact: v.impact, help: v.help, pages: new Set(), examples: new Map() };
    e.pages.add(`${scenario}:${path}`);
    for (const n of v.nodes.slice(0, v.id === "color-contrast" ? 200 : 4)) {
      const data = n.any?.[0]?.data;
      // Contrast findings are grouped by colour pair, so each distinct problem shows once.
      const key = v.id === "color-contrast" && data?.fgColor ? `${data.fgColor}/${data.bgColor}/${data.fontSize}` : n.target.join(" ");
      const extra = data?.fgColor ? ` fg ${data.fgColor} on ${data.bgColor} = ${data.contrastRatio}` : "";
      if (!e.examples.has(key)) e.examples.set(key, `${key}${extra}\n        ${n.html.slice(0, 140).replace(/\s+/g, " ")}`);
    }
    byRule.set(v.id, e);
  }
  await ctx.close();
}
await browser.close();
for (const [id, e] of byRule) {
  console.log(`\n[${e.impact}] ${id}: ${e.help}  (${e.pages.size} pages)`);
  console.log("   pages:", [...e.pages].slice(0, 6).join(", "), e.pages.size > 6 ? "..." : "");
  for (const ex of [...e.examples.values()].slice(0, 30)) console.log("   -", ex);
}
if (byRule.size === 0) console.log("No findings.");
