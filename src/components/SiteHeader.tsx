import Link from "next/link";
import IrisPicker from "@/components/IrisPicker";

export default function SiteHeader() {
  return (
    <header className="black">
      <Link className="name" href="/">Muhammad Ali Awan</Link>
      <nav aria-label="Main">
        <Link href="/#experience">Experience</Link>
        <Link href="/#work">Work</Link>
        <Link href="/about" transitionTypes={["pupil"]}>About</Link>
        <Link href="/cv" transitionTypes={["pupil"]}>CV</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
      <IrisPicker />
    </header>
  );
}
