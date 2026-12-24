import { SAVE_UNSENT_FORMS } from "@/lib/client/form-draft";

// Goes above the first box of every form that uses createDraft(), so people see it before they
// type. Shows only while SAVE_UNSENT_FORMS is on.
export default function DraftNotice({ className = "text-sm text-slate-600" }: { className?: string }) {
  if (!SAVE_UNSENT_FORMS) return null;
  return (
    <p className={className}>
      If you start this form and don&apos;t send it, we may save the contact details you type and follow up once. See our{" "}
      <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Notice</a>.
    </p>
  );
}
