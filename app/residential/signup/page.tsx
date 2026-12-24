import { redirect } from "next/navigation";

// "Get started" links across the site, blog posts and AI tools point here. It opens the online sign-up
// (/residential/signup/full), keeping the ZIP, plan and source. The sign-up links to the contact form.
export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") q.set(k, v);
  redirect(`/residential/signup/full${q.size ? `?${q}` : ""}`);
}
