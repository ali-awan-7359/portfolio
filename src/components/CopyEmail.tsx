"use client";

import { useState } from "react";

export default function CopyEmail({ email }: { email: string }) {
  const [label, setLabel] = useState("Copy address");
  return (
    <button
      type="button"
      className="button"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setLabel("Copied");
        } catch {
          setLabel("Couldn't copy, please select it");
        }
      }}
    >
      {label}
    </button>
  );
}
