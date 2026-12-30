import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { IRISES, irisColour } from "@/lib/iris";
import { book, ends, menAfter, type Move } from "@/lib/book";
import { carvings, royals } from "./carve";
import { foot } from "./foot";
import type { Moment, Place, View } from "./place";
import { clamp, mix, noise, smooth } from "./route";
import { journey } from "./state";
import { leaves, paint, petals, seeded } from "./world";

/** One square, the size the pieces are carved for. */
const SQUARE = 16;
const middleOf = (square: number) => new THREE.Vector3(((square % 8) - 3.5) * SQUARE, 0, (Math.floor(square / 8) - 3.5) * SQUARE);
/** Where the tree stands, how tall its trunk is, and how high the lake comes. */
const TREE = new THREE.Vector3(0, -2, -146), TRUNK = 36, LAKE = -7;
/** How long a branch is, by how many moves in it is. */
const LONG = [0, 34, 27, 22, 18, 15, 12, 10, 8];
/** How the board is seen while playing. */
const PLAY_FOV = 46, PLAY_ANGLE = 0.64;

const pause = () => new Promise((done) => setTimeout(done));
const colour = (hex: string) => new THREE.Color(hex);

type Branch = { move: Move; parent: number; ply: number; from: THREE.Vector3; to: THREE.Vector3; thick: number };

/** Lays out the opening book as a tree. Moves with more to follow get thicker branches that keep straighter. */
function grow() {
  const random = seeded(64);
  const sizes = new Map<Move, number>();
  const size = (move: Move): number => {
    const all = move[3].reduce((sum, next) => sum + size(next), 0) || 1;
    sizes.set(move, all);
    return all;
  };
  book.forEach(size);
  const branches: Branch[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const spread = (moves: Move[], parent: number, ply: number, from: THREE.Vector3, along: THREE.Vector3) => {
    const begin = random() * Math.PI * 2;
    [...moves].sort((a, b) => (sizes.get(b) ?? 0) - (sizes.get(a) ?? 0)).forEach((move, i) => {
      const share = i / Math.max(1, moves.length - 1);
      const lean = ply === 1 ? 0.42 + 0.95 * share : (moves.length === 1 ? 0.16 : i ? 0.5 + 0.35 * share : 0.26) + random() * 0.12;
      const round = begin + i * 2.4;
      const way = new THREE.Vector3(Math.sin(lean) * Math.cos(round), Math.cos(lean), Math.sin(lean) * Math.sin(round))
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, along));
      way.y += 0.1;
      way.normalize();
      const to = from.clone().addScaledVector(way, LONG[Math.min(ply, 8)] * (0.8 + random() * 0.4));
      const at = branches.push({ move, parent, ply, from, to, thick: 0.16 + Math.sqrt(sizes.get(move) ?? 1) * 0.16 }) - 1;
      spread(move[3], at, ply + 1, to, way);
    });
  };
  spread(book, -1, 1, new THREE.Vector3(0, TRUNK, 0), up);
  return branches;
}

type Shared = Record<"grown" | "accent" | "heed", THREE.IUniform>;

/**
 * Makes a material grow with the tree. Each instance has `ply`, when it appears, and `lit`: how much of the light it
 * gets, and whether it's part of the opening being played.
 */
function growing<M extends THREE.Material>(material: M, shared: Shared, blossom: boolean) {
  material.onBeforeCompile = ((before) => (shader: THREE.WebGLProgramParametersWithUniforms, renderer: THREE.WebGLRenderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float ply; attribute vec2 lit; uniform float grown,heed; varying vec2 vLit;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvLit=vec2(mix(1.,lit.x,heed),lit.y*heed); ${blossom
        ? "transformed*=smoothstep(ply+.6,ply+1.7,grown);"
        : "float out_=clamp(grown-ply,0.,1.); transformed.y*=out_; transformed.xz*=smoothstep(0.,.05,out_)*mix(.35,1.,smoothstep(0.,2.5,grown-ply))*max(1.+vLit.y*.35,vLit.y*1.1/length(instanceMatrix[0].xyz));"}`)
      // The opening being played is drawn a little nearer, so its neighbours don't hide it. Its reflection isn't.
      .replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z-=vLit.y*.004*gl_Position.w*step(0.,modelMatrix[1][1]);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 accent; varying vec2 vLit;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=mix(.2,1.,vLit.x);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${blossom ? "totalEmissiveRadiance+=diffuseColor.rgb*.24*vLit.x;" : "diffuseColor.rgb*=1.-vLit.y; totalEmissiveRadiance+=accent*vLit.y;"}`);
  })(material.onBeforeCompile);
  material.customProgramCacheKey = () => `growing ${blossom}`;
  return material;
}

/** A spray of blossom: cards that cross, lit as one soft ball. */
function spray() {
  const cards = [0, 1, 2].map((i) => new THREE.PlaneGeometry(1, 1).rotateX(i * 0.9 - 0.6).rotateY(i * 1.05));
  const g = mergeGeometries(cards);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).setY(p.getY(i) + 0.5).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  return g;
}

/** Dusk, the same above the lake as below it, so the water has something to reflect. */
const dusk = () => new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: /* glsl */ `varying vec3 v;
    float hash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    void main(){ vec3 d=normalize(v); float up=abs(d.y);
      vec3 c=mix(vec3(.60,.20,.24),vec3(.22,.10,.27),smoothstep(0.,.16,up));
      c=mix(c,vec3(.045,.04,.13),smoothstep(.1,.42,up));
      c=mix(c,vec3(.012,.016,.05),smoothstep(.4,.95,up));
      c+=vec3(.75,.26,.20)*pow(max(dot(d,normalize(vec3(-.45,.0,-1.))),0.),9.)*exp(-up*9.);
      vec3 q=d*230., i=floor(q); float r=hash(i);
      c+=vec3(.8,.85,1.)*step(.997,r)*smoothstep(.45,.05,length(fract(q)-.5))*smoothstep(.12,.5,up)*step(0.,d.y);
      gl_FragColor=vec4(c,1.); }`,
}));

/** Petals coming down over the board. */
function falling(count: number) {
  const random = seeded(23);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: count * 3 }, random), 3));
  const uniforms = { time: { value: 0 }, scale: { value: 1 }, shown: { value: 0 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform float time,scale; varying float a; varying float turn; void main(){
      float y=fract(position.y-time*(.018+.014*position.x)); turn=time*(1.+position.x)+position.z*40.;
      vec3 q=vec3((position.x-.5)*250.+sin(time*.5+position.z*30.)*9.,mix(${LAKE.toFixed(1)},130.,y),mix(-220.,80.,position.z)+cos(time*.4+position.x*30.)*7.);
      vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(scale*1.5/-m.z,scale*.035);
      a=smoothstep(0.,.06,y)*smoothstep(1.,.8,y)*smoothstep(4.,16.,-m.z); }`,
    fragmentShader: `uniform float shown; varying float a; varying float turn; void main(){ vec2 p=gl_PointCoord-.5; float s=sin(turn),c=cos(turn); p=mat2(c,-s,s,c)*p; p.y*=1.6+.8*sin(turn*1.7);
      gl_FragColor=vec4(vec3(.95,.62,.72),smoothstep(.45,.36,length(p))*a*shown*.9); }` }));
  points.frustumCulled = false;
  return { points, uniforms };
}

export async function createOpenings(renderer: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3000);
  const sky = dusk();
  sky.renderOrder = -2;
  scene.add(sky);
  const room = new THREE.PMREMGenerator(renderer);
  const around = new THREE.Scene();
  around.add(dusk());
  scene.environment = room.fromScene(around, 0.02, 0.5, 2000).texture;
  room.dispose();

  const sun = new THREE.DirectionalLight("#ffd9cf", 3.4);
  sun.position.set(-150, 150, 60);
  sun.target.position.set(0, 20, -50);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 140, bottom: -140, near: 10, far: 460 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.5;
  scene.add(new THREE.HemisphereLight("#a893d6", "#6e3f55", 1.5), sun, sun.target);

  // The board, standing in the shallows.
  const grain = paint(256, 256, (c) => {
    const random = seeded(9);
    c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++) {
      const y = random() * 256, bend = (random() - 0.5) * 22;
      c.strokeStyle = `rgba(60,30,30,${0.04 + random() * 0.13})`; c.lineWidth = 0.5 + random() * 2;
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(80, y + bend, 170, y - bend, 256, y); c.stroke();
    }
  });
  const wood = (hex: string) => new THREE.MeshPhysicalMaterial({ color: hex, map: grain, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const tiles: THREE.BufferGeometry[][] = [[], []];
  for (let i = 0; i < 64; i++) {
    const { x, z } = middleOf(i);
    tiles[(Math.floor(i / 8) + i) % 2].push(new THREE.BoxGeometry(SQUARE - 0.12, 2, SQUARE - 0.12).translate(x, -1, z));
  }
  const pale = wood("#d9bfae"), dark = wood("#6a3140"), frame = wood("#2b1620");
  const slab = new THREE.BoxGeometry(SQUARE * 8 + 9, 12, SQUARE * 8 + 9).translate(0, -6.8, 0);
  for (const [geometry, material] of [[mergeGeometries(tiles[0]), pale], [mergeGeometries(tiles[1]), dark], [slab, frame]] as const) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  await pause();

  const white = new THREE.MeshPhysicalMaterial({ color: "#efdccb", roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const black = new THREE.MeshPhysicalMaterial({ color: "#1b1119", roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.8 });
  const shapes = {} as Record<string, THREE.BufferGeometry>;
  for (const [kind, make] of Object.entries({ ...carvings, ...royals })) {
    shapes[kind] = make();
    await pause();
  }
  const men = menAfter([]).map(({ id, piece, square }) => {
    const mine = piece === piece.toUpperCase();
    const mesh = new THREE.Mesh(shapes[piece.toLowerCase()], mine ? white : black);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.rotation.y = (mine ? 0 : Math.PI) + Math.sin(id * 5.1) * 0.1;
    const to = middleOf(square);
    mesh.position.copy(to);
    scene.add(mesh);
    return { id, mesh, hops: piece.toLowerCase() === "n", square, taken: false, from: to.clone(), to, begun: -9 };
  });
  const mark = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
  const marks = [0, 1].map(() => {
    const spot = new THREE.Mesh(new THREE.PlaneGeometry(SQUARE - 0.2, SQUARE - 0.2).rotateX(-Math.PI / 2), mark);
    spot.visible = false;
    spot.position.y = 0.06;
    scene.add(spot);
    return spot;
  });

  // The tree. Everything in it is drawn twice, the second time upside down under the water.
  const branches = grow();
  const shared: Shared = { grown: { value: 0 }, heed: { value: 0 }, accent: { value: colour("#fff") } };
  const tree = new THREE.Group();
  tree.position.copy(TREE);
  const bark = new THREE.MeshStandardMaterial({ color: "#6b4450", roughness: 0.85 });
  const limbs = [
    new THREE.LatheGeometry([[13, 0], [8.6, 3], [6.6, 9], [5.6, 20], [5.2, 30], [4.9, TRUNK], [0, TRUNK + 3]].map(([r, y]) => new THREE.Vector2(r, y)), 14),
    ...[0.4, 1.5, 2.7, 3.9, 5.2].map((a) => new THREE.ConeGeometry(2.6, 24, 8).rotateZ(-1.33).translate(13, 1.4, 0).rotateY(a)),
  ];
  const trunk = new THREE.Mesh(mergeGeometries(limbs.map((g) => (g.index ? g.toNonIndexed() : g))), bark);
  trunk.castShadow = trunk.receiveShadow = true;
  // A small island, with fallen petals under the branches.
  const land = new THREE.PlaneGeometry(124, 124, 110, 110).rotateX(-Math.PI / 2);
  const spots = land.attributes.position, tint: number[] = [];
  const grass = [colour("#3c4a30"), colour("#596343")], petal = colour("#e39ab5"), tone = new THREE.Color();
  const scattered = seeded(17);
  for (let i = 0; i < spots.count; i++) {
    const x = spots.getX(i), z = spots.getZ(i), far = Math.hypot(x, z), a = Math.atan2(z, x);
    const edge = 45 + Math.sin(a * 3 + 1) * 5 + Math.sin(a * 5 + 4) * 3 + Math.sin(a * 11) * 1.2;
    const bumps = noise(x * 0.12 + 9, z * 0.12) * 3 + noise(x * 0.5, z * 0.5 + 4) * 0.9;
    spots.setY(i, mix(-15, 2.2 + bumps * 0.9, smooth(1.12, 0.35, far / edge)) - 1);
    tone.copy(grass[0]).lerp(grass[1], noise(x * 0.3, z * 0.3 + 20));
    if (scattered() < 0.5 * smooth(edge, 8, far)) tone.lerp(petal, 0.75);
    tint.push(tone.r, tone.g, tone.b);
  }
  land.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  land.computeVertexNormals();
  // Whatever is under water would stick out of the reflection.
  const faces = [...(land.index?.array ?? [])], dry: number[] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const face = faces.slice(i, i + 3);
    if (face.some((at) => spots.getY(at) + TREE.y > LAKE)) dry.push(...face);
  }
  land.setIndex(dry);
  const isle = new THREE.Mesh(land, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  isle.receiveShadow = true;
  tree.add(trunk, isle);

  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
  const twig = new THREE.CylinderGeometry(0.72, 1, 1, 6, 1).translate(0, 0.5, 0);
  const wands = new THREE.InstancedMesh(twig, growing(bark.clone(), shared, false), branches.length);
  const depth = growing(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), shared, false);
  wands.customDepthMaterial = depth;
  branches.forEach(({ from, to, thick }, i) => {
    way.subVectors(to, from);
    dummy.position.copy(from);
    dummy.quaternion.setFromUnitVectors(up, way.clone().normalize());
    dummy.scale.set(thick, way.length() + thick * 0.4, thick);
    dummy.updateMatrix();
    wands.setMatrixAt(i, dummy.matrix);
  });
  // Blossom where a line ends, and on the way there too where there's room for it.
  const random = seeded(41);
  const buds = branches.flatMap(({ move, ply }, i) => (!move[3].length ? (small ? [i] : [i, i]) : ply > 4 && !small ? [i] : []));
  const pink = petals(["#f2a7c3", "#ea8fb2", "#fbd0de", "#ffe6ee"], 5);
  const blooms = new THREE.InstancedMesh(spray(), growing(leaves(pink), shared, true), buds.length);
  buds.forEach((at, i) => {
    const { from, to, ply } = branches[at];
    dummy.position.lerpVectors(from, to, i && buds[i - 1] === at ? 0.45 : 1);
    dummy.rotation.set(random() * 6, random() * 6, random() * 6);
    dummy.scale.setScalar((small ? 11 : 8.4) * (0.75 + random() * 0.6) * (ply < 4 ? 1.25 : 1));
    dummy.updateMatrix();
    blooms.setMatrixAt(i, dummy.matrix);
  });
  const owners = [branches.map((_, i) => i), buds];
  const lights = [wands, blooms].map((mesh, k) => {
    mesh.geometry.setAttribute("ply", new THREE.InstancedBufferAttribute(Float32Array.from(owners[k], (i) => branches[i].ply), 1));
    const lit = new THREE.InstancedBufferAttribute(new Float32Array(owners[k].length * 2), 2);
    owners[k].forEach((_, i) => lit.setXY(i, 1, 0));
    mesh.geometry.setAttribute("lit", lit);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    return lit;
  });
  // Without its own, the shade of each blossom would be a square.
  const shade = growing(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: pink, alphaTest: 0.42 }), shared, true);
  blooms.customDepthMaterial = shade;
  tree.add(wands, blooms);
  scene.add(tree);
  const below = tree.clone();
  below.scale.y = -1;
  below.position.y = 2 * LAKE - TREE.y;
  below.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  scene.add(below);
  await pause();

  const ripple = { value: 0 };
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1450, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: ripple },
    vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: /* glsl */ `varying vec3 w; uniform float time;
      float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float noise(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
      void main(){ vec3 d=normalize(cameraPosition-w); float far=length(cameraPosition.xz-w.xz);
        float waves=noise(w.xz*vec2(.05,.22)+vec2(time*.12,time*.3))*.6+noise(w.xz*vec2(.13,.6)-vec2(time*.2,time*.25))*.4;
        float glance=pow(1.-max(d.y,0.),3.);
        float a=mix(.86,.3,glance)+(waves-.5)*.34*smoothstep(900.,60.,far);
        vec3 c=mix(vec3(.022,.018,.055),vec3(.34,.13,.2),smoothstep(.62,.9,waves)*glance*.7);
        gl_FragColor=vec4(c,clamp(a,0.,1.)*smoothstep(1450.,500.,far)); }`,
  }));
  lake.position.y = LAKE;
  lake.renderOrder = 1;
  scene.add(lake);
  const fall = falling(small ? 130 : 300);
  fall.points.renderOrder = 2;
  scene.add(fall.points);

  const recolour = () => {
    const iris = IRISES[irisColour.get()];
    shared.accent.value.set(iris.onBlack).multiplyScalar(0.85);
    mark.color.set(iris.onBlack);
  };
  recolour();
  await renderer.compileAsync(scene, camera);

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), seen = new THREE.Vector3();
  const playEye = new THREE.Vector3(0, 130, 180), slide = { x: 0, y: 0 };
  let fitted = "";
  /** Finds where to stand so that the board and the tree fit the part of the screen the words leave free. */
  const standBack = (w: number, h: number) => {
    const { hidden, sign } = foot(w, h), wide = w > 860;
    const key = `${w} ${h} ${hidden} ${sign}`;
    if (key === fitted) return;
    fitted = key;
    const room = wide
      ? { left: Math.max(20, w / 2 - 580) + 390, right: w - 24, top: 76, foot: h - (sign || 108) - 20 }
      : { left: 8, right: w - 8, top: 64, foot: h - hidden - sign - 250 };
    const probe = new THREE.PerspectiveCamera(PLAY_FOV, w / h, 0.5, 3000);
    const corners = [-68, 68].flatMap((x) => [new THREE.Vector3(x, 20, -68), new THREE.Vector3(x, -3, 68)])
      .concat([-46, 46].map((x) => new THREE.Vector3(x, 108, TREE.z)));
    let away = 240, box = { left: 0, right: 0, top: 0, foot: 0 };
    for (let i = 0; i < 40; i++) {
      probe.position.set(0, Math.sin(PLAY_ANGLE) * away, Math.cos(PLAY_ANGLE) * away);
      probe.lookAt(0, 0, 0);
      probe.updateMatrixWorld();
      const xs: number[] = [], ys: number[] = [];
      for (const corner of corners) {
        seen.copy(corner).project(probe);
        xs.push((seen.x * 0.5 + 0.5) * w);
        ys.push((0.5 - seen.y * 0.5) * h);
      }
      box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), foot: Math.max(...ys) };
      away *= mix(1, Math.max((box.right - box.left) / (room.right - room.left), (box.foot - box.top) / (room.foot - room.top)), 0.6);
    }
    playEye.copy(probe.position);
    slide.x = (room.left + room.right - box.left - box.right) / 2;
    slide.y = (room.top + room.foot - box.top - box.foot) / 2;
  };

  let shown: Move[] | null = null, settled = true;
  const goals = owners.map((list) => new Float32Array(list.length * 2));
  /** Works out which branches the opening being played has kept. */
  const follow = (played: Move[]) => {
    const last = played.at(-1);
    const part = branches.map(() => (last ? 0 : 1)), path = branches.map(() => 0);
    branches.forEach(({ move, parent }, i) => {
      if (played.includes(move)) path[i] = 1;
      if (last && (move === last || (parent >= 0 && part[parent] && branches[parent].move !== last && !played.includes(branches[parent].move)) || (parent >= 0 && branches[parent].move === last))) part[i] = 1;
      if (path[i]) part[i] = 1;
    });
    owners.forEach((list, k) => list.forEach((at, i) => {
      goals[k][i * 2] = part[at];
      goals[k][i * 2 + 1] = path[at];
    }));
    settled = false;
  };

  let before = 0;
  return {
    scene, camera, recolour, shine: 0.3,
    update(view: View, { time, mouse, w, h, ratio, calm }: Moment) {
      const gap = clamp(time - before, 0, 0.1);
      before = time;
      if (journey.book !== shown) {
        shown = journey.book;
        follow(shown);
        const now = menAfter(shown);
        men.forEach((man) => {
          const { square, taken } = now[man.id];
          if (square === man.square && taken === man.taken) return;
          man.square = square;
          man.taken = taken;
          man.from.copy(man.mesh.position);
          man.to.copy(middleOf(square));
          man.begun = calm ? -9 : time;
          // A piece that comes back is set down again.
          if (!man.mesh.visible && !taken) man.from.copy(man.to).setY(30);
        });
        const last = shown.at(-1);
        marks.forEach((spot, i) => {
          spot.visible = !!last;
          if (last) spot.position.copy(middleOf(ends(last)[i])).setY(0.06);
        });
      }
      for (const man of men) {
        const { mesh } = man, age = time - man.begun;
        const t = clamp(age / 0.5), ease = t * t * (3 - 2 * t);
        if (man.taken) {
          // It sinks into the board once whoever took it has landed.
          const gone = clamp((age - 0.35) / 0.3);
          mesh.visible = gone < 1;
          mesh.scale.setScalar(Math.max(0.01, 1 - gone));
        } else {
          mesh.visible = true;
          mesh.scale.setScalar(1);
          mesh.position.lerpVectors(man.from, man.to, ease);
          mesh.position.y += Math.sin(t * Math.PI) * (man.hops ? 22 : 6);
        }
      }
      if (!settled) {
        settled = true;
        const near = calm ? 1 : 1 - Math.exp(-gap * 5);
        lights.forEach((lit, k) => {
          const now = lit.array as Float32Array, goal = goals[k];
          for (let i = 0; i < now.length; i++) {
            now[i] += (goal[i] - now[i]) * near;
            if (Math.abs(goal[i] - now[i]) > 0.004) settled = false;
          }
          lit.needsUpdate = true;
        });
      }

      shared.heed.value = view.play;
      shared.grown.value = calm ? 9.5 : view.go;
      ripple.value = fall.uniforms.time.value = calm ? 0 : time;
      fall.uniforms.scale.value = ratio * h;
      fall.uniforms.shown.value = smooth(6, 9, shared.grown.value);

      standBack(w, h);
      const { play } = view;
      const narrow = 1 - smooth(0.7, 1.2, w / h);
      eye.set(...view.eye).lerp(playEye, play);
      look.set(...view.look).lerp(new THREE.Vector3(), play);
      eye.x += mouse.x * mix(3, 7, play);
      eye.y -= mouse.y * 2;
      camera.position.copy(eye);
      camera.fov = mix(view.fov + narrow * 16, PLAY_FOV, play);
      camera.aspect = w / h;
      camera.setViewOffset(w, h, -slide.x * play, -slide.y * play, w, h);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      sky.position.set(eye.x, LAKE, eye.z);
    },
    /** Nothing flat is laid over this world. */
    overlay: () => new THREE.Matrix4().elements,
  };
}
