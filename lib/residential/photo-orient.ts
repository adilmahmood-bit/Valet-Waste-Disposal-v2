import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import sharp from "sharp";
import { z } from "zod";

// Phones pointed down at trash cans often record the wrong "which way is up" tag, so some
// photos still come out sideways after the EXIF rotation. Claude Haiku is shown the photo
// turned four ways (A = as is, B/C/D = 90/180/270 clockwise) and picks the upright one;
// picking among options is more reliable than asking how far to turn. Runs only when
// ANTHROPIC_API_KEY is set; any failure means "leave the photo as it is".

const TURNS = { A: 0, B: 90, C: 180, D: 270 } as const;
const Pick = z.object({ upright: z.enum(["A", "B", "C", "D"]) });

const PROMPT = [
  "These are the same proof-of-service photo from a trash can valet, rotated four different ways and labeled A, B, C and D.",
  "The photo usually shows wheeled trash, recycling or yard-waste bins at a curb, driveway, side yard or garage, often at night.",
  "Which one is upright, the way the photographer saw it? Upright means: ground and sidewalk at the bottom, sky, trees and building tops at the top,",
  "bins standing with lids up and wheels down, any text on the bins or houses reading normally. A low or tilted angle looking down a row of bins is still upright if the bins stand lid-up.",
].join(" ");

let client: Anthropic | null = null;

export async function detectRotation(bytes: Buffer | Uint8Array): Promise<0 | 90 | 180 | 270> {
  if (!process.env.ANTHROPIC_API_KEY) return 0;
  try {
    client ??= new Anthropic();
    const small = await sharp(bytes).resize(384, 384, { fit: "inside" }).toBuffer();
    const content: Anthropic.ContentBlockParam[] = [];
    for (const [label, deg] of Object.entries(TURNS)) {
      const img = await sharp(small).rotate(deg).jpeg({ quality: 80 }).toBuffer();
      content.push({ type: "text", text: `${label}:` }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.toString("base64") } });
    }
    content.push({ type: "text", text: PROMPT });
    const res = await client.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(Pick) },
      messages: [{ role: "user", content }],
    });
    if (res.stop_reason !== "end_turn" || !res.parsed_output) return 0;
    return TURNS[res.parsed_output.upright];
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error(`[photos] orientation check failed (${e.status})`, e.message);
    else console.error("[photos] orientation check failed", e);
    return 0;
  }
}
