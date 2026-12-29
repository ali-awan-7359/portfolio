import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { along, KM, plan, ROUTE, STOPS } from "@/lib/trek";
import { foot } from "./foot";
import type { Moment, Place, View } from "./place";
import { clamp, mix, smooth } from "./route";
import { journey } from "./state";
import { paint } from "./world";

/** The map in units: 85 real kilometres from west to east, with heights drawn 1.9 times too tall. */
const WIDE = 1000, DEEP = 564;
const COLUMNS = 320, ROWS = 181;
const LOW = 2867, RISE = (WIDE / 84_895) * 1.9;
const K2 = { u: 0.8227, v: 0.2267 };
/** The sun the picture was lit with: low in the west. */
const SUN = new THREE.Vector3(-0.8, 0.5, 0.6).normalize();
const ORANGE = "#ff6b2c";
const STRIDE = 2.3;

const SKY = `uniform vec3 sun;
  vec3 sky(vec3 d){
    float h=max(d.y,0.), west=dot(normalize(d.xz+1e-4),normalize(sun.xz))*.5+.5;
    vec3 low=mix(vec3(.86,.36,.40),vec3(1.25,.46,.20),west*west);
    vec3 c=mix(low,vec3(.34,.20,.44),smoothstep(0.,.22,h));
    c=mix(c,vec3(.06,.08,.26),smoothstep(.12,.62,h));
    c+=vec3(1.,.45,.2)*pow(max(dot(d,sun),0.),12.)*.5;
    return mix(c,vec3(.17,.12,.30),smoothstep(0.,-.75,d.y));
  }`;

/** A walker with a pack, whose steps match the footprints. */
function hiker() {
  const body = new THREE.Group();
  const cloth = (hex: string) => new THREE.MeshLambertMaterial({ color: hex });
  const jacket = cloth(ORANGE), trousers = cloth("#262b3a"), skin = cloth("#b98260"), pack = cloth("#3fae74"), dark = cloth("#15171f");
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = body) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const limb = (x: number, y: number) => {
    const joint = new THREE.Group();
    joint.position.set(x, y, 0);
    body.add(joint);
    return joint;
  };
  part(new THREE.CapsuleGeometry(0.72, 1.3, 6, 14), jacket, 0, 4.2, 0).scale.z = 0.75;
  part(new THREE.SphereGeometry(0.56, 16, 12), skin, 0, 6.05, 0.06);
  part(new THREE.SphereGeometry(0.62, 16, 10, 0, 6.3, 0, 1.75), pack, 0, 6.16, 0);
  part(new THREE.CapsuleGeometry(0.62, 1.1, 6, 12), pack, 0, 4.5, -0.85).scale.z = 0.7;
  part(new THREE.CapsuleGeometry(0.24, 1.1, 4, 10), dark, 0, 5.5, -0.9).rotation.z = Math.PI / 2;
  const legs = [-0.36, 0.36].map((x) => {
    const leg = limb(x, 3.1);
    part(new THREE.CapsuleGeometry(0.34, 2, 4, 10), trousers, 0, -1.3, 0, leg);
    part(new THREE.BoxGeometry(0.56, 0.4, 1.1), dark, 0, -2.85, 0.2, leg);
    return leg;
  });
  const arms = [-0.86, 0.86].map((x) => {
    const arm = limb(x, 5);
    part(new THREE.CapsuleGeometry(0.22, 1.3, 4, 8), jacket, x * 0.12, -0.75, 0.15, arm).rotation.x = -0.3;
    part(new THREE.CylinderGeometry(0.05, 0.05, 4, 5), dark, x * 0.2, -2.7, 0.75, arm).rotation.x = 0.12;
    return arm;
  });
  const shadow = part(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({
    map: paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, "rgba(16,10,34,.7)"); g.addColorStop(1, "rgba(16,10,34,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }),
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  }), 0, 0.15, 0);
  shadow.rotation.x = -Math.PI / 2;
  const walk = (phase: number, moving: number) => {
    const swing = Math.sin(phase * Math.PI) * 0.52 * moving;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms[0].rotation.x = -swing * 0.8;
    arms[1].rotation.x = swing * 0.8;
    body.children[0].position.y = 4.2 + Math.abs(Math.cos(phase * Math.PI)) * 0.1 * moving;
  };
  return { body, walk };
}

/** Steps: the real Baltoro Glacier in the evening, and someone walking up it to K2. Its shots are measured from the walker. */
export async function createSteps(renderer: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const [bytes, photo] = await Promise.all([
    fetch("/journeys/baltoro.bin").then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error(`Heights: ${answer.status}`)))),
    new THREE.TextureLoader().loadAsync("/images/steps/baltoro.webp"),
  ]);
  const heights = new DataView(bytes);
  const metres = (column: number, row: number) => heights.getUint16((row * COLUMNS + column) * 2, true);
  const land = (u: number, v: number) => {
    const x = clamp(u) * (COLUMNS - 1), y = clamp(v) * (ROWS - 1);
    const i = Math.min(COLUMNS - 2, Math.floor(x)), j = Math.min(ROWS - 2, Math.floor(y));
    return (mix(mix(metres(i, j), metres(i + 1, j), x - i), mix(metres(i, j + 1), metres(i + 1, j + 1), x - i), y - j) - LOW) * RISE;
  };
  const at = (u: number, v: number, up = 0) => new THREE.Vector3((u - 0.5) * WIDE, land(u, v) + up, (v - 0.5) * DEEP);
  const over = (x: number, z: number) => land(x / WIDE + 0.5, z / DEEP + 0.5);
  const spot = (km: number, up = 0) => { const { u, v } = along(km); return at(u, v, up); };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 4000);

  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = small ? 4 : 8;
  const ground = new THREE.PlaneGeometry(WIDE, DEEP, COLUMNS - 1, ROWS - 1).rotateX(-Math.PI / 2);
  const points = ground.attributes.position;
  for (let i = 0; i < points.count; i++) points.setY(i, (metres(i % COLUMNS, Math.floor(i / COLUMNS)) - LOW) * RISE);
  ground.computeBoundingSphere();
  const air = { sun: { value: SUN }, photo: { value: photo }, haze: { value: 0.002 }, edge: { value: 0.1 } };
  scene.add(new THREE.Mesh(ground, new THREE.ShaderMaterial({
    uniforms: air,
    vertexShader: "varying vec2 at; varying vec3 p; void main(){ at=uv; p=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }",
    // Far away and at the edges of the map, the land goes into the evening haze.
    fragmentShader: `varying vec2 at; varying vec3 p; uniform sampler2D photo; uniform float haze, edge; ${SKY}
      float dice(vec2 q){ q=fract(q*vec2(.1031,.1030)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x*97.); }
      float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(dice(i),dice(i+vec2(1,0)),f.x),mix(dice(i+vec2(0,1)),dice(i+1.),f.x),f.y); }
      void main(){ vec3 way=p-cameraPosition; float far=length(way)*haze;
        vec2 rim=min(at,1.-at)*vec2(1.,.564);
        float mist=1.-exp(-far*far)*smoothstep(0.,edge,min(rim.x,rim.y)-.004);
        vec3 land=texture2D(photo,at).rgb;
        // Less yellow and more contrast than from space, and some grain where the picture runs out of detail.
        land=pow(land,vec3(1.3))*vec3(.76,.62,.68)+vec3(.010,.008,.024);
        land.g-=max(0.,land.r-land.b)*.11;
        float near=smoothstep(170.,20.,length(way));
        if(near>0.) land*=1.+(noise(p.xz*1.1)*.5+noise(p.xz*2.7+p.y)*.3+noise(p.xz*6.1)*.2-.5)*.75*near;
        gl_FragColor=vec4(mix(land,sky(normalize(way)),mist),1.); }`,
  })));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sun: air.sun },
    vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 v; ${SKY} void main(){ gl_FragColor=vec4(sky(normalize(v)),1.); }`,
  }));
  dome.renderOrder = -2;
  scene.add(dome);
  scene.add(new THREE.HemisphereLight("#b9a6e6", "#8a5a5a", 1.7));
  const sun = new THREE.DirectionalLight("#ffb488", 3.2);
  sun.position.copy(SUN);
  scene.add(sun);

  // The path: dashes for what's ahead, and a bright line for what has been walked.
  const line = new LineGeometry();
  // From the far end, so what has been walked can be left off it.
  line.setPositions(ROUTE.toReversed().flatMap(({ u, v }) => at(u, v, 1.3).toArray()));
  const ahead = new LineMaterial({ color: "#fff", transparent: true, opacity: 0.8, dashed: true, dashSize: 5, gapSize: 5 });
  const aheadLine = new Line2(line, ahead);
  aheadLine.computeLineDistances();
  const walked = new LineMaterial({ transparent: true });
  walked.color.set("#ff4d12").multiplyScalar(1.15);
  const walkedGeometry = new LineGeometry();
  walkedGeometry.setPositions(ROUTE.flatMap(({ u, v }) => at(u, v, 1.7).toArray()));
  const walkedLine = new Line2(walkedGeometry, walked);
  aheadLine.frustumCulled = walkedLine.frustumCulled = false;
  walkedLine.renderOrder = 1;
  scene.add(aheadLine, walkedLine);

  // Footprints, one for each stride of the walker.
  const path = new THREE.CurvePath<THREE.Vector3>();
  const flat = ROUTE.map(({ u, v }) => new THREE.Vector3((u - 0.5) * WIDE, 0, (v - 0.5) * DEEP));
  for (let i = 1; i < flat.length; i++) path.add(new THREE.LineCurve3(flat[i - 1], flat[i]));
  const lengths = [0, ...path.getCurveLengths()];
  const long = lengths[lengths.length - 1];
  /** How far along the drawn path a kilometre is. */
  const reach = (km: number) => {
    const next = Math.max(1, ROUTE.findIndex((p) => p.km >= Math.min(km, KM)));
    return mix(lengths[next - 1], lengths[next], clamp((km - ROUTE[next - 1].km) / (ROUTE[next].km - ROUTE[next - 1].km)));
  };
  const count = Math.floor(long / STRIDE);
  const sole = paint(64, 128, (c) => {
    c.fillStyle = "#fff";
    c.beginPath(); c.ellipse(32, 42, 21, 36, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(32, 105, 16, 19, 0, 0, 7); c.fill();
  });
  const ink = new THREE.MeshBasicMaterial({ map: sole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  ink.color.set("#ff4d12").multiplyScalar(1.5);
  const prints = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 1.7).rotateX(-Math.PI / 2), ink, count);
  prints.frustumCulled = false;
  const up = new THREE.Vector3(), way = new THREE.Vector3(), side = new THREE.Vector3(), here = new THREE.Vector3(), basis = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const t = (i * STRIDE) / long;
    path.getPointAt(t, here);
    path.getPointAt(Math.min(1, t + 6 / long), way).sub(path.getPointAt(Math.max(0, t - 6 / long), side)).normalize();
    side.set(-way.z, 0, way.x);
    here.addScaledVector(side, i % 2 ? 0.42 : -0.42);
    up.set(over(here.x - 1.5, here.z) - over(here.x + 1.5, here.z), 3, over(here.x, here.z - 1.5) - over(here.x, here.z + 1.5)).normalize();
    here.y = over(here.x, here.z) + 0.22;
    way.addScaledVector(up, -way.dot(up)).normalize();
    basis.makeBasis(side.crossVectors(way, up).normalize(), up, way.negate()).setPosition(here);
    prints.setMatrixAt(i, basis);
  }
  scene.add(prints);

  // Signs that stay the same size on screen, however far away they are.
  type Mark = { sprite: THREE.Sprite; w: number; h: number };
  const marks: Mark[] = [];
  const mark = (texture: THREE.Texture, w: number, h: number, place: THREE.Vector3, order: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: "#d9d6d2", transparent: true, depthTest: false, depthWrite: false }));
    sprite.position.copy(place);
    sprite.renderOrder = order;
    scene.add(sprite);
    const made = { sprite, w, h };
    marks.push(made);
    return made;
  };
  const font = getComputedStyle(document.body).fontFamily;
  const label = (text: string, place: THREE.Vector3) => {
    const size = 17, h = 52;
    const measure = document.createElement("canvas").getContext("2d");
    if (measure) measure.font = `600 ${size}px ${font}`;
    const w = Math.ceil((measure?.measureText(text).width ?? 100) + 26);
    const made = mark(paint(w * 3, h * 3, (c) => {
      c.scale(3, 3);
      c.fillStyle = "#fff";
      c.beginPath(); c.roundRect(0, 0, w, 32, 16); c.fill();
      c.fillRect(w / 2 - 1, 32, 2, h - 32);
      c.fillStyle = "#161412"; c.font = `600 ${size}px ${font}`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(text, w / 2, 17);
    }), w, h, place, 6);
    made.sprite.center.set(0.5, 0);
    return made.sprite;
  };
  const dot = (fill: string, rim: string) => paint(64, 64, (c) => {
    c.fillStyle = rim; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
    c.fillStyle = fill; c.beginPath(); c.arc(32, 32, 20, 0, 7); c.fill();
  });
  const names = STOPS.filter(([stop]) => stop !== "Urdukas").map(([stop, km]) => label(stop, spot(km, 2)));
  const summit = label("K2, 8,611 m", at(K2.u, K2.v, 1));
  const tent = dot("#fff", "#161412");
  const camps = Array.from({ length: 60 }, () => mark(tent, 11, 11, new THREE.Vector3(), 3).sprite);
  const me = mark(dot(ORANGE, "#fff"), 24, 24, new THREE.Vector3(), 5).sprite;
  let pitched = -1;
  const pitch = () => {
    if (pitched === journey.trek.steps) return;
    pitched = journey.trek.steps;
    const { camps: stops } = plan(pitched);
    camps.forEach((sprite, i) => {
      sprite.visible = i < stops.length;
      if (sprite.visible) sprite.position.copy(spot(stops[i], 1.5));
    });
  };

  const { body, walk } = hiker();
  scene.add(body);
  await renderer.compileAsync(scene, camera);

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), far = new THREE.Vector3(), centre = new THREE.Vector3(), before = new THREE.Vector3(), after = new THREE.Vector3(), depth = new THREE.Vector3();
  let last = 0, was = 0, moving = 0;

  return {
    scene, camera, shine: 0.22,
    recolour() {},
    update(view: View, { time, mouse, w, h, ratio, calm }: Moment) {
      const gap = Math.min(0.1, Math.max(0, time - last));
      last = time;
      const play = smooth(0, 1, view.play);
      const km = clamp(mix(view.go, journey.trek.km, smooth(0.35, 0.65, view.play)), 0, KM);
      const travelled = reach(km), spotNow = spot(km);
      moving = calm ? 0.6 : mix(moving, clamp(Math.abs(travelled - was) / Math.max(gap, 0.001) / 3), 1 - Math.exp(-gap * 8));
      was = travelled;
      body.position.copy(spotNow);
      before.copy(spot(Math.max(0, km - 0.5)));
      after.copy(spot(Math.min(KM, km + 0.5)));
      body.rotation.y = Math.atan2(after.x - before.x, after.z - before.z);
      // From high above, the walker is only a dot.
      body.scale.setScalar(mix(1, 0.4, play));
      body.visible = play < 0.7;
      walk(travelled / STRIDE, moving);
      prints.count = Math.min(count, Math.ceil(travelled / STRIDE));
      prints.visible = play < 0.9;
      const segment = Math.max(0, ROUTE.findIndex((p) => p.km >= km));
      walkedGeometry.instanceCount = segment;
      line.instanceCount = Math.max(1, ROUTE.length - 1 - segment);
      walked.opacity = play;
      walkedLine.visible = play > 0.02 && segment > 0;
      walked.linewidth = 6 * ratio;
      ahead.linewidth = mix(2, 3, play) * ratio;
      pitch();

      // Behind the walker, or high up in the south, where the whole way can be seen. On a tall screen that's from the west.
      const tall = 1 - smooth(0.75, 1.15, w / h);
      centre.copy(spotNow);
      eye.set(...view.eye).add(centre);
      look.set(...view.look).add(centre);
      eye.y = Math.max(eye.y, over(eye.x, eye.z) + 7);
      // Further back on a squarer screen, so both ends of the walk still fit.
      const back = Math.max(1, 1.6 / (w / h));
      far.set(mix(-20, -800, tall), mix(500 * back, 740, tall), mix(590 * back, 250, tall));
      eye.lerp(far, play);
      far.set(mix(-45, -30, tall), 0, 10);
      look.lerp(far, play);
      eye.x += mouse.x * mix(3, 26, play);
      eye.y -= mouse.y * mix(1.5, 16, play);
      camera.position.copy(eye);
      camera.aspect = w / h;
      camera.fov = mix(view.fov + tall * 12, mix(46, 58, tall), play);
      // Leaves room for the slider, and for the sign on a phone.
      const { hidden, sign } = foot(w, h);
      camera.setViewOffset(w, h, 0, ((hidden + sign) * 0.5 + mix(h > 500 ? 24 : 40, 46, tall)) * play, w, h);
      camera.updateProjectionMatrix();
      camera.lookAt(look);
      camera.updateMatrixWorld();
      dome.position.copy(eye);
      air.haze.value = mix(0.0026, mix(0.0007, 0.00045, tall), play);

      const near = smooth(0.6, 1, view.play);
      const size = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
      for (const { sprite, w: across, h: high } of marks) {
        const deep = -depth.copy(sprite.position).applyMatrix4(camera.matrixWorldInverse).z;
        sprite.scale.set(across * size * deep, high * size * deep, 1);
      }
      me.position.copy(spotNow).y += 2;
      me.material.opacity = near;
      me.visible = near > 0;
      // A phone has no room for the names that would sit on top of each other.
      names.forEach((name, i) => { name.material.opacity = near; name.visible = near > 0 && !(tall > 0.5 && i === 2); });
      summit.material.opacity = Math.max(near * Number(w > 1240), smooth(68, 74, view.go) * (1 - play));
      summit.visible = summit.material.opacity > 0;
      for (const camp of camps) camp.material.opacity = near;
    },
    overlay: () => [],
  };
}
