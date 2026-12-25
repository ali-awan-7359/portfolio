"use client";

import { useState } from "react";

const LEADS = [
  { name: "Harrow & Finch Events", town: "Marlow", confidence: "high" },
  { name: "Bellweather Hotels", town: "Reading", confidence: "high" },
  { name: "Oakmere Legal", town: "Slough", confidence: "medium" },
  { name: "Tamsin Vale Studio", town: "Newbury", confidence: "low" },
] as const;

export default function SalesDemo() {
  const [excluded, setExcluded] = useState<readonly string[]>(["Bellweather Hotels"]);
  const [sent, setSent] = useState(false);

  const outcome = (lead: (typeof LEADS)[number]) => {
    if (excluded.includes(lead.name)) return "Blocked, on the list";
    if (lead.confidence === "low") return "Held, weak email match";
    return "Sent";
  };
  const count = LEADS.filter((lead) => outcome(lead) === "Sent").length;

  return (
    <div className="sales">
      <table>
        <thead>
          <tr><th>Company</th><th>Email match</th><th>Never contact</th></tr>
        </thead>
        <tbody>
          {LEADS.map((lead) => (
            <tr key={lead.name}>
              <td>
                <b>{lead.name}</b>
                <small className={sent ? (outcome(lead) === "Sent" ? "ok" : "stop") : undefined}>
                  {sent ? outcome(lead) : lead.town}
                </small>
              </td>
              <td>{lead.confidence}</td>
              <td>
                <label>
                  <input
                    type="checkbox"
                    aria-label={`Never contact ${lead.name}`}
                    checked={excluded.includes(lead.name)}
                    onChange={(e) => {
                      setSent(false);
                      setExcluded(e.target.checked ? [...excluded, lead.name] : excluded.filter((n) => n !== lead.name));
                    }}
                  />
                </label>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row">
        <button type="button" className="button" onClick={() => setSent(!sent)}>
          {sent ? "Start again" : "Send the batch"}
        </button>
        <p aria-live="polite">
          {sent ? `${count} of ${LEADS.length} went out.` : "Made-up companies. No email is sent."}
        </p>
      </div>
    </div>
  );
}
