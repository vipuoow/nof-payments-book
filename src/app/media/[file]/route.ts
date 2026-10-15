import { join } from "node:path";
import type { NextRequest } from "next/server";
import { MEDIA_FILES, mediaDir } from "@/lib/media";
import { serveMedia } from "@/lib/media-serve";

/**
 * 처음 화면 배경 영상(landing.mp4)과 멈춘 그림(landing.jpg). 휴대폰이 필요한 부분만 받도록 Range를 지원한다.
 * 주소에 ?v=<수정 시각>을 붙여 부르므로 오래 캐시해도 파일을 바꾸면 새로 받는다.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/media/[file]">) {
  const { file } = await ctx.params;
  const type = MEDIA_FILES[file];
  if (!type) return new Response("없는 파일이에요.", { status: 404 });
  return serveMedia(request, join(mediaDir(), file), type);
}
