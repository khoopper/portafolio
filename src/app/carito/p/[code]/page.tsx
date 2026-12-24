import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSharedPlaylist, openInCarito } from "@/lib/carito/shared-playlist";
import styles from "./playlist.module.css";

interface PageProps {
  params: Promise<{ code: string }>;
}

export const viewport: Viewport = { themeColor: "#0b0b0e" };

/** The card WhatsApp draws: the covers, the name and who shares it. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params;
  const playlist = await getSharedPlaylist(code);
  if (!playlist) return { title: "Carito Music" };
  const title = playlist.name;
  const description = playlist.from ? `Compartida por ${playlist.from}` : "Compartida contigo";
  const image = { url: `/carito/p/${code}/caratula`, width: 1200, height: 630, type: "image/jpeg", alt: title };
  return {
    title: { absolute: title },
    description,
    icons: { icon: "/carito/icono-192.webp", apple: "/carito/icono-512.png" },
    openGraph: { type: "website", siteName: "Carito Music", url: `/carito/p/${code}`, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** khoopper.com/carito/p/<code>: a playlist shared from Carito Music. With the app installed, Android opens it there and this page is never seen. */
export default async function SharedPlaylistPage({ params }: PageProps) {
  const { code } = await params;
  const playlist = await getSharedPlaylist(code);
  if (!playlist) notFound();
  const open = openInCarito(code, (await headers()).get("user-agent") ?? "");
  return (
    <main className={styles.page}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn by the app at its size, straight from the database */}
      <img className={styles.cover} src={`/carito/p/${code}/caratula`} width={1200} height={630} alt="" />
      <h1 className={styles.name}>{playlist.name}</h1>
      <p className={styles.from}>{playlist.from ? `Compartida por ${playlist.from}` : "Compartida contigo"}</p>
      {open && (
        <a className={styles.open} href={open}>
          Abrir en Carito Music
        </a>
      )}
      <Link className={styles.get} href="/carito">
        ¿No tienes Carito? Descárgala
      </Link>
    </main>
  );
}
