import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/residential/admin-auth";
import CreateAccountForm from "./CreateAccountForm";

export default async function CreateAccountPage() {
  if (await isAdmin()) redirect("/admin/residential");
  return (
    <div className="max-w-sm mx-auto mt-16 rounded-2xl bg-white border border-slate-200 p-6">
      <h1 className="text-xl font-semibold">Create admin account</h1>
      <p className="mt-2 text-sm text-slate-600">
        You need the setup code (the old shared admin password) from Adil.
      </p>
      <CreateAccountForm />
      <p className="mt-4 text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/admin/residential/login" className="font-semibold text-res-teal-dark hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
