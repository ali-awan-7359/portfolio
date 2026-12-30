import Link from "next/link";
import Portrait from "@/components/Portrait";
import { contact, cvFile } from "@/data/resume";

export default function Hiring() {
  return (
    <section className="hire black" data-gaze="Hiring" data-road="1190 1400" data-shot="26 9 5 80 14 50 -0.08 0 0.9">
      <div className="wrap">
        <Portrait />
        <div>
          <p>I&rsquo;m a full-stack software engineer in Islamabad, and I&rsquo;ve built web apps professionally since 2023.</p>
          <dl>
            <div>
              <dt>I work across the whole stack</dt>
              <dd>TypeScript, Next.js, Kotlin and Elasticsearch, most recently for a UK client at Vereon Nexus.</dd>
            </div>
            <div>
              <dt>I&rsquo;ve put AI into working products</dt>
              <dd>Machine learning models and LLM-based systems at Horizon Tech Services.</dd>
            </div>
            <div>
              <dt>I can talk to the people as well as the code</dt>
              <dd>I&rsquo;ve coordinated software teams, and I went to school in the United States for a year.</dd>
            </div>
          </dl>
          <p className="hire-links">
            <Link className="button" href="/cv" transitionTypes={["pupil"]}>View my CV</Link>
            <a href={cvFile} download>Download it as a PDF</a>
            <a href={contact.whatsapp.href}>Message me on WhatsApp</a>
          </p>
        </div>
      </div>
    </section>
  );
}
