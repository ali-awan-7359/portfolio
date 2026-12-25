import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COLUMNS, ROWS, blocks } from "./peaks";
import type { Moment, Place, View } from "./place";
import { clamp, mix, noise, smooth } from "./route";
import { journey } from "./state";
import { paint, prado, seeded } from "./world";

/** The road runs towards -z. Everything beside it is measured from its middle. */
const roadX = (z: number) => 17 * Math.sin(z / 58) + 7 * Math.sin(z / 27 + 0.6);
const HALF = 5;
const riverX = (z: number) => roadX(z) - 52 + 7 * Math.sin(z / 41);
const colour = (hex: string) => new THREE.Color(hex);
const pause = () => new Promise((done) => setTimeout(done));

function land(x: number, z: number) {
  const off = Math.abs(x - roadX(z));
  const away = Math.max(0, off - HALF - 2);
  let y = (noise(x * 0.06, z * 0.06) - 0.4) * Math.min(4, away * 0.16);
  // The valley sides, lower on the left where the mountain shows.
  const side = x < roadX(z) ? 0.42 : 1;
  y += smooth(48, 210, off) * side * (18 + 74 * noise(x * 0.014 + 9, z * 0.014));
  const bed = smooth(17, 8, Math.abs(x - riverX(z)));
  return mix(y, -4.6, bed) - 0.12;
}

// Hour, sky overhead, horizon, sunlight, its strength, light from the sky, sun's height and side, night
type Hour = [number, string, string, string, number, number, number, number, number];
const HOURS: Hour[] = [
  [5, "#141c4c", "#7a5a8c", "#ff9f86", 0.7, 0.75, 0.05, 0.9, 0.75],
  [6.5, "#3b62ae", "#ffb99a", "#ffc49a", 2.6, 1.0, 0.16, 0.95, 0.1],
  [9, "#2467bd", "#b9dcee", "#fff0d6", 3.5, 1.35, 0.55, 0.8, 0],
  [13, "#1f66c2", "#c4e3f0", "#fff8ea", 3.8, 1.45, 1.1, 0.35, 0],
  [16.5, "#1f62b8", "#cfe0e2", "#ffe9bd", 3.7, 1.3, 0.55, -0.75, 0],
  [18, "#4256a0", "#ffb07a", "#ffa35e", 4.0, 1.1, 0.22, -0.95, 0.04],
  [19.2, "#2b2f70", "#e0647a", "#ff7a55", 2.2, 0.85, 0.07, -1, 0.4],
  [20.5, "#0c1334", "#2f3a70", "#a9c0ff", 1.0, 0.7, 0.75, 0.6, 1],
  [22, "#070c24", "#1d2a58", "#a9c0ff", 1.05, 0.65, 0.9, 0.5, 1],
];
function lightAt(hour: number) {
  const next = clamp(HOURS.findIndex((h) => h[0] >= hour), 1, HOURS.length - 1);
  const a = HOURS[next - 1], b = HOURS[next], t = smooth(a[0], b[0], hour);
  const c = (i: 1 | 2 | 3) => colour(a[i]).lerp(colour(b[i]), t);
  const n = (i: 4 | 5 | 6 | 7 | 8) => mix(a[i], b[i], t);
  return { top: c(1), horizon: c(2), sun: c(3), power: n(4), fill: n(5), from: new THREE.Vector3(-n(7), Math.tan(Math.min(1.2, n(6))), 0.62).normalize(), night: n(8) };
}

/** Triangles with a colour each, for the folded-paper look of the real site. */
function facets(points: THREE.Vector3[], across: number, tint: (middle: THREE.Vector3, normal: THREE.Vector3, corner: number, pick: number) => string) {
  const position: number[] = [], shade: number[] = [];
  const random = seeded(points.length);
  const normal = new THREE.Vector3(), side = new THREE.Vector3(), middle = new THREE.Vector3(), c = new THREE.Color();
  const face = (i: number, j: number, k: number) => {
    const [p, q, r] = [points[i], points[j], points[k]];
    normal.subVectors(q, p).cross(side.subVectors(r, p)).normalize();
    middle.copy(p).add(q).add(r).divideScalar(3);
    c.set(tint(middle, normal, i, Math.floor(random() * 3)));
    for (const v of [p, q, r]) { position.push(v.x, v.y, v.z); shade.push(c.r, c.g, c.b); }
  };
  for (let row = 0; row < points.length / across - 1; row++) for (let i = 0; i < across - 1; i++) {
    const a = row * across + i, b = a + 1, d = a + across, e = d + 1;
    if ((row + i) % 2) { face(a, b, d); face(b, e, d); } else { face(a, b, e); face(a, e, d); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function ground() {
  const across = 96, rows = 130, points: THREE.Vector3[] = [];
  const random = seeded(4);
  for (let r = 0; r <= rows; r++) for (let i = 0; i < across; i++) {
    const u = (i / (across - 1)) * 2 - 1, z = 70 - (r / rows) * 640;
    const off = Math.sign(u) * (Math.abs(u) * 70 + Math.abs(u) ** 3 * 230);
    const loose = Math.abs(off) > 12 ? 1 : 0;
    const x = roadX(z) + off + (random() - 0.5) * 3 * loose, deep = z + (random() - 0.5) * 3 * loose;
    points.push(new THREE.Vector3(x, land(x, deep), deep));
  }
  const sand = ["#cdb084", "#d8bd93", "#bfa176"], grass = ["#6fa23f", "#7fb14a", "#5f9138"], rock = ["#8c7a68", "#9d8a76", "#786857"], gravel = ["#b3a893", "#c2b8a4", "#a2977f"];
  return facets(points, across, (m, n, _corner, pick) => {
    if (m.y < -1.6) return gravel[pick];
    if (n.y < 0.72) return rock[pick];
    return (m.z + 26 * noise(m.x * 0.05, m.z * 0.05) - Math.abs(m.x - roadX(m.z)) * 0.35 < -78 ? grass : sand)[pick];
  });
}

/** A real mountain, standing on the land. `size` and `tall` are units to a real kilometre. */
function massif(name: keyof typeof blocks, x: number, z: number, turn: number, size: number, tall: number, snow: number, rock: string[]) {
  const { wide, deep, low, high, data } = blocks[name];
  const yaw = THREE.MathUtils.degToRad(turn);
  const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
  const points = Array.from(bytes, (byte, i) => {
    const u = (i % COLUMNS) / (COLUMNS - 1), v = Math.floor(i / COLUMNS) / (ROWS - 1);
    const across = (u - 0.5) * wide * size, away = (v - 0.5) * deep * size;
    const px = x + Math.cos(yaw) * across - Math.sin(yaw) * away, pz = z - Math.sin(yaw) * across - Math.cos(yaw) * away;
    // Its edges run into the ground, and it keeps off the road.
    const fade = smooth(0, 0.14, u) * smooth(1, 0.86, u) * smooth(0, 0.12, v) * smooth(1, 0.94, v) * (pz > -560 ? smooth(34, 100, Math.abs(px - roadX(pz))) : 1);
    return new THREE.Vector3(px, -14 + Math.max(0, byte / 255 - 0.08) * ((high - low) / 1000) * tall * fade + fade * 10, pz);
  });
  const random = seeded(name.length);
  return facets(points, COLUMNS, (_m, n, corner, pick) => {
    const metres = low + (bytes[corner] / 255) * (high - low);
    const slope = Math.sqrt(1 / Math.max(0.02, n.y) ** 2 - 1) / (tall / size);
    return metres > snow + (random() - 0.5) * 420 + clamp((slope - 0.85) / 0.8) * 1500 ? ["#f4f7fc", "#e6edf7", "#fbfcff"][pick] : rock[pick];
  });
}

/** A band that follows the road between two offsets, with its length running up the texture. */
function strip(from: number, to: number, left: (z: number) => number, right: (z: number) => number, y: number, step = 2) {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  const rows = Math.max(1, Math.round((from - to) / step));
  for (let r = 0; r <= rows; r++) {
    const z = mix(from, to, r / rows);
    position.push(left(z), y, z, right(z), y, z);
    uv.push(0, r / rows, 1, r / rows);
    if (r < rows) { const a = r * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
const beside = (offset: number) => (z: number) => roadX(z) + offset;

const tinted = (geometry: THREE.BufferGeometry, hex: string) => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = colour(hex), count = flat.attributes.position.count;
  flat.deleteAttribute("uv");
  flat.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
  flat.computeVertexNormals();
  return flat;
};
const lump = (radius: number, squash: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(radius, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.8 + 0.4 * noise(p.getX(i) / radius + seed, (p.getY(i) + p.getZ(i)) / radius + seed);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * squash, p.getZ(i) * k);
  }
  return g;
};

async function plants(scene: THREE.Scene, material: THREE.Material, share: number) {
  const pine = mergeGeometries([
    tinted(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 5).translate(0, 0.7, 0), "#5b4028"),
    ...[[1.9, 2.8, 2.2, "#2c6b45"], [1.5, 2.5, 3.8, "#337a4e"], [1.05, 2.3, 5.3, "#3b8957"]].map(([r, h, y, c]) => tinted(new THREE.ConeGeometry(r as number, h as number, 7).translate(0, y as number, 0), c as string)),
  ]);
  const bare = mergeGeometries([
    tinted(new THREE.CylinderGeometry(0.1, 0.22, 3, 5).translate(0, 1.5, 0), "#4a3524"),
    ...[0, 2.1, 4.2].map((a, i) => tinted(new THREE.CylinderGeometry(0.04, 0.1, 1.9, 4).translate(0, 0.95, 0).rotateZ(0.75).rotateY(a).translate(0, 1.6 + i * 0.45, 0), "#4a3524")),
  ]);
  const stone = tinted(lump(1, 0.6, 3), "#9b8068");
  const random = seeded(21), dummy = new THREE.Object3D();
  const plant = (geometry: THREE.BufferGeometry, most: number, near: number, far: number, z0: number, z1: number, size: [number, number], keep: (x: number, y: number, z: number) => boolean) => {
    const count = Math.round(most * share), mesh = new THREE.InstancedMesh(geometry, material, count);
    let n = 0;
    for (let tries = 0; n < count && tries < count * 12; tries++) {
      const z = mix(z0, z1, random()), x = roadX(z) + (random() < 0.5 ? -1 : 1) * mix(near, far, random() ** 1.3), y = land(x, z);
      if (Math.abs(x - riverX(z)) < 15 || !keep(x, y, z)) continue;
      const k = mix(size[0], size[1], random());
      dummy.position.set(x, y - 0.2, z);
      dummy.rotation.y = random() * 6.3;
      dummy.scale.set(k, k * mix(0.85, 1.2, random()), k);
      dummy.updateMatrix();
      mesh.setMatrixAt(n++, dummy.matrix);
    }
    mesh.count = n;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  };
  plant(pine, 1500, 13, 170, -84, -500, [0.9, 1.9], (x, y, z) => y < 46 && !(z > -215 && z < -112 && x > roadX(z) && x < roadX(z) + 34) && noise(x * 0.03 + 5, z * 0.03) > 0.3);
  await pause();
  plant(bare, 34, 10, 60, 40, -95, [0.9, 1.7], () => true);
  plant(stone, 220, 9, 110, 55, -500, [0.5, 2.6], () => true);
}

export async function createKarakoram(renderer: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3200);
  const fog = new THREE.FogExp2("#fff", 0.0011);
  scene.fog = fog;
  const folded = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  add(ground(), folded);
  await pause();
  const grey = ["#777d8a", "#8a909c", "#666b78"], brown = ["#a07650", "#b3875e", "#8a6545"];
  add(massif("nanga", -205, -330, 24, 17, 40, 4700, grey), folded);
  await pause();
  add(massif("haramosh", 330, -760, -28, 20, 62, 4300, grey), folded);
  await pause();
  add(massif("rakaposhi", -640, -880, 30, 24, 66, 4100, grey), folded);
  await pause();
  add(massif("tupopdan", 40, -820, 4, 26, 60, 4700, brown), folded);
  await pause();
  await plants(scene, folded, small ? 0.45 : 1);
  await pause();

  const START = 70, END = -560;
  add(strip(START, END, beside(-HALF), beside(HALF), 0.02), new THREE.MeshLambertMaterial({ color: "#3c3d42" }));
  const paintwork = new THREE.MeshLambertMaterial({ color: "#f1ede2", polygonOffset: true, polygonOffsetFactor: -2 });
  for (const side of [-1, 1]) add(strip(START, END, beside(side * (HALF - 0.55)), beside(side * (HALF - 0.55) + 0.24), 0.05), paintwork);
  const word = (text: string[], w: number, h: number, size: number) => paint(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `800 ${size}px ${getComputedStyle(document.body).fontFamily}`;
    text.forEach((line, i) => c.fillText(line, w / 2, (h * (i + 0.5)) / text.length + size * 0.04, w * 0.98));
  });
  for (let z = 60; z > END; z -= 9) if (z > -24 || z < -46) add(strip(z, z - 4, beside(-0.13), beside(0.13), 0.05), paintwork);
  add(strip(-27, -42, beside(-3.6), beside(3.6), 0.06, 1), new THREE.MeshLambertMaterial({ map: word(["GO", "FURTHER"], 512, 512, 132), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));

  const water = new THREE.MeshStandardMaterial({ color: "#6fa9bd", roughness: 0.25, metalness: 0.1, flatShading: true });
  add(strip(START, END, (z) => riverX(z) - 13, (z) => riverX(z) + 13, -2.5, 5), water);

  // The name of the place, standing behind the mountain as it does on the real site.
  const letters = new THREE.MeshBasicMaterial({ map: word(["KARAKORAM"], 2048, 360, 330), transparent: true, depthWrite: false, fog: false });
  const name = new THREE.Mesh(new THREE.PlaneGeometry(1, 360 / 2048), letters);
  name.renderOrder = -1;
  scene.add(name);

  // Soft-edged weather, folded like everything else.
  const cloud = new THREE.MeshLambertMaterial({ color: "#fff", flatShading: true, transparent: true, opacity: 0.94, emissive: "#fff", emissiveIntensity: 0.12 });
  const random = seeded(3);
  const clouds = [[-250, 96, -205, 1.1], [-95, 128, -260, 0.8], [130, 118, -470, 1.5], [300, 150, -520, 1.8], [-420, 150, -600, 2.2], [30, 190, -700, 2]].map(([x, y, z, k], n) => {
    const puffs = Array.from({ length: 6 }, (_, i) => lump(9 + random() * 7, 0.62, i + n * 7).translate((i - 2.5) * 11, random() * 5 - Math.abs(i - 2.5) * 1.6, random() * 10));
    const mesh = new THREE.Mesh(mergeGeometries(puffs), cloud);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(k);
    scene.add(mesh);
    return { mesh, x };
  });

  const air = { top: { value: colour("#000") }, horizon: { value: colour("#000") }, glow: { value: colour("#000") }, sun: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: air,
    vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 v; uniform vec3 top,horizon,glow,sun; uniform float night;
      float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 d=normalize(v); float h=max(d.y,0.); vec3 c=mix(horizon,top,pow(smoothstep(0.,.6,h),.7))*1.25;
        float a=max(dot(d,sun),0.); c+=glow*(1.-night)*(smoothstep(.9992,.9996,a)*4.+pow(a,60.)*.45+pow(a,6.)*.16);
        c+=night*vec3(.85,.9,1.)*(smoothstep(.9990,.9993,a)*1.6+pow(a,300.)*.25);
        vec3 g=d*230.; float r=h31(floor(g)); c+=night*step(.9965,r)*smoothstep(.5,.1,length(fract(g)-.5))*smoothstep(.02,.2,h)*1.2;
        gl_FragColor=vec4(c,1.); }`,
  }));
  dome.renderOrder = -2;
  scene.add(dome);

  const fill = new THREE.HemisphereLight("#fff", "#a08c70", 1);
  const sun = new THREE.DirectionalLight("#fff", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 420 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  scene.add(fill, sun, sun.target);

  const room = new THREE.Scene();
  room.background = colour("#26313b");
  const generator = new THREE.PMREMGenerator(renderer);
  const { car, roll, night: lamps } = prado(generator.fromScene(room).texture);
  generator.dispose();
  // Packed for the trip.
  for (const [w, h, l, hex, x, z] of [[1.3, 0.32, 0.9, "#d9572b", 0, 0.4], [1.0, 0.26, 0.8, "#2f7a55", 0.1, 1.35]] as const) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshLambertMaterial({ color: hex }));
    bag.position.set(x, 2.13 + h / 2, z);
    bag.castShadow = true;
    car.add(bag);
  }
  scene.add(car);
  await renderer.compileAsync(scene, camera);

  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  let hour = journey.hour, last = 0;

  return {
    scene, camera,
    // Snow in daylight would wash everything out.
    shine: 0.1,
    recolour() {},
    update(view: View, { time, mouse, w, h, calm }: Moment) {
      const gap = Math.min(0.1, Math.max(0, time - last));
      last = time;
      hour = calm ? journey.hour : mix(hour, journey.hour, 1 - Math.exp(-gap * 5));
      const light = lightAt(hour);
      air.top.value.copy(light.top);
      air.horizon.value.copy(light.horizon);
      air.glow.value.copy(light.sun);
      air.sun.value.copy(light.from);
      air.night.value = light.night;
      fog.color.copy(light.horizon).lerp(light.top, 0.35);
      fill.color.copy(light.top).lerp(light.horizon, 0.6).lerp(colour("#fff"), 0.25 * (1 - light.night));
      fill.groundColor.copy(light.horizon).multiplyScalar(0.55);
      fill.intensity = light.fill * 1.5;
      sun.color.copy(light.sun);
      sun.intensity = light.power;
      letters.color.copy(light.sun).lerp(colour("#fff"), 0.8).multiplyScalar(mix(1.5, 0.45, light.night));

      const z = -view.go, x = roadX(z) + 1.9;
      car.position.set(x, 0.05, z);
      car.rotation.y = -Math.atan((roadX(z - 2) - roadX(z + 2)) / 4);
      roll(view.go);
      lamps(light.night);
      sun.target.position.copy(car.position).setZ(z - 30);
      sun.position.copy(sun.target.position).addScaledVector(light.from.clone().setY(Math.max(light.from.y, 0.22)).normalize(), 200);
      clouds.forEach(({ mesh, x: home }, i) => (mesh.position.x = home + (calm ? 0 : Math.sin(time * 0.03 + i * 2) * 22)));

      // The camera travels with the car.
      const narrow = 1 - smooth(0.7, 1.2, w / h);
      eye.set(...view.eye).add(car.position);
      look.set(...view.look).add(car.position);
      eye.x += mouse.x * 1.6;
      eye.y -= mouse.y * 0.9;
      eye.y = Math.max(eye.y, land(eye.x, eye.z) + 1.6);
      camera.position.copy(eye);
      camera.fov = view.fov + narrow * 15;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.lookAt(look);
      camera.updateMatrixWorld();
      dome.position.copy(eye);

      // The name always fills the width of the screen it's seen on.
      const back = -455 - eye.z, wide = 2 * -back * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      name.scale.setScalar(wide * 0.92);
      name.position.set(eye.x + (look.x - eye.x) * (back / (look.z - eye.z)), mix(158, 214, narrow), -455);
      letters.opacity = 1 - smooth(50, 105, view.go);
      name.visible = letters.opacity > 0;
    },
    overlay: () => [],
  };
}
