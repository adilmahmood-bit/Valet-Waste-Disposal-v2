import sharp from "sharp";
import { db } from "./db";
import { detectRotation } from "./photo-orient";

// Visit photos live in the private "visit-photos" bucket. res_visits.photo_url stores
// "storage:visit-photos/<path>"; pages turn that into a short-lived signed URL.

const BUCKET = "visit-photos";
const PREFIX = `storage:${BUCKET}/`;

// Phones save photos sideways plus an EXIF tag saying how to turn them (Routific's are all
// "rotate 90°"). Not every screen or email client honors the tag, so turn the pixels upright
// and drop the tag. The tag is wrong when the phone points down at the bins, so Claude then
// checks the result (detectRotation) and it gets turned again if needed. Photos already
// upright, or in a format sharp can't read, pass through as-is.
export async function uprightPhoto(bytes: Buffer | Uint8Array): Promise<{ bytes: Buffer | Uint8Array; rotated: boolean }> {
  try {
    const { orientation } = await sharp(bytes).metadata();
    let out = orientation && orientation !== 1 ? await sharp(bytes).rotate().toBuffer() : bytes;
    const turn = await detectRotation(out);
    if (turn) out = await sharp(out).rotate(turn).toBuffer();
    if (out === bytes) return { bytes, rotated: false };
    return { bytes: await sharp(out).jpeg({ quality: 90, mozjpeg: true }).toBuffer(), rotated: true };
  } catch (e) {
    console.error("[photos] could not upright photo", e);
    return { bytes, rotated: false };
  }
}

export async function saveVisitPhoto(path: string, raw: Buffer | Uint8Array, contentType = "image/jpeg") {
  const { bytes, rotated } = await uprightPhoto(raw);
  if (rotated) contentType = "image/jpeg";
  const { error } = await db().storage.from(BUCKET).upload(path, bytes, { contentType, upsert: true });
  if (error) throw new Error(`Photo upload failed: ${error.message}`);
  return `${PREFIX}${path}`;
}

// Signed URLs for any stored photos in `urls` (other values pass through unchanged).
export async function resolvePhotoUrls(urls: (string | null)[], expiresIn = 3600): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const stored = [...new Set(urls.filter((u): u is string => !!u && u.startsWith(PREFIX)))];
  for (const u of urls) if (u && !u.startsWith(PREFIX)) out.set(u, u);
  if (!stored.length) return out;
  const { data, error } = await db()
    .storage.from(BUCKET)
    .createSignedUrls(stored.map((u) => u.slice(PREFIX.length)), expiresIn);
  if (error) {
    console.error("[photos] signing failed", error.message);
    return out;
  }
  data?.forEach((d, i) => d.signedUrl && out.set(stored[i], d.signedUrl));
  return out;
}
