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
      url: siteUrl + "/privacy",
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
