import Link from "next/link";
import IrisPicker from "@/components/IrisPicker";
import StickyBar from "@/components/StickyBar";

/** The drive has the same sections as the home page, so its links stay on it. It also has the accent picker. */
export default function SiteHeader({ drive = false }: { drive?: boolean }) {
  const page = drive ? "/drive" : "/";
  return (
    <StickyBar>
      <Link className="name" href="/">Muhammad Ali Awan</Link>
      <nav aria-label="Main">
        <Link href={`${page}#work`}>Work</Link>
        <Link href={`${page}#experience`}>Experience</Link>
        <Link href="/about" transitionTypes={["pupil"]}>About</Link>
        <Link href="/cv" transitionTypes={["pupil"]}>CV</Link>
        <Link href={`${page}#contact`}>Contact</Link>
      </nav>
      {drive && <IrisPicker />}
    </StickyBar>
  );
}
