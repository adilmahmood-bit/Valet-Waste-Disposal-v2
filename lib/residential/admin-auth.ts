import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db, must } from "./db";
import { hashNewPassword, passwordProblem, verifyPassword } from "./portal-auth";

// Per-person admin logins (res_admin_users: email + password) and a signed session cookie that
// names the person. ADMIN_PASSWORD, the old shared password, is now only the setup code needed
// to create an account, so nobody can make one without it.
const COOKIE = "vwd_admin";
const TTL_SECONDS = 60 * 60 * 24 * 14;

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s) throw new Error("ADMIN_SESSION_SECRET is not set in .env.local");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// True when the setup code matches ADMIN_PASSWORD.
export function setupCodeMatches(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  return !!expected && safeEqual(input, expected);
}

// ---------- lockout ----------
// Wrong passwords are counted per email and visitor, so a stranger guessing can't lock Adil or Adnan
// out. A browser that has signed in before carries a signed cookie and gets its own count; every other
// browser also shares one larger count per email, because an IP address can be faked.
export const LOCK_MINUTES = 15;
const MAX_PER_VISITOR = 5;
const MAX_NEW_BROWSERS = 30;
const DEVICE_COOKIE = "vwd_admin_device";

// This browser's id when it has signed in to this account before.
async function knownDevice(email: string) {
  const [id, sig] = ((await cookies()).get(DEVICE_COOKIE)?.value ?? "").split(".");
  if (!id || !sig) return null;
  const user = must(await db().from("res_admin_users").select("id").eq("email", email).maybeSingle()) as { id: string } | null;
  return user && safeEqual(sig, sign(`device:${user.id}:${id}`)) ? id : null;
}

// Call before checking a password. Null = locked. Each try is saved before it is counted, so guesses
// sent at the same moment can't all slip under the limit.
export async function startLoginAttempt(rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  const device = await knownDevice(email);
  const h = await headers();
  const visitor = device ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? h.get("x-real-ip") ?? "unknown";
  const key = (who: string) => `admin_try:${createHash("sha256").update(`${email}|${who}`).digest("hex").slice(0, 32)}`;
  const limits: [string, number][] = [[key(`visitor:${visitor}`), MAX_PER_VISITOR]];
  if (!device) limits.push([key("new-browsers"), MAX_NEW_BROWSERS]);

  const cutoff = new Date(Date.now() - LOCK_MINUTES * 60_000).toISOString();
  must(await db().from("res_app_state").delete().like("key", "admin_try:%").lt("updated_at", cutoff).select("key"));
  const id = randomUUID();
  const now = new Date().toISOString();
  must(await db().from("res_app_state").insert(limits.map(([k]) => ({ key: `${k}:${id}`, value: {}, updated_at: now }))).select("key"));
  for (const [k, max] of limits) {
    const { count, error } = await db().from("res_app_state").select("key", { count: "exact", head: true }).like("key", `${k}:%`).gte("updated_at", cutoff);
    if (error) throw new Error(error.message);
    if ((count ?? 0) > max) {
      // A refused try isn't counted, so the lock ends 15 minutes after the guesses that caused it.
      await db().from("res_app_state").delete().in("key", limits.map(([x]) => `${x}:${id}`));
      return null;
    }
  }
  return {
    // The right password clears this visitor's count, and this try from the shared one.
    succeeded: async () => {
      await db().from("res_app_state").delete().like("key", `${limits[0][0]}:%`);
      await db().from("res_app_state").delete().in("key", limits.map(([k]) => `${k}:${id}`));
    },
  };
}

type AdminUser = { id: string; email: string; name: string; password_hash: string };
let dummyHash: Promise<string> | undefined;

// The account's id when the email and password match, else null. Takes as long either way.
export async function checkAdminLogin(rawEmail: string, password: string) {
  const email = rawEmail.trim().toLowerCase();
  const user = must(await db().from("res_admin_users").select("id, password_hash").eq("email", email).maybeSingle()) as
    | Pick<AdminUser, "id" | "password_hash">
    | null;
  if (!user) {
    await verifyPassword(password, await (dummyHash ??= hashNewPassword("no-such-admin-account")));
    return null;
  }
  if (!(await verifyPassword(password, user.password_hash))) return null;
  await db().from("res_admin_users").update({ last_login_at: new Date().toISOString() }).eq("id", user.id);
  return user.id;
}

// Creates an admin account. Returns its id, or an error message to show.
export async function createAdminUser(input: { name: string; email: string; password: string; confirm: string }) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!name) return { error: "Add your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email doesn't look right." };
  const problem = passwordProblem(input.password, input.confirm, email);
  if (problem) return { error: problem };
  const res = await db()
    .from("res_admin_users")
    .insert({ email, name: name.slice(0, 80), password_hash: await hashNewPassword(input.password) })
    .select("id")
    .single();
  if (res.error?.code === "23505") return { error: "There's already an account with that email. Log in instead." };
  return { id: (must(res) as { id: string }).id };
}

export async function startAdminSession(userId: string) {
  const exp = String(Math.floor(Date.now() / 1000) + TTL_SECONDS);
  const value = `${userId}.${exp}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL_SECONDS,
  });
  const device = randomUUID();
  (await cookies()).set(DEVICE_COOKIE, `${device}.${sign(`device:${userId}:${device}`)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}

// Asked on every page and action, so removing someone's account signs them out right away. Once per page.
const accountExists = cache(async (id: string) => !!must(await db().from("res_admin_users").select("id").eq("id", id).maybeSingle()));

// The signed-in admin's account id, or null. Sessions from before per-person logins
// (no id in the cookie) no longer count, so everyone signs in again once.
export async function currentAdminId() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig || !safeEqual(sig, sign(`${id}.${exp}`))) return null;
  return Number(exp) > Date.now() / 1000 && (await accountExists(id)) ? id : null;
}

export async function isAdmin() {
  return (await currentAdminId()) !== null;
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/residential/login");
}
