import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";

// Helpers for the journeys that need a REAL database (e2e/journeys).
//
// They talk to a dedicated TEST Supabase project (in CI: the local stack started by
// `supabase start`). NEVER point these at the live project: they create and delete
// accounts. The variables below must all be set, or the journeys are skipped.
//   E2E_SUPABASE_URL, E2E_SERVICE_ROLE_KEY   (and the app itself must be built and
//   started with NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY of the same project)
export const dbConfigured = Boolean(process.env.E2E_SUPABASE_URL && process.env.E2E_SERVICE_ROLE_KEY);

const LIVE_HOSTS = (process.env.E2E_FORBIDDEN_HOSTS ?? "").split(",").filter(Boolean);

export function adminDb(): SupabaseClient {
  const url = process.env.E2E_SUPABASE_URL!;
  if (LIVE_HOSTS.some((h) => url.includes(h))) {
    throw new Error("E2E_SUPABASE_URL points at a forbidden (live) project. Refusing to run.");
  }
  return createClient(url, process.env.E2E_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const RUN = `e2e${Date.now().toString(36)}`;
export const PASSWORD = "E2e-Test-Password-1!";

export type TestUser = { id: string; email: string; role: string; name: string };

// Creates a confirmed account with the given role, active and with a complete profile.
// (A visitor can only sign up as member, sponsor or mentor; the other roles are set
// here, by the service role, the way an admin would.)
export async function makeUser(db: SupabaseClient, role: string, label: string): Promise<TestUser> {
  const email = `${RUN}-${label}@example.org`;
  const name = `Test ${label}`;
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: name, role: ["member", "sponsor", "mentor"].includes(role) ? role : "member" },
  });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  const { error: upErr } = await db
    .from("profiles")
    .update({ role, status: "active", profile_completed: true, full_name: name })
    .eq("id", data.user.id);
  if (upErr) throw new Error(`profile update failed: ${upErr.message}`);
  return { id: data.user.id, email, role, name };
}

export async function makeChild(db: SupabaseClient, opts: { profileId?: string; first: string; sponsorId?: string }) {
  const { data, error } = await db
    .from("beneficiaries")
    .insert({
      profile_id: opts.profileId ?? null,
      first_name: opts.first,
      last_name: "Secretsurname",
      date_of_birth: "2014-05-01",
      address: "12 Private Road",
      guardian_phone: "08099999999",
      household_income: "none",
      health_conditions: "asthma",
      sponsor_id: opts.sponsorId ?? null,
      interests: "football",
      aspirations: "doctor",
      class_level: "JSS2",
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(`child insert failed: ${error?.message}`);
  return data.id as string;
}

export async function makeMentor(db: SupabaseClient, profileId: string) {
  const { data, error } = await db
    .from("mentors")
    .insert({
      profile_id: profileId,
      profession: "Engineer",
      mentor_track: "tech",
      vetting_status: "cleared",
      code_of_conduct_accepted_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(`mentor insert failed: ${error?.message}`);
  return data.id as string;
}

export async function makeActiveMatch(db: SupabaseClient, mentorId: string, childId: string) {
  const { data, error } = await db
    .from("mentorship_matches")
    .insert({ mentor_id: mentorId, beneficiary_id: childId, status: "active", consent_mentor: true, consent_guardian: true })
    .select("id")
    .single();
  if (error || !data) throw new Error(`match insert failed: ${error?.message}`);
  return data.id as string;
}

export async function login(page: Page, user: TestUser) {
  await page.goto("/login");
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/dashboard\//, { timeout: 30_000 });
}
