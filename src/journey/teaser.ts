import { createFilm } from "./film";
import { createKarakoram } from "./karakoram";
import type { Moment, View } from "./place";

/** The Karakoram world on its own, for its case study. */
export async function createTeaser(canvas: HTMLCanvasElement) {
  await document.fonts.ready;
  const film = createFilm(canvas);
  const place = await createKarakoram(film.renderer, film.small);
  return {
    levels: film.levels,
    sharp: film.sharp,
    setLevel: film.setLevel,
    draw(view: View, moment: Pick<Moment, "time" | "mouse" | "calm">) {
      place.update(view, { ...moment, ...film.fit() });
      film.show(place.scene, place.camera, place.shine);
    },
  };
}
export type Teaser = Awaited<ReturnType<typeof createTeaser>>;
