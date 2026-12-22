"use client";

import { useFormStatus } from "react-dom";
import { btn, btnGhost } from "../ui";

// A form button that asks first (when `confirm` is set) and locks while the action runs.
export default function SubmitButton({ children, confirm, ghost, formAction }: {
  children: React.ReactNode;
  confirm?: string;
  ghost?: boolean;
  formAction?: (f: FormData) => Promise<void>;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      formAction={formAction}
      disabled={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
      className={`${ghost ? btnGhost : btn} disabled:opacity-60`}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
