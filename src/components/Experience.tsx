import { experience } from "@/data/resume";

const FROM = 2017;
const TO = 2027;
const percent = (year: number) => ((year - FROM) / (TO - FROM)) * 100;

export default function Experience() {
  return (
    <div className="jobs">
      <div className="years" aria-hidden="true">
        <div>
          {[2017, 2019, 2021, 2023, 2025].map((year) => (
            <span key={year} style={{ left: `${percent(year)}%` }}>{year}</span>
          ))}
        </div>
      </div>
      {experience.map((job, i) => (
        <details key={job.place} open={i === 0}>
          <summary>
            <span className="place">{job.place}</span>
            <span className="role">{job.role}</span>
            <span className="track" aria-hidden="true">
              <i
                style={{
                  left: `${percent(job.start)}%`,
                  width: `${percent(job.end ?? TO) - percent(job.start)}%`,
                }}
              />
            </span>
            <span className="dates">{job.dates}</span>
          </summary>
          <ul>
            {job.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
