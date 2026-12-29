import type { Metadata } from "next";
import { contact } from "@/data/resume";

export const site = {
  url: "https://ali-awan.vercel.app",
  name: "Muhammad Ali Awan",
  title: "Muhammad Ali Awan | Full-Stack Software Engineer",
  description:
    "Portfolio of Muhammad Ali Awan (Ali Awan), a full-stack software engineer from Pakistan working in TypeScript, Next.js, React, Node.js and Python.",
  updated: "2026-12-30",
};

const shareImage = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Ali Awan's name among the peaks of a valley at dawn, seen through a pupil" };

/** Everything a page needs for search results and link previews. */
export function pageMetadata(page: { path: string; title: string; description: string; image?: { url: string; alt: string } }): Metadata {
  const { path, title, description } = page;
  const image = page.image ? { ...page.image, width: 1200, height: 630 } : shareImage;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: site.name, locale: "en_GB", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image], creator: "@MuhammaAli_7359" },
  };
}

const id = (name: string) => `${site.url}/#${name}`;

export const person = {
  "@type": "Person",
  "@id": id("person"),
  name: site.name,
  alternateName: ["Ali Awan", "Muhammed Ali Awan"],
  givenName: "Muhammad Ali",
  familyName: "Awan",
  url: site.url,
  mainEntityOfPage: `${site.url}/about`,
  image: `${site.url}/images/ali-awan.jpg`,
  jobTitle: "Software Engineer",
  description: site.description,
  worksFor: { "@type": "Organization", name: "Vereon Nexus" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "COMSATS University Islamabad" },
  nationality: { "@type": "Country", name: "Pakistan" },
  knowsAbout: ["Full-stack web development", "TypeScript", "JavaScript", "Next.js", "React", "Node.js", "Python", "Kotlin", "Flutter", "Elasticsearch", "MongoDB", "LLM integration", "Eye tracking"],
  sameAs: [contact.github, ...contact.profiles.map(([, href]) => href)],
};

export const website = {
  "@type": "WebSite",
  "@id": id("website"),
  url: site.url,
  name: site.name,
  alternateName: ["Ali Awan", "ali-awan.vercel.app"],
  description: site.description,
  inLanguage: "en",
  publisher: { "@id": id("person") },
};

export const breadcrumbs = (name: string, path: string) => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: site.name, item: site.url },
    { "@type": "ListItem", position: 2, name, item: site.url + path },
  ],
});
