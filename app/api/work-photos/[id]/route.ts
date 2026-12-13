import { db } from "@/lib/residential/db";
import { workPhotoIds } from "@/lib/residential/workPhotos";

const PREFIX = "storage:visit-photos/";

// Serves one approved service photo for the homes page gallery. Only ids listed in
// lib/residential/workPhotos.ts are served; everything else is a 404.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!workPhotoIds.has(id)) return new Response("Not found", { status: 404 });
  const { data: visit } = await db().from("res_visits").select("photo_url").eq("id", id).maybeSingle();
  const url = visit?.photo_url as string | undefined;
  if (!url?.startsWith(PREFIX)) return new Response("Not found", { status: 404 });
  const { data, error } = await db().storage.from("visit-photos").download(url.slice(PREFIX.length));
  if (error || !data) return new Response("Not found", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": data.type || "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800",
    },
  });
}
