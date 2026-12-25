import * as THREE from "three";
import { foot } from "./foot";
import { IRISES, irisColour } from "@/lib/iris";
import { foundry } from "./glyphs";
import type { Moment, Place, View } from "./place";
import { mix, smooth } from "./route";
import { journey, SENTENCE } from "./state";
import { prado, seeded } from "./world";

const colour = (hex: string) => new THREE.Color(hex);
const pause = () => new Promise((done) => setTimeout(done));

/** Where the sentence hangs, how big its type is, and how far apart its lines are. */
const HANG = new THREE.Vector3(0, 27, -40);
const TYPE = 12, LINE = 13.5;
const PLAY_FOV = 36;
/** Letters that are another letter when turned round or over. */
const ROUND = "bdpq", OVER = "nuhmw";
/** Seconds to settle a word by looking at it, longer for a longer word, and how long it then stays put on its own. */
const SETTLE = (word: string) => 0.12 + 0.07 * word.length, STAYS = 12;

export async function createDyslexia(renderer: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const scene = new THREE.Scene();
  const paper = colour("#f3deb4");
  scene.background = paper;
  scene.fog = new THREE.Fog(paper, 110, 460);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 1200);
  const { cut, width } = foundry();

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#ead2a4" }));
  floor.receiveShadow = true;
  scene.add(floor);
  const fill = new THREE.HemisphereLight("#fffaf0", "#e0cba6", 2.1);
  const sun = new THREE.DirectionalLight("#fff0d4", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 460 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.35;
  sun.shadow.radius = 5;
  scene.add(fill, sun, sun.target);

  const ink = new THREE.MeshStandardMaterial({ color: "#1c2130", roughness: 0.55 });
  const chalk = new THREE.MeshStandardMaterial({ color: "#f8efdd", roughness: 0.7 });
  const soft = new THREE.MeshStandardMaterial({ color: "#8fb79a", roughness: 0.6 });
  const accent = new THREE.MeshStandardMaterial({ color: "#1b664c", roughness: 0.5 });

  // Giant letters standing, leaning and lying about, with a clear lane down the middle.
  const random = seeded(17);
  const dummy = new THREE.Object3D();
  type Loose = { at: THREE.Vector3; turn: THREE.Euler; size: number; spin: number; drift: number };
  const heaps = new Map<string, { letter: string; tone: THREE.Material; lying: THREE.Matrix4[]; floating: Loose[] }>();
  const heap = (letter: string, tone: THREE.Material, id: number) => {
    const key = `${letter}${id}`;
    const found = heaps.get(key) ?? { letter, tone, lying: [], floating: [] };
    heaps.set(key, found);
    return found;
  };
  const stock = "bdpqbdpqaegnuhmsy";
  const any = (from: string) => from[Math.floor(random() * from.length)];
  const tones = [ink, ink, chalk, chalk, accent, soft];
  for (let i = 0; i < (small ? 130 : 230); i++) {
    const z = 200 - random() * 430, x = (random() < 0.5 ? -1 : 1) * (13 + random() ** 1.4 * 190);
    // Nothing tall between the reader and the sentence.
    const clear = Math.abs(x) < 82 && z > -150 && z < 125;
    // Nor anything at all where the words below it go.
    if (Math.abs(x) < 46 && z > -10 && z < 125) continue;
    const size = clear ? 3 + random() * 4 : 13 + random() * 24;
    // The title is dark, so what stands behind it as you arrive is pale.
    const pick = Math.floor(random() * tones.length), id = x < 0 && z > 110 ? 2 : pick, way = random();
    dummy.scale.setScalar(size);
    if (clear || way < 0.3) {
      dummy.position.set(x, size * 0.1, z);
      dummy.rotation.set(-Math.PI / 2, 0, random() * 6.28);
    } else {
      dummy.position.set(x, way < 0.6 ? -size * 0.08 * random() : -size * 0.02, z);
      dummy.rotation.set((random() - 0.5) * 0.3, (random() - 0.5) * 1.5 + (random() < 0.3 ? Math.PI : 0), way < 0.6 ? (random() - 0.5) * 0.7 : 0);
    }
    dummy.updateMatrix();
    heap(any(stock), tones[id], id).lying.push(dummy.matrix.clone());
  }
  for (let i = 0; i < (small ? 26 : 54); i++) {
    const side = random() < 0.5 ? -1 : 1, id = Math.floor(random() * tones.length);
    heap(any(stock), tones[id], id).floating.push({
      at: new THREE.Vector3(side * (52 + random() * 130), 26 + random() * 74, 170 - random() * 330),
      turn: new THREE.Euler(random() * 6, random() * 6, random() * 6), size: 6 + random() * 13, spin: (random() - 0.5) * 0.5, drift: random() * 6,
    });
  }
  const afloat: { mesh: THREE.InstancedMesh; first: number; list: Loose[] }[] = [];
  let n = 0;
  for (const { letter, tone, lying, floating } of heaps.values()) {
    const mesh = new THREE.InstancedMesh(cut(letter), tone, lying.length + floating.length);
    lying.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    if (floating.length) afloat.push({ mesh, first: lying.length, list: floating });
    if (++n % 4 === 0) await pause();
  }

  // The sentence, one solid letter at a time.
  type Letter = { mesh: THREE.Mesh; home: THREE.Vector3; swap: THREE.Vector3; seed: number; flip: "round" | "over" | "" };
  type Word = { letters: Letter[]; tone: THREE.MeshStandardMaterial; left: number; right: number; base: number; held: number; since: number };
  const words: Word[] = [];
  for (const text of SENTENCE) {
    const tone = ink.clone();
    // The haze never touches what you're trying to read.
    tone.fog = false;
    words.push({
      tone, left: 0, right: 0, base: 0, held: 0, since: 0,
      letters: [...text].map((letter) => {
        const mesh = new THREE.Mesh(cut(letter), tone);
        mesh.scale.setScalar(TYPE);
        mesh.castShadow = true;
        scene.add(mesh);
        return { mesh, home: new THREE.Vector3(), swap: new THREE.Vector3(), seed: random() * 6.28, flip: ROUND.includes(letter) ? "round" : OVER.includes(letter) ? "over" : "" };
      }),
    });
    await pause();
  }
  let set = "", wide = 1, tall = 1;
  /** Breaks the sentence into lines that suit the screen. */
  const typeset = (narrow: boolean) => {
    if (set === String(narrow)) return;
    set = String(narrow);
    const most = narrow ? 5.6 : 11.5, space = 0.27;
    const lines: { list: number[]; long: number }[] = [{ list: [], long: 0 }];
    const long = SENTENCE.map((text) => [...text].reduce((sum, letter) => sum + width(letter) * 0.99, 0));
    long.forEach((size, i) => {
      let line = lines[lines.length - 1];
      if (line.list.length && line.long + space + size > most) lines.push((line = { list: [], long: 0 }));
      line.long += (line.list.length ? space : 0) + size;
      line.list.push(i);
    });
    wide = Math.max(...lines.map((line) => line.long)) * TYPE;
    tall = lines.length * LINE;
    HANG.y = Math.max(27, tall / 2 + 10);
    lines.forEach((line, row) => {
      let x = -line.long / 2;
      const y = (lines.length / 2 - row - 0.74) * LINE;
      for (const i of line.list) {
        const word = words[i];
        word.left = x * TYPE;
        word.base = y;
        word.letters.forEach(({ home }, k) => {
          const size = width(SENTENCE[i][k]) * 0.99;
          home.set((x + size / 2) * TYPE, y, 0).add(HANG);
          x += size;
        });
        word.right = x * TYPE;
        x += space;
        // Loose letters trade places with a neighbour.
        word.letters.forEach((letter, k) => letter.swap.copy((word.letters[k ^ 1] ?? letter).home));
      }
    });
  };

  // The car from the road, dwarfed again.
  const room = new THREE.Scene();
  room.background = colour("#4a463e");
  const generator = new THREE.PMREMGenerator(renderer);
  const { car, roll, night } = prado(generator.fromScene(room).texture);
  generator.dispose();
  night(0);
  scene.add(car);

  const plain = colour("#1c2130"), held = colour("#000");
  const recolour = () => {
    const { onWhite, light } = IRISES[irisColour.get()];
    soft.color.set(light);
    accent.color.set(onWhite);
    held.set(onWhite);
  };
  recolour();
  typeset(small);
  await renderer.compileAsync(scene, camera);

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), ray = new THREE.Vector3();
  let last = 0, clock = 0, begun = 0, back = 0, reading = -1, seen = -1, seenFor = 0, told = "";

  return {
    scene, camera, recolour,
    update(view: View, { time, mouse, w, h, calm }: Moment) {
      const gap = Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (!calm) clock += gap;
      const { play } = view;
      const thin = w / h < 0.85;
      typeset(thin);

      afloat.forEach(({ mesh, first, list }) => {
        list.forEach(({ at, turn, size, spin, drift }, i) => {
          dummy.position.set(at.x, at.y + Math.sin(clock * 0.4 + drift) * 3, at.z);
          dummy.rotation.set(turn.x + clock * spin * 0.5, turn.y + clock * spin, turn.z);
          dummy.scale.setScalar(size);
          dummy.updateMatrix();
          mesh.setMatrixAt(first + i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      });

      // Drives in between the letters, then waits to one side of the sentence.
      const z = 172 - view.go;
    const aside = (go: number) => 30 * smooth(56, 112, go);
      car.position.set(aside(view.go), 0, z);
      car.rotation.y = -Math.atan(aside(view.go + 0.5) - aside(view.go - 0.5));
      roll(view.go);

      const narrow = 1 - smooth(0.7, 1.2, w / h), tan = Math.tan(THREE.MathUtils.degToRad(PLAY_FOV / 2));
      // On a small screen the sentence keeps clear of the words and the button under it.
      const { hidden, sign } = foot(w, h), tight = w <= 1240, below = hidden + (sign ? sign + 150 : 130);
      const far = Math.max(wide / 2 / tan / (w / h) / (thin ? 0.9 : 0.74), (tall / 2 / tan) / (tight ? (h - 84 - below) / h : 0.62));
      eye.set(...view.eye).lerp(new THREE.Vector3(HANG.x, HANG.y - 1, HANG.z + far), play);
      look.set(...view.look).lerp(new THREE.Vector3(HANG.x, HANG.y + (tight ? far * tan * ((84 - below) / h) : -tall * 0.09), HANG.z), play);
      eye.x += mouse.x * mix(2, 5, play);
      eye.y = Math.max(1.4, eye.y - mouse.y * mix(0.8, 2, play));
      camera.position.copy(eye);
      camera.fov = mix(view.fov + narrow * 16, PLAY_FOV, play);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.lookAt(look);
      camera.updateMatrixWorld();
      sun.target.position.set(look.x * 0.5, 0, (eye.z + look.z) / 2 - 20);
      sun.position.copy(sun.target.position).add(ray.set(-95, 190, 120));

      // Which word is being looked at.
      const game = journey.words;
      let on = -1;
      if (play > 0.9 && game.look && !game.still) {
        ray.set(game.look.x, game.look.y, 0.5).unproject(camera).sub(camera.position);
        const t = (HANG.z - camera.position.z) / ray.z;
        const x = camera.position.x + ray.x * t - HANG.x, y = camera.position.y + ray.y * t - HANG.y;
        on = words.findIndex((word) => x > word.left - 2 && x < word.right + 2 && y > word.base - 3.6 && y < word.base + LINE - 3.6);
      }
      if (game.reset) {
        game.reset = false;
        words.forEach((word) => { word.held = 0; word.since = 0; });
        begun = back = 0;
        reading = seen = -1;
      }
      const done = game.still || words.every((word) => word.held >= 1);
      if (on >= 0 && !done) {
        begun ||= time;
        seenFor = on === seen ? seenFor + gap : 0;
        // A glance in passing isn't a jump back; a stop is.
        if (seenFor > 0.15 && on !== reading) {
          if (on < reading) back++;
          reading = on;
        }
      }
      seen = on;
      words.forEach((word, i) => {
        if (game.still) word.held = calm ? 1 : Math.min(1, word.held + gap / 0.8);
        else if (!done) {
          if (i === on) {
            word.held = calm ? 1 : Math.min(1, word.held + gap / SETTLE(SENTENCE[i]));
            word.since = 0;
          } else {
            word.since += gap;
            // Half-held words let go at once; held ones last a while.
            if (word.held < 1 || word.since > STAYS) word.held = Math.max(0, word.held - gap * (word.since > STAYS ? 0.8 : 0.35));
          }
        }
        const calmed = smooth(0, 1, word.held), loose = 1 - calmed;
        word.tone.color.copy(plain).lerp(held, calmed);
        word.letters.forEach(({ mesh, home, swap, seed, flip }, k) => {
          const beat = (speed: number, shift: number) => smooth(-0.35, 0.35, Math.sin(clock * speed + shift));
          // Neighbours pass in front of and behind each other.
          const trade = beat(0.7, i * 1.9 + (k >> 1) * 2.3), bow = Math.sin(trade * Math.PI) * (k % 2 ? 1 : -1);
          mesh.position.lerpVectors(home, swap, trade * loose);
          mesh.position.x += Math.sin(clock * 0.6 + seed * 3) * 1.1 * loose;
          mesh.position.y += (Math.sin(clock * 0.8 + seed) * 2.4 + bow * 1.5) * loose;
          mesh.position.z += (Math.cos(clock * 0.5 + seed * 2) * 3 + bow * 4) * loose;
          const turned = beat(0.55, seed * 2) * Math.PI * loose;
          mesh.rotation.set(0, (flip === "round" ? turned : Math.sin(clock * 0.7 + seed) * 0.5 * loose), Math.sin(clock * 0.5 + seed * 4) * 0.28 * loose);
          if (flip === "over") {
            // Turned about its own middle, not the line it stands on.
            mesh.rotation.z += turned;
            const middle = 0.26 * TYPE, a = mesh.rotation.z;
            mesh.position.x += Math.sin(a) * middle;
            mesh.position.y += (1 - Math.cos(a)) * middle;
          }
        });
      });

      const count = words.filter((word) => word.held >= 1).length;
      const finished = !game.still && count === words.length;
      const news = `${count} ${finished}`;
      if (news !== told) {
        told = news;
        game.tell({ held: count, seconds: finished && begun ? time - begun : 0, back });
      }
    },
    overlay: () => [],
  };
}
