import type { MetadataRoute } from "next";

const siteUrl = "https://www.xelvyqai.live";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<[string, MetadataRoute.Sitemap[number]["changeFrequency"], number]> = [
    ["/", "weekly", 1],
    ["/about", "monthly", 0.8],
    ["/capabilities", "monthly", 0.9],
    ["/founder", "monthly", 0.8],
    ["/pricing", "weekly", 0.8],
    ["/studio", "weekly", 0.8],
    ["/flow", "weekly", 0.7],
    ["/creation-pipeline", "weekly", 0.7],
    ["/universe", "weekly", 0.7],
    ["/work-from-home", "monthly", 0.6],
    ["/identity-card", "monthly", 0.5],
    ["/privacy", "yearly", 0.3],
  ];
  return pages.map(([path, changeFrequency, priority]) => ({
    url: siteUrl + path,
    changeFrequency,
    priority,
  }));
}
