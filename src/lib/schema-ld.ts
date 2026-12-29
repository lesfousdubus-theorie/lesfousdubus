import chronologieData from "@/components/chronologie/chronologie.json";
import {
  THEORY_VIDEO_URL,
  THEORY_VIDEO_EMBED_URL,
  THEORY_VIDEO_THUMBNAIL_URL,
  THEORY_VIDEO_UPLOAD_DATE,
  THEORY_VIDEO_DURATION,
} from "@/lib/theory-video";

/**
 * Données structurées de l’accueil ; la présence de balisage ne garantit pas
 * un résultat enrichi.
 */

export const SITE_URL = "https://lesfousdubus.sbs";
/** Dernière modification significative des pages et de leurs métadonnées. */
export const SITE_UPDATED_AT = "2026-12-29T22:13:00Z";
export const CHRONOLOGIE_URL = `${SITE_URL}/chronologie`;
export const CHRONOLOGIE_TITLE = "Frise chronologique de One Piece : La Théorie des Fous du Bus";
export const CHRONOLOGIE_DESCRIPTION =
  "Explore la frise chronologique 3D interactive de One Piece (version adaptée de la théorie des fous du bus du Mont Corvo) : les 92 événements clés du Passé, du Présent et du Futur, les 15 retours dans le temps et les 3 mondes du Harley.";
export const CHRONOLOGIE_SOCIAL_IMAGE = {
  url: `${SITE_URL}/og-chronologie-preview.jpg?v=3`,
  width: 1200,
  height: 630,
  alt: CHRONOLOGIE_TITLE,
  type: "image/jpeg",
};
export const SITE_NAME = "Les Fous du Bus — La Théorie One Piece";
export const THEORY_TITLE = "La Théorie des Fous du Bus — Le Siècle Oublié est le Présent";
export const THEORY_DESCRIPTION =
  "Découvre la théorie One Piece du Mont Corvo : le Siècle Oublié serait le présent, Joy Boy serait Luffy et les légendes du passé viendraient du futur.";
export const SITE_CREATOR_NAME = "Epikaigle";
export const SITE_CREATOR_HANDLE = "@Epikaigle";
export const SITE_CREATOR_URL = "https://x.com/Epikaigle";
export const SITE_GITHUB_URL = "https://github.com/lesfousdubus-theorie/lesfousdubus";

export const SOCIAL_IMAGE = {
  url: `${SITE_URL}/og-bus-preview.jpg`,
  width: 1200,
  height: 630,
  alt: THEORY_TITLE,
  type: "image/jpeg",
};

const siteCreatorEntity = {
  "@type": "Person",
  "@id": `${SITE_URL}/#creator`,
  name: SITE_CREATOR_NAME,
  url: SITE_CREATOR_URL,
  sameAs: [SITE_CREATOR_URL, SITE_GITHUB_URL],
};

const sitePublisherEntity = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Les Fous du Bus",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/icon-512.png`,
    width: 512,
    height: 512,
  },
  sameAs: [SITE_CREATOR_URL, SITE_GITHUB_URL],
};

const onePieceWorkEntity = {
  "@type": "CreativeWorkSeries",
  name: "One Piece",
  sameAs: "https://en.wikipedia.org/wiki/One_Piece",
  author: {
    "@type": "Person",
    name: "Eiichiro Oda",
    sameAs: "https://en.wikipedia.org/wiki/Eiichiro_Oda",
  },
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: [
    "Théorie des Fous du Bus",
    "Le Siècle Oublié est le Présent",
    "Les Fous du Bus",
    "Théorie One Piece Fous du Bus",
    "The Bus Fools Theory",
    "The Void Century is the Present",
  ],
  url: SITE_URL,
  inLanguage: ["fr-FR", "en-US"],
  description: THEORY_DESCRIPTION,
  dateModified: SITE_UPDATED_AT,
  about: onePieceWorkEntity,
  creator: siteCreatorEntity,
  publisher: sitePublisherEntity,
};

export const webApplicationJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${SITE_URL}/#app`,
  name: THEORY_TITLE,
  alternateName: "The Bus Fools Theory — Interactive 3D Bus on Grand Line",
  url: SITE_URL,
  mainEntityOfPage: SITE_URL,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  description: THEORY_DESCRIPTION,
  applicationCategory: "EntertainmentApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript and WebGL",
  inLanguage: ["fr-FR", "en-US"],
  isAccessibleForFree: true,
  isFamilyFriendly: true,
  dateModified: SITE_UPDATED_AT,
  image: SOCIAL_IMAGE.url,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "EUR",
  },
  about: onePieceWorkEntity,
  author: siteCreatorEntity,
  publisher: sitePublisherEntity,
};

export const videoJsonLd = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "@id": `${SITE_URL}/#theory-video`,
  url: THEORY_VIDEO_URL,
  name: "La théorie One Piece qui explique tout. (Théorie des fous du bus)",
  description:
    "La théorie des Fous du Bus expliquée par le Mont Corvo : le Siècle Oublié serait le présent de One Piece, Laugh Tale serait Roadstar à une autre époque et Joy Boy serait Luffy.",
  thumbnailUrl: [
    THEORY_VIDEO_THUMBNAIL_URL,
    `${SITE_URL}/og-bus-preview.jpg`,
  ],
  uploadDate: THEORY_VIDEO_UPLOAD_DATE,
  duration: THEORY_VIDEO_DURATION,
  embedUrl: THEORY_VIDEO_EMBED_URL,
  isFamilyFriendly: true,
  about: onePieceWorkEntity,
  creator: {
    "@type": "Organization",
    name: "Mont Corvo",
    url: "https://www.youtube.com/@MontCorvo",
    sameAs: "https://www.youtube.com/@MontCorvo",
  },
  publisher: {
    "@type": "Organization",
    name: "Mont Corvo",
    url: "https://www.youtube.com/@MontCorvo",
    sameAs: "https://www.youtube.com/@MontCorvo",
  },
  inLanguage: "fr-FR",
};

export const chronologiePageJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${CHRONOLOGIE_URL}/#webpage`,
  url: CHRONOLOGIE_URL,
  name: CHRONOLOGIE_TITLE,
  description: CHRONOLOGIE_DESCRIPTION,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  inLanguage: ["fr-FR", "en-US"],
  dateModified: SITE_UPDATED_AT,
  primaryImageOfPage: {
    "@type": "ImageObject",
    url: CHRONOLOGIE_SOCIAL_IMAGE.url,
    width: CHRONOLOGIE_SOCIAL_IMAGE.width,
    height: CHRONOLOGIE_SOCIAL_IMAGE.height,
  },
  about: onePieceWorkEntity,
  creator: siteCreatorEntity,
  publisher: sitePublisherEntity,
};

export const chronologieBreadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Accueil",
      item: SITE_URL,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Chronologie",
      item: CHRONOLOGIE_URL,
    },
  ],
};

export const chronologieItemListJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Événements de la frise chronologique de One Piece (Théorie des Fous du Bus)",
  numberOfItems: chronologieData.events.length,
  itemListOrder: "https://schema.org/ItemListOrderAscending",
  itemListElement: chronologieData.events.map((event, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: event.title,
    description: event.text,
  })),
};
