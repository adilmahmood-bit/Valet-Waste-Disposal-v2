// Saves the contact details of a form someone starts, so we can follow up if they never send it.
// Only the fields below ever leave the browser: never passwords, gate codes or typed messages.
// Disclosed above each form (components/DraftNotice.tsx) and in both privacy notices. Keep those in
// step with this list.

// OFF until Adil's lawyer okays it (Adil, 2026-12-24: California's wiretap law wants consent before
// capture). While off nothing is sent or saved, and the notices and alerts are off too. When turning
// it on, also set the UPDATED date in both privacy pages.
export const SAVE_UNSENT_FORMS: boolean = false;

export type DraftForm = "contact" | "trial" | "signup" | "waitlist" | "quote";
type Fields = Partial<Record<"name" | "email" | "phone" | "address", string>>;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// Make one per form with useState(() => createDraft("contact")).
export function createDraft(form: DraftForm) {
  let id = "";
  let last = "";
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  const send = (body: object) => {
    // One at a time, so a late save can't land after the form was sent.
    queue = queue.then(() =>
      fetch("/api/form-draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, form, ...body }), keepalive: true }).catch(() => null),
    );
    return queue;
  };

  const save = (v: Fields) => {
    clearTimeout(timer);
    if (!SAVE_UNSENT_FORMS || stopped) return;
    const fields = { name: text(v.name), email: text(v.email), phone: text(v.phone), address: text(v.address) };
    const reachable = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fields.email) || fields.phone.replace(/\D/g, "").length >= 10;
    const now = JSON.stringify(fields);
    if (!reachable || now === last) return;
    timer = setTimeout(() => {
      id ||= crypto.randomUUID?.() ?? "";
      if (!id) return;
      last = now;
      send(fields);
    }, 1500);
  };

  return {
    save,
    // For plain forms: <form onInput={draft.onInput}>
    onInput: (e: { currentTarget: HTMLFormElement }) => {
      const d = new FormData(e.currentTarget);
      if (text(d.get("website"))) return; // a bot filled the hidden field
      save({
        name: text(d.get("name")) || `${text(d.get("firstname"))} ${text(d.get("lastname"))}`,
        email: text(d.get("email")),
        phone: text(d.get("phone")) || text(d.get("mobile")),
        address: text(d.get("address")),
      });
    },
    // The form was sent, so the saved copies are deleted: this one, and any the same person left before
    // reloading the page (found by the email or phone they sent).
    done: (v: { email?: unknown; phone?: unknown }): Promise<unknown> => {
      stopped = true;
      clearTimeout(timer);
      if (!SAVE_UNSENT_FORMS) return Promise.resolve();
      return send({ done: true, email: text(v.email), phone: text(v.phone) });
    },
  };
}
