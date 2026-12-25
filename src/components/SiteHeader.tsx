import Link from "next/link";
import IrisPicker from "@/components/IrisPicker";
import StickyBar from "@/components/StickyBar";

export default function SiteHeader() {
  return (
    <StickyBar>
      <Link className="name" href="/">Muhammad Ali Awan</Link>
      <nav aria-label="Main">
        <Link href="/#experience">Experience</Link>
        <Link href="/#work">Work</Link>
        <Link href="/about" transitionTypes={["pupil"]}>About</Link>
        <Link href="/cv" transitionTypes={["pupil"]}>CV</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
      <IrisPicker />
    </StickyBar>
  );
}
