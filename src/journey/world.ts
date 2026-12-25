import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { clamp, land, LENGTH, mix, noise, riverD, roadX, roadY, smooth, STOPS, zones } from "./route";
import type { Moment, Place, View } from "./place";

const colour = (hex: string) => new THREE.Color(hex);
const at = (s: number, d = 0, up = 0) => new THREE.Vector3(roadX(s) + d, (d ? land(d, s) : roadY(s)) + up, -s);

/** Same seed, same landscape, on every visit. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Time of day along the road: [position, sky top, horizon, fog, sunlight, sky light, sun strength, sun height, sun side]
type Light = [number, string, string, string, string, string, number, number, number];
const LIGHT: Light[] = [
  [0, "#141a45", "#f08a6a", "#a06a80", "#ffc096", "#7a78b4", 2.8, 0.13, -0.35],
  [330, "#2b4f8f", "#ffc79a", "#c79a90", "#ffd2a0", "#7f93c4", 3.4, 0.24, -0.6],
  [760, "#2f74bd", "#bfe0ee", "#a9c9d8", "#fff1d8", "#8fb4d6", 3.7, 0.62, -0.8],
  [1330, "#3a7cc0", "#ffe2b8", "#d9cdb4", "#ffe2ae", "#93aed0", 3.6, 0.42, 0.75],
  [1760, "#33427f", "#ff9a4e", "#c7775a", "#ffb878", "#9088c0", 3.9, 0.24, 0.62],
  [2010, "#2a2f6c", "#ff8a5c", "#a5647a", "#ffa27a", "#7f79ba", 3.2, 0.14, 0.6],
  [2150, "#141742", "#b04c70", "#4d3866", "#ff8a78", "#5a58a0", 1.5, 0.04, 0.5],
  [2300, "#060a1d", "#22305c", "#18223f", "#a9c2ff", "#33457c", 1.1, 0.5, 0.55],
  [2700, "#03060f", "#16264a", "#101a33", "#b4ccff", "#2c3f74", 1.15, 0.62, 0.45],
];

function lightAt(s: number) {
  const next = clamp(LIGHT.findIndex((l) => l[0] >= s), 1, LIGHT.length - 1);
  const a = LIGHT[next - 1], b = LIGHT[next];
  const t = smooth(a[0], b[0], s);
  const c = (i: 1 | 2 | 3 | 4 | 5) => colour(a[i]).lerp(colour(b[i]), t);
  return { top: c(1), horizon: c(2), fog: c(3), sun: c(4), sky: c(5), strength: mix(a[6], b[6], t), height: mix(a[7], b[7], t), side: mix(a[8], b[8], t) };
}

const GROUND = ["#c9a678", "#5f7d38", "#8b9a4c", "#a98c66", "#7d8aa8"].map(colour);
const ROCK = ["#8d7660", "#6c6660", "#7a6c60", "#a88560", "#4c5570"].map(colour);
const SNOWLINE = [172, 150, 165, 190, 60];

function blend(list: THREE.Color[], shares: number[]) {
  const out = new THREE.Color(0, 0, 0);
  list.forEach((c, i) => { out.r += c.r * shares[i]; out.g += c.g * shares[i]; out.b += c.b * shares[i]; });
  return out;
}

/** Radius of the moon. */
const MOON = 66;

const ACROSS = 150;
const REACH = 520;
const offset = (i: number) => {
  const u = (i / ACROSS) * 2 - 1;
  return Math.sign(u) * (Math.abs(u) * 40 + Math.abs(u) ** 2.6 * (REACH - 40));
};

function terrain(from: number, to: number, material: THREE.Material) {
  const rows = Math.round((to - from) / 3.2);
  const count = (rows + 1) * (ACROSS + 1);
  const position = new Float32Array(count * 3);
  const ground = new Float32Array(count * 3);
  const rock = new Float32Array(count * 3);
  const snow = new Float32Array(count);
  let v = 0;
  for (let r = 0; r <= rows; r++) {
    const s = from + ((to - from) * r) / rows;
    const z = zones(s);
    const g = blend(GROUND, z), k = blend(ROCK, z);
    const line = z.reduce((sum, share, i) => sum + share * SNOWLINE[i], 0);
    for (let c = 0; c <= ACROSS; c++, v++) {
      const d = offset(c);
      position.set([roadX(s) + d, land(d, s), -s], v * 3);
      ground.set([g.r, g.g, g.b], v * 3);
      rock.set([k.r, k.g, k.b], v * 3);
      snow[v] = line;
    }
  }
  const index = new Uint32Array(rows * ACROSS * 6);
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < ACROSS; c++) {
    const a = r * (ACROSS + 1) + c, b = a + ACROSS + 1;
    index.set([a, a + 1, b, a + 1, b + 1, b], n);
    n += 6;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aGround", new THREE.BufferAttribute(ground, 3));
  geometry.setAttribute("aRock", new THREE.BufferAttribute(rock, 3));
  geometry.setAttribute("aSnow", new THREE.BufferAttribute(snow, 1));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Random numbers in a texture. Each texel also holds the value one layer up, so 3D noise takes a single read. */
const grain = { value: null as THREE.DataTexture | null };
function makeGrain() {
  const random = seeded(77);
  const n = Float32Array.from({ length: 256 * 256 }, random);
  const data = new Uint16Array(256 * 256 * 2);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    data[(y * 256 + x) * 2] = THREE.DataUtils.toHalfFloat(n[y * 256 + x]);
    data[(y * 256 + x) * 2 + 1] = THREE.DataUtils.toHalfFloat(n[((y + 239) % 256) * 256 + ((x + 37) % 256)]);
  }
  const texture = new THREE.DataTexture(data, 256, 256, THREE.RGFormat, THREE.HalfFloatType);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  grain.value = texture;
}

const NOISE = /* glsl */ `
uniform sampler2D grain;
float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  vec2 v=textureLod(grain,(i.xy+vec2(37.,239.)*mod(i.z,256.)+f.xy+.5)/256.,0.).rg; return mix(v.x,v.y,f.z); }`;

function terrainMaterial() {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = grain;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aGround, aRock; attribute float aSnow; varying vec3 vG, vR, vW, vN; varying float vS;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=aGround; vR=aRock; vS=aSnow; vW=position; vN=normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vG, vR, vW, vN; varying float vS;\n${NOISE}`)
      .replace("#include <map_fragment>", /* glsl */ `
        vec3 nn = normalize(vN);
        float big = n3(vW*.035), mid = n3(vW*.16), fine = n3(vW*.9);
        float steep = smoothstep(.80,.56, nn.y + (mid-.5)*.22);
        float near = 1. - smoothstep(18., 110., length(vViewPosition));
        float grit = near > 0. ? n3(vW*3.7)*.55 + n3(vW*11.)*.45 : .5;
        float strata = .5+.5*sin(vW.y*.42 + big*9. + mid*2.);
        vec3 rock = vR*(.55 + .5*mid + .28*strata + .2*fine);
        vec3 soil = vG*(.66 + .38*big + .26*fine)*(1. + (grit-.5)*.85*near);
        rock *= 1. + (grit-.5)*.6*near;
        vec3 col = mix(soil, rock, steep);
        float cover = smoothstep(-14., 16., vW.y - vS + (big-.5)*70. + (mid-.5)*26.) * smoothstep(.42,.66, nn.y + (fine-.5)*.16);
        col = mix(col, vec3(.90,.94,1.)*(.92+.1*fine), cover);
        diffuseColor.rgb = col;`)
      .replace("#include <normal_fragment_begin>", /* glsl */ `#include <normal_fragment_begin>
        { float e=.55; vec3 q=vW*.55; float a=n3(q); vec3 g=vec3(n3(q+vec3(e,0,0))-a, n3(q+vec3(0,e,0))-a, n3(q+vec3(0,0,e))-a);
          vec3 q2=vW*vec3(.17,.055,.17); float b=n3(q2); g+=1.5*vec3(n3(q2+vec3(e,0,0))-b, n3(q2+vec3(0,e,0))-b, n3(q2+vec3(0,0,e))-b);
          float amount=mix(.35,1.25, smoothstep(.92,.6,normalize(vN).y));
          normal=normalize(normal-(viewMatrix*vec4(g*amount*(1.-.45*smoothstep(150.,600.,length(vViewPosition))),0.)).xyz); }`);
  };
  return material;
}

function ribbon(width: number, d: (s: number) => number, y: (s: number) => number, material: THREE.Material, step = 4, from = -40, to = LENGTH + 260) {
  const rows = Math.round((to - from) / step);
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    const s = from + r * step;
    const slope = (roadX(s + 1) + d(s + 1) - roadX(s - 1) - d(s - 1)) / 2;
    const k = 1 / Math.hypot(1, slope);
    const x = roadX(s) + d(s);
    for (const side of [-1, 1]) {
      position.push(x + (side * width * k) / 2, y(s), -s + (side * width * k * slope) / 2);
      uv.push((side + 1) / 2, s / 14);
    }
    if (r < rows) { const a = r * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (c) draw(c);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function prado(reflections: THREE.Texture) {
  const car = new THREE.Group();
  const shine = { envMap: reflections };
  const body = new THREE.MeshPhysicalMaterial({ ...shine, color: "#14161b", roughness: 0.34, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
  const glass = new THREE.MeshStandardMaterial({ ...shine, color: "#2b3640", roughness: 0.05, metalness: 0.95, envMapIntensity: 1.25 });
  const trim = new THREE.MeshStandardMaterial({ ...shine, color: "#26282c", roughness: 0.7, metalness: 0.1 });
  const chrome = new THREE.MeshStandardMaterial({ ...shine, color: "#d5d9de", roughness: 0.16, metalness: 1 });
  const rubber = new THREE.MeshStandardMaterial({ ...shine, color: "#141414", roughness: 0.92 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    car.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, l: number, material: THREE.Material, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, l), material, x, y, z);
  // Drawn from the side, nose at +x, which becomes -z once turned.
  const side = (shape: THREE.Shape, width: number, material: THREE.Material, bevel: number, x = 0) => {
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 18 });
    geometry.translate(0, 0, -(width - bevel * 2) / 2);
    geometry.rotateY(Math.PI / 2);
    return add(geometry, material, x);
  };
  const outline = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

  const shell = new THREE.Shape();
  shell.moveTo(-2.32, 0.62);
  shell.lineTo(-1.98, 0.5).absarc(-1.4, 0.46, 0.56, Math.PI, 0, true).lineTo(0.88, 0.46).absarc(1.45, 0.46, 0.56, Math.PI, 0, true).lineTo(2.26, 0.56);
  shell.quadraticCurveTo(2.42, 0.8, 2.34, 1.12).quadraticCurveTo(2.2, 1.27, 1.2, 1.34).lineTo(-2.28, 1.36).quadraticCurveTo(-2.38, 1, -2.32, 0.62);
  side(shell, 1.96, body, 0.1);
  side(outline([[-2.22, 1.36], [1.1, 1.36], [0.42, 1.92], [-2.08, 1.96]]), 1.7, glass, 0.08);
  const roof = new THREE.Shape();
  roof.moveTo(-2.16, 1.95);
  roof.quadraticCurveTo(-0.9, 2.12, 0.42, 1.93).lineTo(0.36, 1.88).lineTo(-2.12, 1.88);
  side(roof, 1.74, body, 0.07);
  // Pillars, sills and arches.
  for (const x of [-0.86, 0.86]) {
    for (const [z, lean] of [[2.02, 0.12], [1.02, 0], [-0.02, 0]] as const) box(0.05, 0.62, 0.12, body, x, 1.64, z).rotation.x = lean;
    box(0.05, 0.86, 0.1, body, x, 1.62, -0.78).rotation.x = 0.88;
    box(0.1, 0.09, 2.2, trim, x * 1.13, 0.48, -0.02);
    box(0.05, 0.05, 2.5, chrome, x * 0.98, 2.13, 0.85);
    box(0.02, 0.045, 3.2, chrome, x * 1.145, 1.33, 0.5);
    box(0.24, 0.17, 0.12, body, x * 1.28, 1.42, -0.86);
    for (const z of [1.4, -1.45]) {
      const arch = add(new THREE.TorusGeometry(0.57, 0.055, 8, 24, Math.PI), trim, x * 1.12, 0.47, z);
      arch.rotation.y = Math.PI / 2;
    }
    for (const z of [0.25, 1.15]) box(0.03, 0.04, 0.2, chrome, x * 1.15, 1.14, z);
  }
  const wheels: THREE.Group[] = [];
  const makeWheel = () => {
    const wheel = new THREE.Group();
    const part = (geometry: THREE.BufferGeometry, material: THREE.Material) => { const m = new THREE.Mesh(geometry.rotateZ(Math.PI / 2), material); m.castShadow = true; wheel.add(m); };
    part(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 28), rubber);
    part(new THREE.CylinderGeometry(0.29, 0.29, 0.3, 24), trim);
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.27, 0.07), chrome);
      const angle = (i / 6) * Math.PI * 2;
      spoke.position.set(0, Math.cos(angle) * 0.15, Math.sin(angle) * 0.15);
      spoke.rotation.x = angle;
      wheel.add(spoke);
    }
    return wheel;
  };
  for (const z of [-1.45, 1.4]) for (const x of [-0.86, 0.86]) {
    const wheel = makeWheel();
    wheel.position.set(x, 0.45, z);
    car.add(wheel);
    wheels.push(wheel);
  }
  // The back: spare wheel under a cover, window, bumper, wiper.
  const back = 2.4;
  box(1.46, 0.46, 0.04, glass, 0, 1.64, 2.2).rotation.x = -0.24;
  box(1.9, 0.2, 0.26, trim, 0, 0.6, back);
  box(1.5, 0.05, 0.04, chrome, 0, 1.33, back + 0.02);
  const spare = add(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 32).rotateX(Math.PI / 2), body, -0.18, 1.12, back + 0.1);
  spare.scale.setScalar(0.98);
  add(new THREE.TorusGeometry(0.37, 0.025, 8, 32), chrome, -0.18, 1.12, back + 0.2);
  // The front.
  box(1.0, 0.3, 0.06, chrome, 0, 0.98, -2.42);
  for (let i = -3; i <= 3; i++) box(0.05, 0.26, 0.08, trim, i * 0.13, 0.98, -2.43);
  box(1.9, 0.22, 0.24, trim, 0, 0.6, -2.38);

  const lamp = (x: number, y: number, z: number, w: number, h: number, hex: string, power: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), new THREE.MeshBasicMaterial({ color: colour(hex).multiplyScalar(power), fog: false }));
    mesh.position.set(x, y, z);
    car.add(mesh);
    return mesh;
  };
  const tails = [-0.84, 0.84].flatMap((x) => [lamp(x, 1.12, back, 0.17, 0.4, "#ff2418", 1), lamp(x * 0.86, 0.62, back + 0.12, 0.2, 0.05, "#ff2418", 1)]);
  lamp(-0.7, 1.0, -2.42, 0.4, 0.2, "#fff2cf", 1.6);
  lamp(0.7, 1.0, -2.42, 0.4, 0.2, "#fff2cf", 1.6);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.17), new THREE.MeshBasicMaterial({ color: "#c9c9c9",
    map: paint(256, 78, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 78); c.fillStyle = "#0a0a0a"; c.font = "700 50px sans-serif"; c.textAlign = "center"; c.fillText("ALI 7359", 128, 57); }),
  }));
  plate.position.set(0.5, 0.86, back + 0.1);
  car.add(plate);

  const beams = new THREE.Group();
  const spot = new THREE.SpotLight("#ffe9b8", 0, 130, 0.46, 0.7, 1.05);
  spot.position.set(0, 1.4, -2.2);
  spot.target.position.set(0, -1.2, -30);
  car.add(spot, spot.target);
  const cone = new THREE.MeshBasicMaterial({ color: "#ffe3a3", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    alphaMap: paint(4, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#fff"); g.addColorStop(0.4, "#444"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 4, 128); }) });
  for (const x of [-0.68, 0.68]) {
    const geometry = new THREE.ConeGeometry(3.4, 24, 24, 1, true);
    geometry.translate(0, -12, 0);
    geometry.rotateX(Math.PI / 2 - 0.045);
    const beam = new THREE.Mesh(geometry, cone);
    beam.position.set(x, 1, -2.5);
    beams.add(beam);
  }
  car.add(beams);
  car.scale.setScalar(1.55);
  return {
    car,
    roll(s: number) { wheels.forEach((w) => (w.rotation.x = -s / 0.7)); },
    night(amount: number) {
      spot.intensity = amount * 700;
      cone.opacity = amount * 0.2;
      beams.visible = amount > 0.01;
      body.envMapIntensity = mix(1.1, 0.55, amount);
      glass.envMapIntensity = mix(1.25, 0.5, amount);
      chrome.envMapIntensity = mix(1, 0.45, amount);
      tails.forEach((t) => (t.material as THREE.MeshBasicMaterial).color.set("#ff2418").multiplyScalar(1 + amount * 3));
    },
  };
}

/** A plain valley of light for the car's paint to reflect: bright sky, brighter horizon, dark ground. */
function reflections(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 v; void main(){ float h=normalize(v).y; float a=atan(v.z,v.x); float ridge=.1+.07*sin(a*5.)+.04*sin(a*13.); vec3 c=h>ridge? mix(vec3(1.5,1.25,1.05),vec3(.35,.5,.8),smoothstep(ridge,.8,h)) : mix(vec3(.05,.045,.04),vec3(.16,.14,.13),smoothstep(-.4,.1,h)); gl_FragColor=vec4(c,1.); }" })));
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.02);
  generator.dispose();
  return texture;
}

/** Joins simple parts into one geometry with colours baked in. */
function model(parts: [THREE.BufferGeometry, string, [number, number, number], ([number, number, number])?][]) {
  const position: number[] = [], normal: number[] = [], shade: number[] = [];
  for (const [part, hex, move, turn] of parts) {
    const g = part.index ? part.toNonIndexed() : part;
    if (turn) g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    g.translate(...move);
    g.computeVertexNormals();
    const c = colour(hex);
    position.push(...g.attributes.position.array);
    normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) shade.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
  return out;
}
const lump = (radius: number, detail: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.78 + 0.44 * noise(p.getX(i) * (2 / radius) + seed, p.getY(i) * (2 / radius) + p.getZ(i) * (2 / radius));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  return g;
};

/** Flat cards of leaves. Normals point away from the middle of the tree, so the crown is lit as one soft shape. */
function foliage(cards: { at: [number, number, number]; size: [number, number]; turn: [number, number, number]; shade: number }[], middle: number) {
  const out = { position: [] as number[], normal: [] as number[], uv: [] as number[], color: [] as number[] };
  const point = new THREE.Vector3(), euler = new THREE.Euler(0, 0, 0, "YXZ"), away = new THREE.Vector3();
  for (const { at: [x, y, z], size: [w, h], turn, shade } of cards) {
    euler.set(turn[0], turn[1], turn[2]);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      point.set((u - 0.5) * w, (v - 0.5) * h, 0).applyEuler(euler).add(away.set(x, y, z));
      out.position.push(point.x, point.y, point.z);
      away.set(point.x, (point.y - middle) * 0.9 + 0.7, point.z).normalize();
      out.normal.push(away.x, away.y, away.z);
      out.uv.push(u, v);
      out.color.push(shade, shade, shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out.position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(out.normal, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(out.uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(out.color, 3));
  return g;
}

function crown(seed: number, count: number) {
  const random = seeded(seed);
  const lobes = [[0, 3.5, 0, 1.6], [1.25, 3.0, 0.4, 1.15], [-1.15, 2.9, -0.5, 1.15], [0.2, 4.5, 0.3, 1.0], [-0.3, 3.1, 1.2, 1.0], [0.4, 3.0, -1.2, 1.0]];
  return foliage(Array.from({ length: count }, (_, i) => {
    const [x, y, z, r] = lobes[i % lobes.length];
    const a = random() * 6.28, up = random() * 2 - 1, k = r * (0.55 + 0.45 * random()), flat = Math.sqrt(1 - up * up);
    const size = 1.25 + random() * 0.7;
    const high = y + up * k;
    return { at: [x + Math.cos(a) * flat * k, high, z + Math.sin(a) * flat * k] as [number, number, number], size: [size, size] as [number, number], turn: [(random() - 0.5) * 1.6, random() * 6.28, random() * 6.28] as [number, number, number], shade: clamp(0.62 + (high - 2) * 0.14 + (random() - 0.5) * 0.12, 0.5, 1) };
  }), 2.9);
}

function needles() {
  const cards: Parameters<typeof foliage>[0] = [];
  const tiers = 14;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = 1.1 + (1 - (1 - t) ** 1.35) * 6.2, r = mix(2.1, 0.42, t ** 0.9);
    const n = i > 10 ? 5 : 7;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + i * 0.7;
      cards.push({ at: [Math.sin(a) * r * 0.5, y - r * 0.16, Math.cos(a) * r * 0.5], size: [r * 1.35, r * 1.2], turn: [1.95, a, 0], shade: mix(0.6, 1.05, t) });
    }
  }
  for (const a of [0, 1.05, 2.1]) cards.push({ at: [0, 7.7, 0], size: [0.34, 1.5], turn: [0, a, 0], shade: 1 });
  return foliage(cards, 1.5);
}

const leaves = (map: THREE.Texture) => {
  const material = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  // Both faces of a leaf take the light of the crown they belong to.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
  };
  return material;
};
const petals = (tones: string[], seed: number) => paint(256, 256, (c) => {
  const random = seeded(seed);
  for (let i = 0; i < 250; i++) {
    const a = random() * 6.28, r = Math.sqrt(random()) * 108, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, size = 5 + random() * 5;
    c.fillStyle = tones[Math.floor(random() * tones.length)];
    for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.257 + a) * size * 0.8, y + Math.sin(k * 1.257 + a) * size * 0.8, size * 0.75, size * 0.5, k * 1.257 + a, 0, 7); c.fill(); }
  }
});
const branch = () => paint(256, 256, (c) => {
  const random = seeded(8);
  c.lineCap = "round";
  const tones = ["#55804a", "#46743f", "#659055", "#3a6340"];
  const spray = (x: number, y: number, angle: number, long: number, depth: number) => {
    const ex = x + Math.sin(angle) * long, ey = y - Math.cos(angle) * long;
    for (let i = 0; i < long / 1.6; i++) {
      const t = i / (long / 1.6), px = mix(x, ex, t), py = mix(y, ey, t), n = 11 + random() * 9;
      c.strokeStyle = tones[Math.floor(random() * 4)]; c.lineWidth = 2.6;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(angle + s * 0.8) * n, py - Math.cos(angle + s * 0.8) * n); c.stroke(); }
    }
    if (depth) for (let i = 1; i < 6; i++) for (const s of [-1, 1]) spray(mix(x, ex, i / 6.5), mix(y, ey, i / 6.5), angle + s * 0.95, long * (0.5 - i * 0.055), depth - 1);
  };
  spray(128, 250, 0, 226, 1);
});
const blades = () => paint(256, 128, (c) => {
  const random = seeded(15);
  for (let i = 0; i < 120; i++) {
    const x = 10 + random() * 236, h = 45 + random() * 72, lean = (random() - 0.5) * 46;
    c.fillStyle = ["#6f8f3c", "#86a548", "#5b7d34", "#9ab055"][Math.floor(random() * 4)];
    c.beginPath(); c.moveTo(x - 3, 128); c.quadraticCurveTo(x, 128 - h * 0.6, x + lean, 128 - h); c.quadraticCurveTo(x + 4, 128 - h * 0.5, x + 3.5, 128); c.fill();
    if (random() < 0.12) { c.fillStyle = ["#fff", "#f3c6dc", "#ffe27a"][Math.floor(random() * 3)]; c.beginPath(); c.arc(x + lean, 128 - h, 5, 0, 7); c.fill(); }
  }
});
const tuft = () => foliage([0, 1.05, 2.1].map((a) => ({ at: [0, 0.4, 0], size: [2, 0.9], turn: [0, a, 0], shade: 1 })), -4);
const trunk = (height: number, width: number, hex: string) => model([[new THREE.CylinderGeometry(width * 0.45, width, height, 6), hex, [0, height / 2, 0]]]);
const goat = () => model([
  [new THREE.BoxGeometry(0.5, 0.55, 1.1), "#9a6038", [0, 0.85, 0]], [new THREE.BoxGeometry(0.52, 0.3, 0.6), "#efe5d8", [0, 0.72, 0.1]],
  [new THREE.BoxGeometry(0.28, 0.34, 0.46), "#7d4a2a", [0, 1.32, -0.7]],
  ...[-0.17, 0.17].flatMap((x) => [-0.4, 0.4].map((z): [THREE.BufferGeometry, string, [number, number, number]] => [new THREE.BoxGeometry(0.11, 0.6, 0.11), "#3c2214", [x, 0.3, z]])),
  [new THREE.ConeGeometry(0.06, 0.5, 5), "#e6d9bd", [-0.1, 1.68, -0.6], [0.6, 0, 0]], [new THREE.ConeGeometry(0.06, 0.5, 5), "#e6d9bd", [0.1, 1.68, -0.6], [0.6, 0, 0]],
]);
const yak = () => model([
  [lump(1.1, 2, 3), "#241c26", [0, 1.35, 0]], [lump(0.95, 2, 5), "#2f2531", [0, 1.45, -0.8]], [lump(0.5, 1, 6), "#171218", [0, 1.3, -1.75]],
  ...[-0.45, 0.45].flatMap((x) => [-0.8, 0.7].map((z): [THREE.BufferGeometry, string, [number, number, number]] => [new THREE.BoxGeometry(0.26, 0.9, 0.26), "#171218", [x, 0.45, z]])),
]);
const tent = () => {
  const g = new THREE.CylinderGeometry(1.5, 1.5, 3, 3, 1);
  return model([[g, "#f0b020", [0, 0.75, 0], [Math.PI / 2, 0, 0]]]);
};

function scatter(scene: THREE.Scene, share: number) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const flat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const dummy = new THREE.Object3D();
  const plant = (geometry: THREE.BufferGeometry, zone: number, most: number, near: number, far: number, size: [number, number], seed: number, options: { flat?: boolean; material?: THREE.Material; shadow?: boolean; steep?: number; sink?: number } = {}) => {
    const count = Math.ceil(most * share);
    const random = seeded(seed);
    // Kept in short stretches of road, so whatever is out of sight is never drawn.
    const stretches = new Map<number, THREE.Matrix4[]>();
    let n = 0;
    for (let tries = 0; n < count && tries < count * 8; tries++) {
      const s = STOPS[zone].at - 320 + random() * 640;
      if (random() > zones(s)[zone] || s > LENGTH + 200) continue;
      const d = (random() < 0.5 ? -1 : 1) * (near + (far - near) * random() ** 1.6);
      if (Math.abs(d - riverD(s)) < 11) continue;
      const y = land(d, s);
      if (Math.abs(land(d + 3, s) - y) > (options.steep ?? 2.4) || Math.abs(land(d, s + 3) - y) > (options.steep ?? 2.4)) continue;
      const k = mix(size[0], size[1], random());
      dummy.position.set(roadX(s) + d, y - (options.sink ?? 0.15) * k, -s);
      dummy.rotation.set(0, random() * 6.3, 0);
      dummy.scale.set(k, k * mix(0.85, 1.2, random()), k);
      dummy.updateMatrix();
      const stretch = Math.floor(s / 90);
      stretches.set(stretch, [...(stretches.get(stretch) ?? []), dummy.matrix.clone()]);
      n++;
    }
    for (const matrices of stretches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, options.material ?? (options.flat ? flat : material), matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.computeBoundingSphere();
    mesh.castShadow = options.shadow ?? true;
    mesh.receiveShadow = !options.material || options.shadow === false;
    scene.add(mesh);
    }
  };
  // The same seed puts the crown on its trunk.
  const conifer = leaves(branch());
  plant(trunk(6.8, 0.13, "#46402a"), 1, 1500, 12, 150, [0.9, 2], 1, { steep: 4 });
  plant(needles(), 1, 1500, 12, 150, [0.9, 2], 1, { steep: 4, material: conifer });
  plant(tent(), 1, 6, 16, 34, [1, 1.2], 2, { steep: 1.2 });
  const pink = leaves(petals(["#f2a7c3", "#ea8fb2", "#fbd0de", "#ffe6ee"], 5)), white = leaves(petals(["#fff4f4", "#fbdde4", "#ffffff", "#f3c4d2"], 6));
  plant(trunk(3, 0.24, "#4b3326"), 2, 330, 11, 90, [0.9, 1.7], 3);
  plant(crown(1, 84), 2, 330, 11, 90, [0.9, 1.7], 3, { material: pink });
  plant(trunk(3, 0.24, "#4b3326"), 2, 210, 11, 90, [0.9, 1.6], 4);
  plant(crown(2, 84), 2, 210, 11, 90, [0.9, 1.6], 4, { material: white });
  const grass = leaves(blades());
  plant(tuft(), 1, 5200, 6, 46, [0.6, 1.3], 31, { material: grass, shadow: false });
  plant(tuft(), 2, 5200, 6, 46, [0.6, 1.3], 32, { material: grass, shadow: false });
  plant(goat(), 2, 26, 12, 40, [1, 1.3], 5, { sink: 0 });
  const stone = (hex: string, seed: number) => model([[lump(1, 1, seed), hex, [0, 0.2, 0]]]);
  plant(stone("#8d7a66", 2), 0, 150, 9, 110, [0.4, 1.8], 6, { flat: true });
  plant(stone("#8f6844", 5), 3, 420, 9, 70, [0.5, 3.2], 7, { flat: true, steep: 5 });
  plant(stone("#5a6480", 8), 4, 240, 9, 90, [0.5, 2.6], 8, { flat: true, steep: 5 });
  plant(yak(), 4, 14, 13, 34, [1, 1.3], 9, { sink: 0 });

  // The herd that is standing in the road before Hunza.
  const herd = new THREE.InstancedMesh(goat(), material, 9);
  herd.castShadow = true;
  herd.frustumCulled = false;
  scene.add(herd);
  const HERD = STOPS[2].at - 175;
  const random = seeded(12);
  const goats = Array.from({ length: 9 }, (_, i) => ({ s: HERD + (i - 4) * 2.6, d: (random() - 0.5) * 6, side: i % 2 ? 1 : -1, turn: random() * 6 }));
  return (s: number) => {
    goats.forEach((g, i) => {
      const run = smooth(58, 16, g.s - s + i);
      const d = mix(g.d, g.side * (10 + (i % 3) * 2.5), run);
      const hop = run > 0 && run < 1 ? Math.abs(Math.sin(run * 16)) * 0.6 : 0;
      dummy.position.copy(at(g.s, Math.abs(d) > 5 ? d : 0, hop + (Math.abs(d) > 5 ? 0 : 0.1))).setX(roadX(g.s) + d);
      dummy.rotation.set(0, run > 0 ? -g.side * 1.57 : g.turn, 0);
      dummy.scale.setScalar(1.35);
      dummy.updateMatrix();
      herd.setMatrixAt(i, dummy.matrix);
    });
    herd.instanceMatrix.needsUpdate = true;
  };
}

function sky(scene: THREE.Scene) {
  const uniforms = { grain, top: { value: colour("#000") }, horizon: { value: colour("#000") }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: colour("#fff") }, night: { value: 0 }, time: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 24), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: /* glsl */ `varying vec3 v; uniform vec3 top,horizon,sun,glow; uniform float night,time;${NOISE}
      void main(){ vec3 d=normalize(v); float h=max(d.y,0.);
        vec3 col=mix(horizon,top,pow(smoothstep(0.,.62,h),.62));
        float a=max(dot(d,sun),0.);
        col+=glow*(1.-night)*(pow(a,900.)*7.+pow(a,42.)*.5+pow(a,5.)*.22);
        vec3 q=d*vec3(3.2,9.,3.2)+vec3(time*.012,0,0); float cl=n3(q)*.55+n3(q*2.3)*.3+n3(q*5.1)*.15;
        float wisp=smoothstep(.52,.82,cl)*smoothstep(.02,.18,h)*(1.-smoothstep(.4,.8,h))*(1.-night*.85);
        col=mix(col,mix(horizon,glow,.45)*1.12,wisp*.6);
        if(night>.01){ vec3 c=d*260.; vec3 i=floor(c); float r=h31(i); float star=step(.9965,r)*smoothstep(.5,.05,length(fract(c)-.5));
          col+=star*night*(.7+.6*sin(time*2.+r*900.))*smoothstep(.02,.2,h)*1.6;
          float band=exp(-pow(dot(d,normalize(vec3(.75,.35,.35)))*4.2,2.)); col+=night*band*vec3(.075,.08,.14)*(.45+1.1*n3(d*8.)*n3(d*21.)*2.); }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  // Last of the solid things, so no sky is painted where a mountain covers it.
  dome.renderOrder = 10;
  dome.frustumCulled = false;
  scene.add(dome);
  return { dome, uniforms };
}

export type Shot = {
  /** Where the light comes from along the road; usually the same as s. */
  light: number;
  /** How solid the name is. */
  title: number;
  /** Puts the moon at this spot on the screen, with this radius, as weight goes to 1. */
  moon?: { x: number; y: number; radius: number; weight: number; wide: number };
  s: number; back: number; up: number; side: number; look: number; lift: number; fov: number;
  /** Slides the whole picture sideways, as a share of its width, to clear room for words. */
  pan: number;
};
export type World = Awaited<ReturnType<typeof createWorld>>;

/** Lets the page breathe between heavy steps. */
const pause = () => new Promise((done) => setTimeout(done));

export async function createWorld(canvas: HTMLCanvasElement) {
  await document.fonts.ready;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 2600);
  const fog = new THREE.FogExp2("#888", 0.0016);
  scene.fog = fog;
  makeGrain();
  const { dome, uniforms } = sky(scene);

  const hemisphere = new THREE.HemisphereLight("#fff", "#6b5a48", 1);
  const sun = new THREE.DirectionalLight("#fff", 1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 600 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.9;
  scene.add(hemisphere, sun, sun.target);

  const earth = terrainMaterial();
  for (let s = -160; s < LENGTH + 560; s += 168) {
    scene.add(terrain(s, s + 168, earth));
    await pause();
  }

  const tarmac = ribbon(9.5, () => 0, (s) => roadY(s) + 0.12, new THREE.MeshLambertMaterial({
    map: paint(256, 256, (c) => {
      c.fillStyle = "#3b3b3e"; c.fillRect(0, 0, 256, 256);
      const random = seeded(4);
      for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${random() < 0.5 ? "0,0,0" : "255,255,255"},${random() * 0.09})`; c.fillRect(random() * 256, random() * 256, 2, 2); }
      c.fillStyle = "#e8b021"; c.fillRect(14, 0, 6, 256); c.fillRect(236, 0, 6, 256);
      c.fillStyle = "#ece9e0"; c.fillRect(125, 0, 6, 130);
    }),
  }));
  const map = (tarmac.material as THREE.MeshLambertMaterial).map;
  if (map) map.wrapT = THREE.RepeatWrapping;
  tarmac.receiveShadow = true;
  scene.add(tarmac);

  const ripple = { value: 0 };
  const waterMaterial = new THREE.MeshPhongMaterial({ color: "#2e97a6", shininess: 90, specular: "#ffffff" });
  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.time = ripple;
    shader.uniforms.grain = grain;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float time;${NOISE}`)
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
        { vec3 q=vec3(vW.x*.5, time*.9, vW.z*.32-time*1.6); float a=n3(q); normal=normalize(normal+(viewMatrix*vec4((n3(q+vec3(.4,0,0))-a)*.9,0.,(n3(q+vec3(0,0,.4))-a)*.9,0.)).xyz);
          diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.75,.93,.93), smoothstep(.66,.86,n3(q*2.2))*.6); }`);
  };
  const water = ribbon(27, riverD, (s) => roadY(s) - 4.6, waterMaterial, 6);
  scene.add(water);

  const { car, night, roll } = prado(reflections(renderer));
  car.traverse((o) => { o.frustumCulled = false; });
  scene.add(car);
  await pause();
  const drive = scatter(scene, small ? 0.5 : 1);
  await pause();

  // Clouds: soft sprites hung against the valley walls.
  const puff = paint(256, 256, (c) => {
    const random = seeded(3);
    for (let i = 0; i < 46; i++) {
      const x = 128 + (random() - 0.5) * 130, y = 138 + (random() - 0.5) * 62, r = 20 + random() * 42;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    }
  });
  const cloudMaterial = new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.9, fog: true });
  const random = seeded(21);
  for (let i = 0; i < 74; i++) {
    const s = 120 + random() * (LENGTH + 300);
    const d = (random() < 0.5 ? -1 : 1) * (120 + random() * 260);
    const cloud = new THREE.Sprite(cloudMaterial);
    const size = 90 + random() * 150;
    cloud.scale.set(size, size * 0.62, 1);
    cloud.position.set(roadX(s) + d, roadY(s) + 78 + random() * 95, -s);
    scene.add(cloud);
  }

  // His name, standing in the valley where the peaks can cover it.
  const lettering = (fill: (c: CanvasRenderingContext2D) => string | CanvasGradient) => new THREE.MeshBasicMaterial({
    map: paint(2048, 512, (c) => { c.fillStyle = fill(c); c.textAlign = "center"; c.font = `700 430px ${getComputedStyle(document.body).fontFamily}`; c.letterSpacing = "-16px"; c.fillText("ALI AWAN", 1024, 405); }),
    transparent: true, alphaTest: 0.05, fog: false,
  });
  const face = lettering((c) => { const g = c.createLinearGradient(0, 90, 0, 410); g.addColorStop(0, "#fffaf2"); g.addColorStop(0.55, "#ffe3c8"); g.addColorStop(1, "#ffb98c"); return g; });
  const edge = lettering(() => "#7c3b46");
  const name = new THREE.Group();
  const letters = new THREE.PlaneGeometry(330, 82);
  for (let i = 18; i >= 0; i--) { const layer = new THREE.Mesh(letters, i ? edge : face); layer.position.z = -i * 1.1; name.add(layer); }
  const nameAt = at(470);
  name.position.set(nameAt.x - 8, nameAt.y + 98, nameAt.z);
  scene.add(name);

  // The moon over the pass comes down to be the send button.
  const moonMap = new THREE.TextureLoader().load("/images/moon.webp");
  moonMap.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Group();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 40, 128, 128, 128); g.addColorStop(0, "rgba(190,225,255,.55)"); g.addColorStop(0.35, "rgba(150,190,255,.16)"); g.addColorStop(1, "rgba(120,160,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(300);
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(MOON * 2, MOON * 2), new THREE.MeshBasicMaterial({ map: moonMap, transparent: true, depthWrite: false, fog: false }));
  halo.renderOrder = 1; disc.renderOrder = 2;
  moon.add(halo, disc);
  const pass = at(LENGTH + 420);
  moon.position.set(pass.x + 30, pass.y + 330, pass.z - 260);
  scene.add(moon);

  // Snow falls in a box that travels with the camera.
  const flakes = 1400;
  const seeds = new Float32Array(flakes * 3).map((_, i) => seeded(i + 99)());
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  const snowUniforms = { time: { value: 0 }, eye: { value: new THREE.Vector3() }, amount: { value: 0 }, size: { value: 1 } };
  const snow = new THREE.Points(snowGeometry, new THREE.ShaderMaterial({
    uniforms: snowUniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform float time,size; uniform vec3 eye; varying float a; void main(){ vec3 box=vec3(90.,60.,90.); vec3 p=position*box+vec3(sin(time*.6+position.y*20.)*2.+time*2.,-time*7.*(.7+position.x*.6),time*1.5); p=mod(p-eye,box)-box*.5+eye; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(size*70.*(.5+position.z)/-m.z, size*9.); a=smoothstep(45.,20.,-m.z)*smoothstep(1.,4.,-m.z); }`,
    fragmentShader: "uniform float amount; varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.92,.96,1.), smoothstep(.5,.15,r)*a*amount*.9); }",
  }));
  snow.frustumCulled = false;
  scene.add(snow);

  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const film = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.34, 0.7, 0.92);
  const lens = new RenderPass(scene, camera);
  film.addPass(lens);
  film.addPass(bloom);
  film.addPass(new OutputPass());

  await renderer.compileAsync(scene, camera);

  let ratio = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
  bloom.enabled = !small;
  const look = new THREE.Vector3(), eye = new THREE.Vector3();

  const places = new Map<string, Place>();
  /** Follows the size of the window. */
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h || renderer.getPixelRatio() !== ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      film.setPixelRatio(ratio);
      film.setSize(w, h);
    }
    return [w, h];
  };

  const world = {
    /** Builds another world, while this one is being looked at. */
    async open(name: string) {
      if (places.has(name)) return;
      const build = name === "chess" ? (await import("./chess")).createChess : name === "gaze" ? (await import("./gaze")).createGaze : (await import("./karakoram")).createKarakoram;
      const place = await build(renderer, small);
      // Draw it once out of sight, so the graphics card has everything before the first blink.
      place.update({ go: 0, eye: [0, 120, 200], look: [0, 0, 0], fov: 70, play: 0 }, { time: 0, mouse: { x: 0, y: 0 }, w: 64, h: 64, ratio: 1, calm: true });
      const aside = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, samples: 4 });
      renderer.setRenderTarget(aside);
      renderer.render(place.scene, place.camera);
      renderer.setRenderTarget(null);
      aside.dispose();
      places.set(name, place);
    },
    drawPlace(name: string, view: View, moment: Pick<Moment, "time" | "mouse" | "calm">) {
      const place = places.get(name);
      if (!place) return;
      const [w, h] = fit();
      place.update(view, { ...moment, w, h, ratio });
      lens.scene = place.scene;
      lens.camera = place.camera;
      film.render();
    },
    /** A CSS matrix that lays a flat element of this size over the thing it stands for. */
    overlay: (name: string, width: number, height: number) => places.get(name)?.overlay(width, height, canvas.clientWidth, canvas.clientHeight),
    pick: (x: number, y: number) => places.get("chess")?.pick?.(x / canvas.clientWidth, y / canvas.clientHeight) ?? null,
    lowerQuality() {
      if (bloom.enabled) bloom.enabled = false;
      else ratio = Math.max(0.55, ratio * 0.8);
    },
    recolour() {
      places.forEach((place) => place.recolour());
    },
    draw(shot: Shot, time: number, mouse: { x: number; y: number }) {
      const [w, h] = fit();
      const { s } = shot;
      const light = lightAt(shot.light);
      uniforms.top.value.copy(light.top);
      uniforms.horizon.value.copy(light.horizon);
      uniforms.glow.value.copy(light.sun);
      uniforms.time.value = ripple.value = time;
      const dark = smooth(2080, 2330, shot.light);
      uniforms.night.value = dark;
      fog.color.copy(light.fog);
      fog.density = mix(mix(0.00085, 0.00115, smooth(200, 700, shot.light)), 0.0016, dark);
      hemisphere.color.copy(light.sky);
      hemisphere.intensity = mix(1.7 + 1.1 * smooth(1650, 1850, shot.light), 1.5, dark);
      sun.color.copy(light.sun);
      sun.intensity = light.strength;
      cloudMaterial.color.copy(light.fog).lerp(light.sun, 0.55).multiplyScalar(mix(1.15, 0.5, dark));
      cloudMaterial.opacity = mix(0.85, 0.35, dark);

      car.position.copy(at(s, 0, 0.13)).x += 2.3;
      car.rotation.order = "YXZ";
      car.rotation.y = -Math.atan((roadX(s + 3) - roadX(s - 3)) / 6);
      car.rotation.x = Math.atan((roadY(s + 3) - roadY(s - 3)) / 6);
      night(smooth(1960, 2150, shot.light));
      drive(s);
      roll(s);

      const wide = clamp(w / h, 0.5, 1.6);
      const narrow = 1 - smooth(0.7, 1.2, wide);
      const behind = s - shot.back * (1 + narrow * 0.5);
      eye.set(mix(roadX(behind), roadX(s), 0.35) + shot.side * (1 - narrow * 0.7) + mouse.x * 1.6, 0, -behind);
      const d = eye.x - roadX(behind);
      eye.y = Math.max(roadY(behind) + shot.up, (Math.abs(d) > 4 ? land(d, behind) : roadY(behind)) + 2.2) - mouse.y * 0.8;
      look.set(mix(roadX(s + shot.look), roadX(s), 0.4) + shot.side * -0.25 * (1 - narrow), roadY(s + shot.look) + shot.lift, -(s + shot.look));
      camera.position.copy(eye);
      camera.fov = shot.fov + narrow * 14;
      camera.aspect = w / h;
      const pull = shot.moon?.weight ?? 0;
      if (shot.moon) {
        look.lerp(moon.position, pull);
        const close = THREE.MathUtils.radToDeg(2 * Math.atan(((MOON / eye.distanceTo(moon.position)) * h) / 2 / shot.moon.radius));
        camera.fov = mix(camera.fov, close, pull);
      }
      const pan = -shot.pan * w * (1 - narrow);
      camera.setViewOffset(w, h, mix(pan, w / 2 - (shot.moon?.x ?? 0), pull), (h / 2 - (shot.moon?.y ?? 0)) * pull, w, h);
      disc.scale.setScalar(shot.moon?.wide ?? 1);
      camera.updateProjectionMatrix();
      camera.lookAt(look);
      dome.position.copy(eye);
      moon.lookAt(eye);
      moon.visible = dark > 0.02;

      const direction = new THREE.Vector3(light.side, light.height, -0.75).normalize();
      uniforms.sun.value.copy(direction);
      sun.target.position.copy(car.position);
      sun.position.copy(car.position).addScaledVector(direction.setY(Math.max(direction.y, 0.24)).normalize(), 260);

      snow.visible = dark > 0.3 && s > 2080;
      snowUniforms.amount.value = smooth(0.3, 1, dark) * smooth(2080, 2250, s);
      snowUniforms.time.value = time;
      snowUniforms.eye.value.copy(eye);
      snowUniforms.size.value = h / 900 * ratio * 3;
      face.opacity = edge.opacity = shot.title * (1 - smooth(110, 200, s));
      name.scale.setScalar(1 - 0.42 * narrow);
      name.visible = s < 200 && shot.title > 0;
      lens.scene = scene;
      lens.camera = camera;
      film.render();
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose();
      });
      film.dispose();
      target.dispose();
      renderer.dispose();
    },
  };

  // Film every landscape once out of sight, so nothing has to be prepared while someone is scrolling.
  for (const s of [20, 700, 1300, 1850, 2200, 2600]) {
    world.draw({ s, light: s, title: 1, back: 22, up: 9, side: 0, look: 80, lift: 20, fov: 55, pan: 0 }, 0, { x: 0, y: 0 });
    await pause();
  }
  return world;
}
