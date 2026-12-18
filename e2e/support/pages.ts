import type { BrowserContext } from "@playwright/test";

// Pages the checks visit. `scenario` is a dataset in scripts/render-test/mock.mjs
// (the fake Supabase signs in as that kind of person); "none" means signed out.
// Dynamic pages use ids from the fake dataset.
export type PageCase = { scenario: string; path: string; aal2?: boolean };

const pub = (path: string): PageCase => ({ scenario: "none", path });

export const PUBLIC_PAGES: PageCase[] = [
  "/", "/about", "/programmes", "/stories", "/sponsor", "/donate", "/contact", "/apply",
  "/privacy", "/terms", "/child-protection-policy",
  "/login", "/forgot-password", "/signup/member", "/signup/mentor", "/signup/sponsor",
].map(pub);

const admin = (path: string): PageCase => ({ scenario: "admin", path, aal2: true });
export const ADMIN_PAGES: PageCase[] = [
  "/dashboard/admin", "/dashboard/admin/applications", "/dashboard/admin/beneficiaries",
  "/dashboard/admin/beneficiaries/c1", "/dashboard/admin/concerns", "/dashboard/admin/content",
  "/dashboard/admin/content/announcements", "/dashboard/admin/content/events",
  "/dashboard/admin/content/resources", "/dashboard/admin/content/stories",
  "/dashboard/admin/content/stories/new", "/dashboard/admin/finance", "/dashboard/admin/members",
  "/dashboard/admin/mentors", "/dashboard/admin/mentors/m1", "/dashboard/admin/messages",
  "/dashboard/admin/messages/mm2", "/dashboard/admin/projects", "/dashboard/admin/projects/new",
  "/dashboard/admin/reports", "/dashboard/admin/settings", "/dashboard/admin/audit",
  "/dashboard/admin/sponsors", "/dashboard/admin/thank-you-messages",
].map(admin);

const as = (scenario: string) => (path: string): PageCase => ({ scenario, path });
export const SIGNED_IN_PAGES: PageCase[] = [
  ...["/dashboard/sponsor", "/dashboard/sponsor/child", "/dashboard/sponsor/giving", "/dashboard/sponsor/profile",
    "/dashboard/sponsor/progress", "/dashboard/sponsor/support", "/dashboard/sponsor/thank-you"].map(as("sponsor")),
  ...["/dashboard/mentor", "/dashboard/mentor/mentees", "/dashboard/mentor/mentees/c1",
    "/dashboard/mentor/messages/mm1", "/dashboard/mentor/profile"].map(as("mentor")),
  as("mentor_new")("/dashboard/mentor/code-of-conduct"),
  ...["/dashboard/beneficiary", "/dashboard/beneficiary/discover", "/dashboard/beneficiary/journey",
    "/dashboard/beneficiary/progress", "/dashboard/beneficiary/sponsor", "/dashboard/beneficiary/support",
    "/dashboard/beneficiary/notifications"].map(as("beneficiary")),
  ...["/dashboard/beneficiary/mentor", "/dashboard/beneficiary/mentor/messages"].map(as("child_active")),
  ...["/dashboard/member", "/dashboard/member/campaigns", "/dashboard/member/committee", "/dashboard/member/events",
    "/dashboard/member/impact", "/dashboard/member/profile", "/dashboard/member/resources",
    "/dashboard/member/updates"].map(as("member")),
];

export const ALL_PAGES = [...PUBLIC_PAGES, ...ADMIN_PAGES, ...SIGNED_IN_PAGES];

// Signs the browser in as a scenario of the fake Supabase. Same cookie that
// scripts/render-test/hit.mjs builds.
export async function signIn(context: BrowserContext, scenario: string, aal2 = false) {
  if (scenario === "none") return;
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24;
  const jwt = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "u", role: "authenticated", scn: scenario, exp, ...(aal2 ? { aal: "aal2" } : {}) })}.sig`;
  const session = {
    access_token: jwt, refresh_token: "r", token_type: "bearer", expires_in: 86400, expires_at: exp,
    user: { id: "u", aud: "authenticated", role: "authenticated", email: "t@t.dev" },
  };
  await context.addCookies([
    {
      name: "sb-localhost-auth-token",
      value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
      url: process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3123}`,
    },
  ]);
}
