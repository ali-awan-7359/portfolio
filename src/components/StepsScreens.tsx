import Image from "next/image";

const SCREENS = [
  ["today", "The step dial with 5,857 of 8,000 steps, and today’s distance, calories and active time"],
  ["journey-k2", "The K2 Base Camp journey in 3D, 89 km long and 15 days to walk"],
  ["journey-moon", "The journey around the Moon, 10,921 km long"],
  ["train", "Walks, runs, hikes and cycling, and the Couch to 5K plan"],
];

/** What Steps looks like on a phone. */
export default function StepsScreens() {
  return (
    <figure className="screens wrap" data-gaze="The app">
      <div>
        {SCREENS.map(([name, alt]) => (
          <Image key={name} src={`/images/steps/${name}.webp`} alt={alt} width={480} height={1039} sizes="(max-width: 860px) 62vw, 270px" />
        ))}
      </div>
      <figcaption>Drawn by the app itself, with made-up data.</figcaption>
    </figure>
  );
}
