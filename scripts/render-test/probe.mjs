// Dev tool: opens a page and prints failed network requests, console errors and CSP violations.
//   node scripts/render-test/probe.mjs <path> "<js to run in the page after load>"
import { chromium } from "@playwright/test";
const [path, js] = process.argv.slice(2);
const b = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "msedge" });
const page = await b.newPage();
page.on("console", (m) => console.log("console:", m.type(), m.text().slice(0, 300)));
page.on("requestfailed", (r) => console.log("FAILED:", r.method(), r.url().slice(0, 120), r.failure()?.errorText));
page.on("response", (r) => { if (r.status() >= 400) console.log("HTTP", r.status(), r.request().method(), r.url().slice(0, 120)); });
await page.goto(`http://localhost:${process.env.PORT ?? 3123}${path}`, { waitUntil: "networkidle" });
if (js) console.log("result:", JSON.stringify(await page.evaluate(js)));
await b.close();
