"use client";

import { useState } from "react";
import { skills, type Skill } from "@/data/resume";

const list = new Intl.ListFormat("en-GB");

export default function Skills() {
  const [picked, setPicked] = useState<Skill>(skills[0].items[0]);

  return (
    <div className="skills">
      <p className="answer" aria-live="polite">
        <b>{picked.name}</b> {`I've used it for ${list.format(picked.used ?? [])}.`}
      </p>
      <dl>
        {skills.map(({ group, items }) => (
          <div key={group}>
            <dt>{group}</dt>
            <dd>
              {items.map((skill) =>
                skill.used ? (
                  <button key={skill.name} type="button" aria-pressed={picked.name === skill.name} onClick={() => setPicked(skill)}>
                    {skill.name}
                  </button>
                ) : (
                  <span key={skill.name}>{skill.name}</span>
                ),
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
