import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="case-top black wrap">
        <h1>Nothing to see here</h1>
        <p className="lead">That page doesn&rsquo;t exist, or it moved while nobody was looking.</p>
        <p className="links"><Link href="/">Back to the start</Link></p>
      </main>
    </>
  );
}
