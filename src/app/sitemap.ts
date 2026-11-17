import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/tlds`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/docs/mcp`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/docs`, changeFrequency: "monthly", priority: 0.6 },
    ...["authentication", "api", "errors"].map((p) => ({ url: `${site.url}/docs/${p}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    { url: `${site.url}/changelog`, changeFrequency: "weekly", priority: 0.4 },
    { url: `${site.url}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site.url}/imprint`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site.url}/datenschutz`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site.url}/impressum`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
