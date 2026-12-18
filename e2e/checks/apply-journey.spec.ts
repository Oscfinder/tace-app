import { test, expect, type Page } from "@playwright/test";

// The public application form, end to end, for each kind of applicant, against the
// FAKE Supabase (no database needed). The fake accepts the photo upload, the
// rate-limit check and the save, so this proves the form itself: every step, the
// conditional steps, validation, and that the final screen shows a reference.
// The real database rules for applications are covered by `npm run test:rls`.
//
// A tiny valid PNG, so there is a real photo to upload.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.use({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.7" } });

// E2E_DEBUG=1 prints failed and error responses, to see why a step stalled.
test.beforeEach(({ page }) => {
  if (!process.env.E2E_DEBUG) return;
  page.on("requestfailed", (r) => !r.url().includes("_rsc=") && console.log("FAILED", r.method(), r.url().slice(0, 140), r.failure()?.errorText));
  page.on("response", (r) => r.status() >= 400 && console.log("HTTP", r.status(), r.request().method(), r.url().slice(0, 140)));
  page.on("console", (m) => m.type() === "error" && console.log("console error:", m.text().slice(0, 300)));
});

const next = (page: Page) => page.getByRole("button", { name: "Next" }).click();

async function chooseApplicant(page: Page, name: RegExp) {
  await page.goto("/apply");
  await page.getByRole("radio", { name }).check();
  await next(page);
}

async function fillChild(page: Page, opts: { selfEmail?: boolean } = {}) {
  await page.locator("#child_first_name").fill("Ada");
  await page.locator("#child_last_name").fill("Test");
  await page.locator("#child_dob").fill("2014-05-01");
  await page.locator("#child_gender").selectOption("female");
  await page.locator("#child_state").selectOption("Lagos");
  await page.locator("#child_address").fill("12 Test Street, Festac Town");
  if (opts.selfEmail) await page.locator("#child_email").fill("ada.test@example.org");
  await page.locator("#photo").setInputFiles({ name: "ada.png", mimeType: "image/png", buffer: PNG });
  await next(page);
}

async function fillAfterPeople(page: Page) {
  // education
  await page.locator("#edu_status").selectOption("in_school");
  await page.locator("#school_name").fill("Test Primary School");
  await page.locator("#class_level").fill("Primary 6");
  await next(page);
  // household
  await page.locator("#living_situation").selectOption("single_parent");
  await page.locator("#household_income").selectOption("below_30k");
  await next(page);
  // support
  await page.getByLabel("School fees").check();
  await next(page);
  // interests
  await page.locator("#aspirations").fill("To become a doctor");
  await next(page);
  // health (optional) then consent
  await next(page);
  await page.getByLabel("I confirm the information I have given is true and accurate.").check();
  await page.getByLabel("I allow TACE to contact me about this application.").check();
  await page.getByLabel("I agree that TACE may assess the child's situation to decide on support.").check();
  await page.getByLabel("I understand that applying does not guarantee support.").check();
  await page.locator("#declarant_name").fill("Test Applicant");
}

async function submitAndExpectReference(page: Page) {
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByRole("heading", { name: "Thank you!" })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/Your reference/i)).toBeVisible();
  await expect(page.getByText(/^[0-9A-F]{8}$/)).toBeVisible();
}

test("a guardian can apply for a child", async ({ page }) => {
  await chooseApplicant(page, /parent or guardian/i);
  await fillChild(page);
  await page.locator("#guardian_name").fill("Mrs Test");
  await page.locator("#guardian_relationship").fill("Mother");
  await page.locator("#guardian_phone").fill("08012345678");
  await page.locator("#guardian_email").fill("guardian.test@example.org");
  await page.locator("#guardian_address").fill("12 Test Street, Festac Town");
  await next(page);
  await fillAfterPeople(page);
  await submitAndExpectReference(page);
});

test("a young person can apply for themselves (and must give an email)", async ({ page }) => {
  await chooseApplicant(page, /child applying for myself/i);
  // Leaving the email empty must stop the form on this step, and fixing it must let the
  // very next tap on "Next" through (a lost first tap was a real bug: see onEdit in apply-form).
  await page.locator("#child_first_name").fill("Ada");
  await page.locator("#child_last_name").fill("Test");
  await page.locator("#child_dob").fill("2010-05-01");
  await page.locator("#child_gender").selectOption("female");
  await page.locator("#child_state").selectOption("Lagos");
  await page.locator("#child_address").fill("12 Test Street, Festac Town");
  await page.locator("#photo").setInputFiles({ name: "ada.png", mimeType: "image/png", buffer: PNG });
  await next(page);
  await expect(page.getByRole("alert").filter({ hasText: /email/i }).first()).toBeVisible();
  await page.locator("#child_email").fill("ada.test@example.org");
  await next(page);
  // No guardian step for a young person: the next page is education.
  await expect(page.locator("#edu_status")).toBeVisible();
  await fillAfterPeople(page);
  await submitAndExpectReference(page);
});

test("an organisation can apply for a child", async ({ page }) => {
  await chooseApplicant(page, /represent an organisation/i);
  await fillChild(page);
  await page.locator("#guardian_name").fill("Mrs Test");
  await page.locator("#guardian_relationship").fill("Mother");
  await page.locator("#guardian_phone").fill("08012345678");
  await page.locator("#guardian_email").fill("guardian.test@example.org");
  await page.locator("#guardian_address").fill("12 Test Street, Festac Town");
  await next(page);
  await page.locator("#org_name").fill("Test Community Group");
  await page.locator("#org_contact_name").fill("Mr Contact");
  await page.locator("#org_contact_role").fill("Coordinator");
  await page.locator("#org_phone").fill("08098765432");
  await page.locator("#org_email").fill("org.test@example.org");
  await next(page);
  await fillAfterPeople(page);
  await submitAndExpectReference(page);
});

test("the form refuses to move on with missing answers, and says what is wrong", async ({ page }) => {
  await page.goto("/apply");
  await next(page);
  await expect(page.getByRole("alert").first()).toBeVisible();
  // Still on step 1.
  await expect(page.getByText(/Step 1 of/)).toBeVisible();
});

test("answers survive a slow connection: the form completes on throttled slow 3G", async ({ page, context }) => {
  test.setTimeout(240_000);
  // Chromium's own "Slow 3G" preset: about 400 kbit/s and 400 ms of delay.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 400,
    downloadThroughput: (400 * 1024) / 8,
    uploadThroughput: (400 * 1024) / 8,
  });
  await chooseApplicant(page, /parent or guardian/i);
  await fillChild(page);
  await page.locator("#guardian_name").fill("Mrs Test");
  await page.locator("#guardian_relationship").fill("Mother");
  await page.locator("#guardian_phone").fill("08012345678");
  await page.locator("#guardian_email").fill("guardian.test@example.org");
  await page.locator("#guardian_address").fill("12 Test Street, Festac Town");
  await next(page);
  // Go back two steps and forward again: nothing typed may be lost.
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator("#guardian_name")).toHaveValue("Mrs Test");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator("#child_first_name")).toHaveValue("Ada");
  await next(page);
  await expect(page.locator("#guardian_email")).toHaveValue("guardian.test@example.org");
  await next(page);
  await fillAfterPeople(page);
  await submitAndExpectReference(page);
});
