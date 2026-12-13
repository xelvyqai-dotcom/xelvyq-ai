import type { MetadataRoute } from "next";

const siteUrl = "https://xelvyqai.live";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: siteUrl + "/work-from-home",
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: siteUrl + "/founder",
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: siteUrl + "/privacy",
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
