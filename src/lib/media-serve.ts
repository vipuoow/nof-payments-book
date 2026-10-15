import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { parseRange } from "./media";

/** 미디어 파일 하나를 내보낸다. Range를 지원하고, 주소에 ?v=가 있으면 오래 캐시한다. 없으면 404 */
export async function serveMedia(request: NextRequest, path: string, type: string): Promise<Response> {
  let size: number;
  try {
    size = (await stat(path)).size;
  } catch {
    return new Response("없는 파일이에요.", { status: 404 });
  }
  const headers = new Headers({
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": request.nextUrl.searchParams.has("v") ? "public, max-age=31536000, immutable" : "public, max-age=300",
  });
  const range = parseRange(request.headers.get("range"), size);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  const { start, end } = range ?? { start: 0, end: size - 1 };
  headers.set("Content-Length", String(end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  const body = Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream;
  return new Response(body, { status: range ? 206 : 200, headers });
}
