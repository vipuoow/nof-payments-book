import { join } from "node:path";
import type { NextRequest } from "next/server";
import { characterFile, mediaDir } from "@/lib/media";
import { serveMedia } from "@/lib/media-serve";

/** 캐릭터 부품 그림(.webp). 이름 규칙에 맞지 않으면 404 */
export async function GET(request: NextRequest, ctx: RouteContext<"/media/characters/[character]/[file]">) {
  const { character, file } = await ctx.params;
  const rel = characterFile(character, file);
  if (!rel) return new Response("없는 파일이에요.", { status: 404 });
  return serveMedia(request, join(mediaDir(), rel), "image/webp");
}
