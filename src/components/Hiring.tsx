import Link from "next/link";
import Portrait from "@/components/Portrait";
import { contact, cvFile } from "@/data/resume";

export default function Hiring() {
  return (
    <section id="hiring" className="hire" data-gaze="Hiring">
      <div className="wrap">
        <Portrait />
        <div>
          <h2>Hiring? Look here.</h2>
          <p>I&rsquo;m a full-stack software engineer in Islamabad, and I&rsquo;ve built web apps professionally since 2023.</p>
          <dl>
            <div>
              <dt>I work across the whole stack</dt>
              <dd>TypeScript, Next.js, Kotlin and Elasticsearch, for a UK client at Vereon Nexus.</dd>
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
            <a className="button" href={cvFile} download>Download my CV</a>
            <a href={contact.whatsapp.href}>Message me on WhatsApp</a>
            <Link href="/cv" transitionTypes={["pupil"]}>Read the CV here</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
