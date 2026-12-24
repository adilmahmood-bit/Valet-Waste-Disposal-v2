import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PASSWORD_MIN, requireCustomer } from "@/lib/residential/portal-auth";
import CreatePasswordForm from "./CreatePasswordForm";

export const metadata: Metadata = { title: "Create your password" };

// Every customer must have a password. The first time they sign in (with an emailed link),
// /account sends them here before showing the portal. With ?reset=1 they already had one and signed in
// with an emailed link, so they pick a new one or keep it.
export default async function WelcomePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const customer = await requireCustomer();
  const reset = !!customer.password_set_at && (await searchParams).reset === "1";
  if (customer.password_set_at && !reset) redirect("/account");
  const first = customer.name.replace(/\s*\(.*\)\s*/, "").split(" ")[0] || "there";
  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold">{reset ? "Choose a new password" : `Welcome, ${first}`}</h1>
      <p className="mt-3 text-slate-700">
        {reset ? "You're signed in. If you forgot your password, set a new one here." : "Create a password for your account."} Next time, sign in with <strong>{customer.email}</strong> and this password.
      </p>
      <CreatePasswordForm email={customer.email} minLength={PASSWORD_MIN} />
      {reset && (
        <p className="mt-4 text-center">
          <Link href="/account" className="font-semibold text-res-teal-dark underline underline-offset-4">Keep my current password</Link>
        </p>
      )}
    </div>
  );
}
