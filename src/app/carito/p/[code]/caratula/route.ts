import { getSharedCover } from "@/lib/carito/shared-playlist";

/** The picture of a shared playlist, for its card in WhatsApp and its page. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const cover = await getSharedCover((await params).code);
  if (!cover) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(cover), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
}
