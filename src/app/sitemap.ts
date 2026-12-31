import type { MetadataRoute } from "next";
import { toutesLesAdresses } from "@/lib/public/requetes";
import { urlSite } from "@/lib/url-site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["/", "/catalogue", "/lieux", "/education", "/a-propos"].map((chemin) => ({ chemin, modifiee: undefined }));
  return [...pages, ...(await toutesLesAdresses())].map(({ chemin, modifiee }) => ({
    url: new URL(chemin, urlSite()).toString(),
    lastModified: modifiee,
  }));
}
