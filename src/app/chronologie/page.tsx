import type { Metadata } from "next";
import Link from "next/link";
import ChronologieClient from "@/components/chronologie/ChronologieClient";
import StructuredData from "@/components/StructuredData";
import { events, periods } from "@/components/chronologie/chronology";
import {
  CHRONOLOGIE_DESCRIPTION,
  CHRONOLOGIE_SOCIAL_IMAGE,
  CHRONOLOGIE_TITLE,
  CHRONOLOGIE_URL,
  SITE_CREATOR_HANDLE,
  chronologieBreadcrumbJsonLd,
  chronologieItemListJsonLd,
  chronologiePageJsonLd,
} from "@/lib/schema-ld";
import { THEORY_VIDEO_URL } from "@/lib/theory-video";

export const metadata: Metadata = {
  title: { absolute: CHRONOLOGIE_TITLE },
  description: CHRONOLOGIE_DESCRIPTION,
  alternates: { canonical: CHRONOLOGIE_URL },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    alternateLocale: ["en_US"],
    url: CHRONOLOGIE_URL,
    siteName: "Les Fous du Bus : La Théorie One Piece",
    title: CHRONOLOGIE_TITLE,
    description: CHRONOLOGIE_DESCRIPTION,
    images: [CHRONOLOGIE_SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: CHRONOLOGIE_TITLE,
    description: CHRONOLOGIE_DESCRIPTION,
    images: [CHRONOLOGIE_SOCIAL_IMAGE],
    creator: SITE_CREATOR_HANDLE,
  },
  robots: {
    index: true,
    follow: true,
    "max-video-preview": -1,
    "max-image-preview": "large",
    "max-snippet": -1,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function ChronologiePage() {
  return (
    <main id="site-content" className="relative h-dvh w-screen overflow-hidden">
      <StructuredData data={chronologiePageJsonLd} />
      <StructuredData data={chronologieBreadcrumbJsonLd} />
      <StructuredData data={chronologieItemListJsonLd} />

      <ChronologieClient />

      <noscript>
        <div className="fixed inset-0 z-[400] overflow-y-auto overscroll-contain bg-[#04071c] p-6 text-white">
          <div className="mx-auto max-w-3xl space-y-6">
            <h1 className="text-2xl font-black">{CHRONOLOGIE_TITLE}</h1>
            <p className="text-sm leading-relaxed text-[#dfe5ff]">{CHRONOLOGIE_DESCRIPTION}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="bus-btn-primary inline-flex rounded-full px-5 py-2.5 text-sm font-semibold">
                Retourner au bus
              </Link>
              <a
                href={THEORY_VIDEO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bus-btn-secondary inline-flex rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                Regarder la vidéo sur YouTube
              </a>
            </div>
            {periods.map((period) => (
              <section key={period.id} className="space-y-3 border-t border-white/15 pt-4">
                <h2 className="text-lg font-bold" style={{ color: period.color }}>
                  {period.label}
                </h2>
                <ul className="space-y-3">
                  {events
                    .filter((event) => event.period.id === period.id)
                    .map((event) => (
                      <li key={event.id}>
                        <strong>{event.title}</strong> ({event.date}) : {event.text}
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </noscript>
    </main>
  );
}
