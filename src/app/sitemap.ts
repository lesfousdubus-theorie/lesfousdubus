import type { MetadataRoute } from "next";
import { CHRONOLOGIE_URL, SITE_URL, SITE_UPDATED_AT } from "@/lib/schema-ld";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: SITE_UPDATED_AT,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: CHRONOLOGIE_URL,
      lastModified: SITE_UPDATED_AT,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
