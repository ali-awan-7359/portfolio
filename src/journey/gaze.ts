import * as THREE from "three";
import { foot } from "./foot";
import { IRISES, irisColour } from "@/lib/iris";
import { onScreen, type Moment, type Place, type View } from "./place";
import { clamp, mix, smooth } from "./route";
import { journey } from "./state";
import { paint, seeded } from "./world";

const WORDS =
  "Your eyes don’t glide along a line. They jump, stop for about a quarter of a second, and jump again. You only take in words during the stops. " +
  "A webcam can see those stops, but only roughly. Look at a word and it warms up. Look away and it cools. " +
  "Skilled readers never look straight at about a third of the words on a page. Hard sentences send people back. " +
  "Thirteen dots teach it your eyes. Four more measure how wrong it is. The video never leaves your browser. " +
  "Someone opened this page. Did they read it? ";

/** The wall of text curves round you: its radius, where its middle stands, and how far it reaches either way. */
const ROUND = 240, MIDDLE = ROUND - 74, HIGH = 178;
/** How many layout pixels of the page make one unit, and how far in front of the wall it hangs. */
const DOTS = 7, FRONT = 6;
const PLAY_FOV = 34;
const TRAIL = 18;
const colour = (hex: string) => new THREE.Color(hex);

/** Every letter once, 16 to a row, on a shared baseline. */
const SHEET = { across: 16, down: 8, cell: 128, size: 84, base: 92 };
const LETTERS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "’“”";
function sheet() {
  const font = getComputedStyle(document.body).fontFamily;
  const map = paint(SHEET.across * SHEET.cell, SHEET.down * SHEET.cell, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `500 ${SHEET.size}px ${font}`;
    [...LETTERS].forEach((letter, i) => c.fillText(letter, ((i % SHEET.across) + 0.5) * SHEET.cell, Math.floor(i / SHEET.across) * SHEET.cell + SHEET.base));
  });
  map.anisotropy = 8;
  const c = document.createElement("canvas").getContext("2d");
  if (c) c.font = `500 100px ${font}`;
  const metrics = c?.measureText("x");
  const up = metrics?.fontBoundingBoxAscent ?? 97, down = metrics?.fontBoundingBoxDescent ?? 26;
  return { map, width: (letter: string) => (c?.measureText(letter).width ?? 55) / 100, ascent: up / (up + down) };
}

const HEAD = /* glsl */ `
  attribute vec3 spot, along, up; attribute vec3 look; // look: which letter, its size, its line's brightness
  varying vec2 vUv; varying float vWarm, vTone, vFade;
  uniform float time;
  vec2 pick(vec2 corner){ float i=look.x; return vec2((mod(i,${SHEET.across}.)+corner.x)/${SHEET.across}., 1.-(floor(i/${SHEET.across}.)+1.-corner.y)/${SHEET.down}.); }`;
const FRAGMENT = /* glsl */ `
  uniform sampler2D letters; uniform vec3 cool, warm; uniform float power;
  varying vec2 vUv; varying float vWarm, vTone, vFade;
  void main(){
    float ink=texture2D(letters,vUv).r;
    // Far away a letter is a pixel or two: keep its ink rather than its shape.
    float tiny=smoothstep(3.,9.,fwidth(vUv.x)*2048.);
    ink=mix(smoothstep(.3,.62,ink),min(1.,ink*2.2),tiny);
    vec3 c=mix(cool*vTone, warm*(.55+vWarm*.5), smoothstep(.02,.6,vWarm));
    c=mix(c,vec3(1.3),smoothstep(.5,1.,vWarm)*.75);
    gl_FragColor=vec4(c*power, ink*vFade);
    if(gl_FragColor.a<.02) discard;
  }`;

/** One quad for each letter, all drawn at once. */
function letters(list: { index: number; spot: THREE.Vector3; along: THREE.Vector3; up: THREE.Vector3; size: number; tone: number }[], material: THREE.ShaderMaterial) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const fill = (name: string, get: (l: (typeof list)[number]) => number[]) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(get)), 3));
  fill("spot", (l) => l.spot.toArray());
  fill("along", (l) => l.along.toArray());
  fill("up", (l) => l.up.toArray());
  fill("look", (l) => [l.index, l.size, l.tone]);
  geometry.instanceCount = list.length;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export async function createGaze(renderer: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const scene = new THREE.Scene();
  scene.background = colour("#030506");
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3000);
  const type = sheet();
  const indexOf = (letter: string) => LETTERS.indexOf(letter);
  const cell = SHEET.cell / SHEET.size, base = 1 - SHEET.base / SHEET.cell;

  const shared = { letters: { value: type.map }, cool: { value: colour("#fff") }, warm: { value: colour("#fff") }, power: { value: 1 }, time: { value: 0 } };
  const looks = Array.from({ length: TRAIL }, () => new THREE.Vector4(0, 0, 9999, 0));
  const wall = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...shared, power: { value: 1 }, looks: { value: looks }, reach: { value: 20 } },
    vertexShader: `${HEAD} uniform vec4 looks[${TRAIL}]; uniform float reach;
      void main(){
        float w=0.; for(int i=0;i<${TRAIL};i++){ vec3 d=spot-looks[i].xyz; w+=looks[i].w*exp(-dot(d,d)/(2.*reach*reach)); }
        w=min(1.,w); vec3 out3=normalize(cross(along,up));
        // Whatever is looked at comes off the wall, and the lines breathe a little.
        vec3 p=spot+out3*look.y*(w*1.5+.22*sin(time*.7+spot.x*.03+spot.y*.05));
        p+=(along*(position.x-.5)+up*(position.y-${base.toFixed(4)}))*look.y*${cell.toFixed(4)}*(1.+w*.16);
        vUv=pick(position.xy); vWarm=w; vTone=look.z;
        vec4 m=viewMatrix*vec4(p,1.); vFade=smoothstep(3.,22.,-m.z);
        gl_Position=projectionMatrix*m;
      }`,
    fragmentShader: FRAGMENT,
  });

  // Lines of ordinary writing, side by side and one above the other.
  const random = seeded(9);
  const reach = small ? 1.25 : 1.75, size = 6.6, gap = 9.8;
  const rows = Math.floor((HIGH * 2) / gap);
  const wallText: Parameters<typeof letters>[0] = [];
  let i = 0;
  for (let row = 0; row < rows; row++) {
    const y = HIGH - (row + 0.5) * gap;
    let a = -reach + random() * 0.05, tone = 0.4;
    while (a < reach) {
      const letter = WORDS[i++ % WORDS.length];
      const step = (type.width(letter) * size) / ROUND;
      if (letter === ".") tone = 0.2 + 0.5 * random();
      if (letter !== " ") {
        const mid = a + step / 2;
        const fade = (1 - smooth(0.5, 1, Math.abs(y) / HIGH)) * (1 - smooth(0.6, 1, Math.abs(mid) / reach));
        wallText.push({ index: indexOf(letter), spot: new THREE.Vector3(Math.sin(mid) * ROUND, y, MIDDLE - Math.cos(mid) * ROUND), along: new THREE.Vector3(Math.cos(mid), 0, Math.sin(mid)), up: new THREE.Vector3(0, 1, 0), size, tone: tone * fade });
      }
      a += step;
    }
    if (row % 8 === 7) await new Promise((done) => setTimeout(done));
  }
  scene.add(letters(wallText, wall));

  // Letters that have come loose, turning in the dark around the page.
  const loose = Array.from({ length: small ? 60 : 150 }, () => {
    const side = random() < 0.5 ? -1 : 1, tilt = new THREE.Euler(random() * 1.6 - 0.8, random() * 1.6 - 0.8, random() * 6.28);
    return { index: 33 + Math.floor(random() * 58), spot: new THREE.Vector3(side * (60 + random() * 110), (random() - 0.5) * 190, 10 + random() * 130), along: new THREE.Vector3(1, 0, 0).applyEuler(tilt), up: new THREE.Vector3(0, 1, 0).applyEuler(tilt), size: 1.4 + random() * 3, tone: 0.3 + random() * 0.4 };
  });
  scene.add(letters(loose, wall));

  // The page. Its letters stand exactly where the browser set them.
  const heatMap = new THREE.DataTexture(new Float32Array(1), 1, 1, THREE.RedFormat, THREE.FloatType);
  const page = { size: { value: new THREE.Vector2(1, 1) }, heat: { value: heatMap }, shown: { value: 1 } };
  const paper = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...shared, ...page },
    vertexShader: `${HEAD} uniform sampler2D heat; uniform vec2 size;
      void main(){
        // Several samples across, so the hills have soft sides.
        vec2 q=vec2(spot.x/size.x+.5,.5-spot.y/size.y); float w=texture2D(heat,q).r;
        vec3 p=spot+vec3(0.,0.,w*w*7.); p+=(along*(position.x-.5)+up*(position.y-${base.toFixed(4)}))*look.y*${cell.toFixed(4)}*(1.+w*.06);
        vUv=pick(position.xy); vWarm=min(1.,w*1.25); vTone=look.z; vFade=1.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: FRAGMENT,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...page, tint: { value: colour("#fff") } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D heat; uniform vec3 tint;
      void main(){ float w=texture2D(heat,vec2(v.x,1.-v.y)).r; vec2 e=min(v,1.-v); float edge=1.-smoothstep(.0,.004,min(e.x,e.y));
        gl_FragColor=vec4(mix(vec3(.012,.02,.02),tint*.42,w*w)+tint*edge*.35, .97); }`,
  }));
  glow.position.z = FRONT - 1;
  glow.renderOrder = 1;
  scene.add(glow);
  let print: THREE.Mesh | null = null, printed = "";
  const flat = () => document.querySelector<HTMLElement>(".gaze-world .read");

  /** Copies the page's letters out of the browser's own layout. */
  const typeset = () => {
    const card = flat(), sheetOfPaper = card?.querySelector<HTMLElement>(".read-page");
    if (!card || !sheetOfPaper) return;
    const key = `${card.offsetWidth} ${card.offsetHeight} ${sheetOfPaper.offsetHeight}`;
    if (key === printed || !card.offsetWidth) return;
    printed = key;
    const laid = card.style.transform;
    card.style.transform = "none";
    const box = card.getBoundingClientRect();
    const list: Parameters<typeof letters>[0] = [];
    for (const part of card.querySelectorAll<HTMLElement>("[data-part]")) {
      const size = parseFloat(getComputedStyle(part).fontSize) / DOTS;
      const node = part.firstChild;
      if (!node?.textContent) continue;
      const range = document.createRange();
      [...node.textContent].forEach((letter, i) => {
        if (letter === " " || indexOf(letter) < 0) return;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        list.push({ index: indexOf(letter), spot: new THREE.Vector3((r.left - box.left + r.width / 2 - sheetOfPaper.offsetWidth / 2) / DOTS, (sheetOfPaper.offsetHeight / 2 - (r.top - box.top + r.height * type.ascent)) / DOTS, FRONT), along: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), size, tone: 1.1 });
      });
    }
    card.style.transform = laid;
    if (print) {
      scene.remove(print);
      print.geometry.dispose();
    }
    print = letters(list, paper);
    print.renderOrder = 2;
    scene.add(print);
    page.size.value.set(sheetOfPaper.offsetWidth / DOTS, sheetOfPaper.offsetHeight / DOTS);
    glow.scale.set(page.size.value.x, page.size.value.y, 1);
  };

  const recolour = () => {
    const { light, onBlack } = IRISES[irisColour.get()];
    shared.cool.value.set(light);
    shared.warm.value.set(onBlack);
    glow.material.uniforms.tint.value.set(onBlack);
  };
  recolour();
  await renderer.compileAsync(scene, camera);

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), ray = new THREE.Vector3(), found = new THREE.Vector3(), still = new THREE.Vector2(9, 9);
  let last = 0, slot = 0, dropped = 0, movedAt = -9;

  /** Where a line of sight meets the wall. We always stand inside its curve. */
  const meet = (x: number, y: number) => {
    ray.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    const px = camera.position.x, pz = camera.position.z - MIDDLE;
    const a = ray.x ** 2 + ray.z ** 2, b = px * ray.x + pz * ray.z, c = px * px + pz * pz - ROUND * ROUND;
    const inside = b * b - a * c;
    if (inside < 0 || a < 1e-6) return 0;
    const d = (-b + Math.sqrt(inside)) / a;
    found.copy(camera.position).addScaledVector(ray, d);
    return d;
  };

  return {
    scene, camera, recolour,
    update(view: View, { time, mouse, w, h, calm }: Moment) {
      typeset();
      const { heat } = journey;
      if (heat && heat.w) {
        if (heatMap.image.width !== heat.w || heatMap.image.height !== heat.h) heatMap.dispose();
        heatMap.image = { data: heat.warm, width: heat.w, height: heat.h };
        heatMap.magFilter = heatMap.minFilter = THREE.LinearFilter;
        heatMap.needsUpdate = true;
      }
      const narrow = 1 - smooth(0.7, 1.2, w / h);
      const { play } = view;
      // The card has its slider under the page, so the middle to aim at is lower than the page's own.
      const card = flat();
      const wide = page.size.value.x, tall = (card?.offsetHeight ?? 600) / DOTS, drop = (tall - page.size.value.y) / 2;
      const room = mix(0.8, 0.94, narrow), tan = Math.tan(THREE.MathUtils.degToRad(PLAY_FOV / 2));
      const { hidden, sign } = foot(w, h), above = sign ? 84 : 103, below = hidden + (sign ? sign + 8 : 47);
      const far = Math.max(tall / 2 / tan / ((h - above - below) / h), wide / 2 / tan / (w / h) / room);
      eye.set(...view.eye);
      look.set(...view.look);
      eye.lerp(new THREE.Vector3(0, -drop, FRONT + far), play);
      look.lerp(new THREE.Vector3(0, -drop + far * tan * ((above - below) / h), FRONT), play);
      eye.x += mouse.x * mix(5, 1.6, play);
      eye.y -= mouse.y * mix(4, 1, play);
      camera.position.copy(eye);
      camera.fov = mix(view.fov + narrow * 18, PLAY_FOV, play);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.lookAt(look);
      camera.updateMatrixWorld();
      shared.time.value = calm ? 0 : time;
      shared.power.value = mix(1, 0.8, play);
      wall.uniforms.power.value = mix(1.25, 0.2, play);

      // The cursor looks. Left alone, a pair of eyes reads by itself, in stops and jumps.
      if (Math.hypot(mouse.x - still.x, mouse.y - still.y) > 0.004) {
        still.set(mouse.x, mouse.y);
        movedAt = time;
      }
      const alone = time - movedAt > 2.5;
      const gap = Math.min(0.1, time - last);
      last = time;
      for (const spot of looks) spot.w *= Math.exp(-gap / 1.1);
      if (time - dropped > 0.09 || calm) {
        dropped = time;
        const stop = Math.floor(time * 3.2);
        const x = alone ? -0.5 + (stop % 7) * 0.17 : mouse.x, y = alone ? 0.25 - (Math.floor(stop / 7) % 5) * 0.12 : -mouse.y;
        const d = meet(x, y);
        if (d) {
          slot = (slot + 1) % TRAIL;
          looks[slot].set(found.x, found.y, found.z, calm ? 0.6 : 0.34);
          wall.uniforms.reach.value = mix(wall.uniforms.reach.value, clamp(d * 0.075, 5, 46), 0.3);
        }
      }
    },
    overlay(width, height, w, h) {
      void height;
      return onScreen(camera, new THREE.Matrix4().set(1 / DOTS, 0, 0, -width / 2 / DOTS, 0, -1 / DOTS, 0, page.size.value.y / 2, 0, 0, 1, FRONT, 0, 0, 0, 1), w, h);
    },
  };
}
