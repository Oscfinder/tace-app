import { test, expect } from "@playwright/test";
import { adminDb, dbConfigured, login, makeChild, makeUser, type TestUser } from "../support/db";

// Who can see what, as real signed-in people. The row-level security itself is
// proven in depth by `npm run test:rls`; these check the whole path through the website.
test.skip(!dbConfigured, "needs E2E_SUPABASE_URL and E2E_SERVICE_ROLE_KEY (a test project)");
test.describe.configure({ mode: "serial" });

const db = dbConfigured ? adminDb() : (null as never);
const users: Record<string, TestUser> = {};
let sponsorsRowId: string;

test.beforeAll(async () => {
  for (const role of ["sponsor", "mentor", "member", "beneficiary", "admin"]) {
    users[role] = await makeUser(db, role, `access-${role}`);
  }
  const { data } = await db.from("sponsors").insert({ profile_id: users.sponsor.id }).select("id").single();
  sponsorsRowId = data!.id;
  await makeChild(db, { first: "Linked", sponsorId: sponsorsRowId });
  await makeChild(db, { first: "Stranger" });
});

test("a visitor who is not signed in is sent to the login page", async ({ page }) => {
  for (const path of ["/dashboard/admin", "/dashboard/sponsor", "/dashboard/mentor", "/dashboard/member", "/dashboard/beneficiary"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  }
});

for (const role of ["sponsor", "mentor", "member", "beneficiary"]) {
  test(`a ${role} cannot open the admin area: they land on their own dashboard`, async ({ page }) => {
    await login(page, users[role]);
    await page.goto("/dashboard/admin");
    await expect(page).toHaveURL(new RegExp(`/dashboard/${role}`));
    await page.goto("/dashboard/admin/finance");
    await expect(page).toHaveURL(new RegExp(`/dashboard/${role}`));
  });
}

test("a sponsor sees only their own child, and never the surname, address or health details", async ({ page }) => {
  await login(page, users.sponsor);
  await page.goto("/dashboard/sponsor/child");
  const body = page.locator("body");
  await expect(body).toContainText("Linked");
  await expect(body).not.toContainText("Stranger");
  for (const secret of ["Secretsurname", "12 Private Road", "08099999999", "asthma"]) {
    await expect(body).not.toContainText(secret);
  }
});

test("the public list of children shows nobody whose guardian has not agreed", async ({ page }) => {
  await page.goto("/sponsor");
  await expect(page.locator("body")).not.toContainText("Linked");
  await expect(page.locator("body")).not.toContainText("Stranger");
  await expect(page.locator("body")).not.toContainText("Secretsurname");
});
