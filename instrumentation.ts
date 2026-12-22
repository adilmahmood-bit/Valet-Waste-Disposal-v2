// Runs once when the server starts, which on Hostinger is after every deploy.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { submitChangedPages } = await import("@/lib/indexnow");
  // Wait until the new version is the one answering on the live address.
  setTimeout(submitChangedPages, 60_000).unref();
}
