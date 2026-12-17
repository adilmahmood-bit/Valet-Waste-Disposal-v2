import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/residential/admin-auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin/residential");
  return (
    <div className="max-w-sm mx-auto mt-16 rounded-2xl bg-white border border-slate-200 p-6">
      <h1 className="text-xl font-semibold">Admin login</h1>
      <LoginForm />
      <p className="mt-4 text-sm text-slate-600">
        No account yet?{" "}
        <Link href="/admin/residential/create-account" className="font-semibold text-res-teal-dark hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
