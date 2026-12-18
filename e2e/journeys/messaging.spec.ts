import { test, expect, type Browser } from "@playwright/test";
import {
  adminDb, dbConfigured, login, makeActiveMatch, makeChild, makeMentor, makeUser, type TestUser,
} from "../support/db";

// Mentor and child messaging, with two separate browsers: live delivery, blocked
// contact details, "pause stops sending", and the 30-an-hour limit (the 31st is refused).
// Needs a real test database: see e2e/README.md.
test.skip(!dbConfigured, "needs E2E_SUPABASE_URL and E2E_SERVICE_ROLE_KEY (a test project)");
test.describe.configure({ mode: "serial" });

const db = dbConfigured ? adminDb() : (null as never);
let mentor: TestUser;
let child: TestUser;
let matchId: string;

async function signedIn(browser: Browser, user: TestUser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await login(page, user);
  return { context, page };
}

test.beforeAll(async () => {
  mentor = await makeUser(db, "mentor", "mentor");
  child = await makeUser(db, "beneficiary", "child");
  const mentorId = await makeMentor(db, mentor.id);
  const childId = await makeChild(db, { profileId: child.id, first: "Ada" });
  matchId = await makeActiveMatch(db, mentorId, childId);
});

test("a message from the mentor reaches the child, and the child can answer", async ({ browser }) => {
  const m = await signedIn(browser, mentor);
  const c = await signedIn(browser, child);
  await m.page.goto(`/dashboard/mentor/messages/${matchId}`);
  await c.page.goto("/dashboard/beneficiary/mentor/messages");

  await m.page.locator("#chat-input").fill("Hello Ada, how was school today?");
  await m.page.getByRole("button", { name: "Send message" }).click();
  await expect(m.page.getByRole("log")).toContainText("how was school today");

  // Live delivery (or the polling fallback) shows it on the other side without a reload.
  await expect(c.page.getByRole("log")).toContainText("how was school today", { timeout: 30_000 });

  await c.page.locator("#chat-input").fill("It was fun, we did fractions!");
  await c.page.getByRole("button", { name: "Send message" }).click();
  await expect(m.page.getByRole("log")).toContainText("we did fractions", { timeout: 30_000 });
  await m.context.close();
  await c.context.close();
});

test("phone numbers, emails, links and social media names are blocked before sending", async ({ browser }) => {
  const m = await signedIn(browser, mentor);
  await m.page.goto(`/dashboard/mentor/messages/${matchId}`);
  for (const bad of ["call me on 08012345678", "mail me at someone@example.com", "see https://example.com/x", "find me on whatsapp"]) {
    await m.page.locator("#chat-input").fill(bad);
    await m.page.getByRole("button", { name: "Send message" }).click();
    await expect(m.page.getByRole("alert").first()).toContainText(/can't include phone numbers/i);
    await expect(m.page.getByRole("log")).not.toContainText(bad);
  }
  await m.context.close();
});

test("pausing the match stops sending, and resuming allows it again", async ({ browser }) => {
  const m = await signedIn(browser, mentor);
  await m.page.goto(`/dashboard/mentor/messages/${matchId}`);

  await db.from("mentorship_matches").update({ status: "paused" }).eq("id", matchId);
  await m.page.locator("#chat-input").fill("Are you there?");
  await m.page.getByRole("button", { name: "Send message" }).click();
  await expect(m.page.getByRole("alert").first()).toContainText(/paused/i);

  await db.from("mentorship_matches").update({ status: "active" }).eq("id", matchId);
  await m.page.getByRole("button", { name: "Send message" }).click();
  await expect(m.page.getByRole("log")).toContainText("Are you there?");
  await m.context.close();
});

test("the 31st message in an hour is refused", async ({ browser }) => {
  // Fill the hour's allowance directly (the database counts these too), then try once more in the app.
  const { count } = await db.from("mentorship_messages").select("id", { count: "exact", head: true }).eq("sender_id", mentor.id);
  const already = count ?? 0;
  const rows = Array.from({ length: Math.max(0, 30 - already) }, (_, i) => ({
    match_id: matchId, sender_id: mentor.id, sender_type: "mentor", content: `filler ${i}`,
  }));
  if (rows.length) {
    const { error } = await db.from("mentorship_messages").insert(rows);
    expect(error?.message).toBeUndefined();
  }
  const m = await signedIn(browser, mentor);
  await m.page.goto(`/dashboard/mentor/messages/${matchId}`);
  await m.page.locator("#chat-input").fill("This one is number thirty-one");
  await m.page.getByRole("button", { name: "Send message" }).click();
  await expect(m.page.getByRole("alert").first()).toContainText(/limit/i);
  await expect(m.page.getByRole("log")).not.toContainText("number thirty-one");
  await m.context.close();
});
