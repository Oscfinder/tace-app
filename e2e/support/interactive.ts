import type { Page } from "@playwright/test";

export type SmallTarget = { selector: string; text: string; width: number; height: number };

// Interactive elements on the page that are visible and smaller than `min` pixels
// in either direction. A link that sits inside a sentence is left out (it is read
// and tapped in running text, which the guidance exempts); so are visually hidden
// skip links and the invisible spam-trap field.
export async function smallTargets(page: Page, min = 44): Promise<SmallTarget[]> {
  return page.evaluate((min) => {
    const out: { selector: string; text: string; width: number; height: number }[] = [];
    const els = document.querySelectorAll<HTMLElement>(
      "a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=combobox], [role=checkbox], [role=switch], [role=tab], summary",
    );
    for (const el of els) {
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none" || el.closest("[aria-hidden=true]")) continue;
      if (el.matches("input[tabindex='-1'], .sr-only, [data-skip-link]")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // A checkbox or radio is tapped through its label; measure the label then.
      let box = r;
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
        const label = el.closest("label") ?? (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null);
        if (label) box = label.getBoundingClientRect();
      }
      if (box.width >= min && box.height >= min) continue;
      // Inline link inside running text.
      if (el.tagName === "A" && style.display === "inline") {
        const parent = el.parentElement;
        const own = Array.from(parent?.childNodes ?? []).filter((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0);
        if (own.length > 0) continue;
      }
      const cls = typeof el.className === "string" ? el.className.split(/\s+/).filter(Boolean).slice(0, 3).join(".") : "";
      out.push({
        selector: `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls ? "." + cls : ""}`,
        text: (el.getAttribute("aria-label") || el.textContent || (el as HTMLInputElement).placeholder || "").trim().slice(0, 40),
        width: Math.round(box.width),
        height: Math.round(box.height),
      });
    }
    return out;
  }, min);
}
