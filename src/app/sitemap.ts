import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, image: string) => ({ url: site.url + path, lastModified: site.updated, images: [site.url + image] });
  return [
    page("", "/opengraph-image.jpg"),
    page("/about", "/images/ali-awan-portrait.jpg"),
    page("/cv", "/opengraph-image.jpg"),
    page("/work", "/opengraph-image.jpg"),
    ...projects.map(({ slug }) => page(`/work/${slug}`, `/og/${slug}.jpg`)),
  ];
}
