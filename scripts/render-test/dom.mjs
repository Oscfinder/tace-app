// Dev tool: prints the HTML of elements matching a selector.  node dom.mjs <path> <selector> [scenario]
import { chromium } from "@playwright/test";
const [path, selector] = process.argv.slice(2);
const b = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "msedge" });
const page = await b.newPage();
await page.goto(`http://localhost:${process.env.PORT ?? 3123}${path}`, { waitUntil: "networkidle" });
for (const html of await page.$$eval(selector, (els) => els.map((e) => e.outerHTML.replace(/class="[^"]*"/g, "class=…")))) console.log(html, "\n");
await b.close();
