import { requireAdmin } from "@/lib/residential/admin-auth";
import { db, must } from "@/lib/residential/db";
import { resolvePhotoUrls } from "@/lib/residential/photos";
import { workPhotoIds } from "@/lib/residential/workPhotos";

export const dynamic = "force-dynamic";

type Row = { id: string; date: string; type: "out" | "back"; photo_url: string; res_addresses: { city: string; street: string } | null };

// Every stored visit photo, newest first, for picking photos for the homes page gallery.
// The id under each photo goes in lib/residential/workPhotos.ts.
export default async function PhotosPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const type = (await searchParams).type === "back" ? "back" : "out";
  const rows = must(
    await db()
      .from("res_visits")
      .select("id, date, type, photo_url, res_addresses(city, street)")
      .eq("type", type)
      .like("photo_url", "storage:%")
      .order("date", { ascending: false })
      .limit(200),
  ) as unknown as Row[];
  const urls = await resolvePhotoUrls(rows.map((r) => r.photo_url));
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold">Visit photos</h1>
      <p className="mt-1 text-sm text-slate-600">
        {rows.length} {type === "out" ? "cans-out" : "cans-back"} photos.{" "}
        <a href={`?type=${type === "out" ? "back" : "out"}`} className="underline">Show {type === "out" ? "cans-back" : "cans-out"} photos</a>.
        {" "}Photos with a teal border are on the homes page.
      </p>
      <div className="mt-4 grid gap-3 grid-cols-2 md:grid-cols-4">
        {rows.map((r, i) => (
          <figure key={r.id} className={`rounded-xl bg-white p-2 border-2 ${workPhotoIds.has(r.id) ? "border-res-teal" : "border-slate-200"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls.get(r.photo_url)} alt="" className="w-full aspect-[4/3] object-cover rounded-lg" />
            <figcaption className="mt-1 text-xs text-slate-600">
              <span className="font-semibold text-res-navy">#{i + 1}</span> · {r.res_addresses?.city} · {r.date}
              <br />
              <span className="font-mono text-[10px]">{r.id}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
