import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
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
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}

// The signed-in admin's account id, or null. Sessions from before per-person logins
// (no id in the cookie) no longer count, so everyone signs in again once.
export async function currentAdminId() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig || !safeEqual(sig, sign(`${id}.${exp}`))) return null;
  return Number(exp) > Date.now() / 1000 ? id : null;
}

export async function isAdmin() {
  return (await currentAdminId()) !== null;
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/residential/login");
}
