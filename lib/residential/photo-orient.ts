import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import sharp from "sharp";
import { z } from "zod";

// Phones pointed down at trash cans often record the wrong "which way is up" tag, so some
// photos still come out sideways after the EXIF rotation. This asks Claude Haiku to look at a small
// copy and say how far to turn it. Runs only when ANTHROPIC_API_KEY is set; any failure
// means "leave the photo as it is".

const Turn = z.object({ rotate_clockwise: z.enum(["0", "90", "180", "270"]) });

const PROMPT = [
  "This is a proof-of-service photo from a trash can valet: usually wheeled trash, recycling or yard-waste bins at a curb, driveway, side yard or garage, often at night.",
  "Decide how many degrees the image must be rotated CLOCKWISE so it is upright, the way the photographer saw it: ground and sidewalk at the bottom, sky and building tops at the top, bins standing with lids up and wheels down, any text on the bins reading normally.",
  "A low or tilted angle looking down a row of bins is still upright if the bins stand lid-up. Answer 0 when it is already upright.",
].join(" ");

let client: Anthropic | null = null;

export async function detectRotation(bytes: Buffer | Uint8Array): Promise<0 | 90 | 180 | 270> {
  if (!process.env.ANTHROPIC_API_KEY) return 0;
  try {
    client ??= new Anthropic();
    const small = await sharp(bytes).resize(512, 512, { fit: "inside" }).jpeg({ quality: 80 }).toBuffer();
    const res = await client.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(Turn) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: small.toString("base64") } },
            { type: "text", text: PROMPT },
          ],
        },
      ],
    });
    if (res.stop_reason !== "end_turn" || !res.parsed_output) return 0;
    return Number(res.parsed_output.rotate_clockwise) as 0 | 90 | 180 | 270;
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error(`[photos] orientation check failed (${e.status})`, e.message);
    else console.error("[photos] orientation check failed", e);
    return 0;
  }
}
