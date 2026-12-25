import * as THREE from "three";
import { foot } from "./foot";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { IRISES, irisColour } from "@/lib/iris";
import { COLS, isGap, START, type Piece } from "@/lib/puzzle";
import { carvings } from "./carve";
import { clamp, mix, smooth } from "./route";
import { onScreen, type Moment, type Place, type View } from "./place";
import { journey } from "./state";
import { paint, prado, seeded } from "./world";

/** One square. A person would come up to about a tenth of it. */
const SQUARE = 16;
const middleOf = (square: number) => new THREE.Vector3(((square % COLS) - 1.5) * SQUARE, 0, (Math.floor(square / COLS) - 2.5) * SQUARE);

/** How the board is seen while playing: a long lens, from high up. */
const PLAY_FOV = 34, PLAY_ANGLE = 1.08;

const pause = () => new Promise((done) => setTimeout(done));
const colour = (hex: string) => new THREE.Color(hex);

const NOISE = /* glsl */ `
  float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float noise(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }`;

/** Northern lights along the horizon, and a sea of cloud far below the board. */
function backdrop() {
  const uniforms = { deep: { value: colour("#000") }, light: { value: colour("#000") }, time: { value: 0 }, power: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 v; uniform vec3 deep,light; uniform float time,power; ${NOISE}
      void main(){
        vec3 d=normalize(v); vec2 way=normalize(d.xz+1e-5); float up=d.y;
        vec3 c=mix(deep*.55+vec3(.01,.014,.03),vec3(.004,.006,.014),smoothstep(-.02,.5,up));
        for(int i=0;i<3;i++){
          float n=float(i);
          float line=.05+.10*n+.10*(noise(way*(1.6+n*.7)+n*9.+time*.012)-.5)+.03*(noise(way*7.+n*5.-time*.03)-.5);
          float rise=up-line;
          float folds=noise(way*(26.+n*9.)+vec2(time*.05,n*3.)), fine=noise(way*(95.+n*20.)-time*.08);
          float veil=smoothstep(0.,.018,rise)*exp(-max(rise,0.)*(7.5-n*1.2))*(.25+.75*folds)*(.65+.35*fine);
          veil*=smoothstep(.25,.7,noise(way*1.7+n*4.+time*.01));
          c+=mix(light,mix(light,vec3(.45,.35,.95),.55),smoothstep(.05,.4,rise))*veil*(1.15-.25*n);
        }
        gl_FragColor=vec4(c*power,1.);
      }`,
  }));
  sky.renderOrder = -2;
  const sea = new THREE.Mesh(new THREE.CircleGeometry(1480, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    depthWrite: false, uniforms,
    vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: `varying vec3 w; uniform vec3 deep,light; uniform float time,power; ${NOISE}
      void main(){
        vec2 p=w.xz*.0085+vec2(time*.006,-time*.004);
        vec2 bend=vec2(fbm(p+3.),fbm(p+11.));
        float a=fbm(p+bend*1.5), lit=a-fbm(p+bend*1.5+vec2(-.09,-.05));
        float far=smoothstep(200.,1200.,length(w.xz-cameraPosition.xz));
        vec3 c=mix(deep*.10,deep*.75+light*.16,smoothstep(.28,.78,a));
        c+=light*max(lit,0.)*1.9+vec3(.9,.95,1.)*max(lit,0.)*.35;
        c=mix(c,deep*.55+vec3(.01,.014,.03),far);
        gl_FragColor=vec4(c*power,1.);
      }`,
  }));
  sea.position.y = -84;
  sea.renderOrder = -1;
  return { sky, sea, uniforms };
}

function stars() {
  const random = seeded(77);
  const spots: number[] = [], sizes: number[] = [];
  for (let i = 0; i < 1800; i++) {
    const a = random() * Math.PI * 2, up = 0.02 + random() * 0.98, flat = Math.sqrt(1 - up * up);
    spots.push(Math.cos(a) * flat * 1400, up * 1400, Math.sin(a) * flat * 1400);
    sizes.push(0.6 + random() ** 6 * 2.6);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute("size", new THREE.Float32BufferAttribute(sizes, 1));
  const uniforms = { scale: { value: 1 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: "attribute float size; uniform float scale; varying float a; void main(){ a=clamp(size,.3,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=(1.+size*1.3)*scale; }",
    fragmentShader: "varying float a; void main(){ gl_FragColor=vec4(vec3(.86,.93,1.)*a,smoothstep(.5,.1,length(gl_PointCoord-.5))*a); }" }));
  points.frustumCulled = false;
  return { points, uniforms };
}

/** Dust drifting up past the board. */
function motes(count: number) {
  const random = seeded(12);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: count * 3 }, random), 3));
  const uniforms = { time: { value: 0 }, scale: { value: 1 }, tint: { value: colour("#fff") } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time,scale; varying float a; void main(){
      vec3 p=position; float y=fract(p.y+time*(.008+.012*p.x)); vec3 q=vec3((p.x-.5)*170.+sin(time*.3+p.z*40.)*3.,mix(-50.,70.,y),(p.z-.5)*190.+cos(time*.24+p.x*40.)*3.);
      vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(scale*110.*(.4+p.x)/-m.z,scale*7.);
      a=smoothstep(0.,.15,y)*smoothstep(1.,.7,y)*smoothstep(2.,9.,-m.z)*(.5+.5*sin(time*.8+p.x*90.)); }`,
    fragmentShader: "uniform vec3 tint; varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(tint,smoothstep(.5,0.,r)*a*.55); }" }));
  points.frustumCulled = false;
  return { points, uniforms };
}

/** Pale stone with darker veins, tinted by whatever uses it. */
const veins = () => paint(512, 512, (c) => {
  const random = seeded(31);
  c.fillStyle = "#fff"; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) { const r = 20 + random() * 90, x = random() * 512, y = random() * 512; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(120,120,125,${random() * 0.09})`); g.addColorStop(1, "rgba(120,120,125,0)"); c.fillStyle = g; c.fillRect(0, 0, 512, 512); }
  for (let i = 0; i < 26; i++) {
    let x = random() * 512, y = random() * 512, a = 0.7 + (random() - 0.5) * 0.9;
    c.strokeStyle = `rgba(70,72,80,${0.1 + random() * 0.24})`; c.lineWidth = 0.6 + random() ** 3 * 3.4;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 26; k++) { a += (random() - 0.5) * 0.6; x += Math.cos(a) * 13; y += Math.sin(a) * 13; c.lineTo(x, y); }
    c.stroke();
  }
});

/** The torn rock a square still hangs on to. */
function root(square: number) {
  const g = new THREE.BoxGeometry(SQUARE, 1, SQUARE, 7, 7, 7);
  const p = g.attributes.position;
  const { x: cx, z: cz } = middleOf(square);
  const long = 15 + 13 * Math.abs(Math.sin(square * 2.7));
  for (let i = 0; i < p.count; i++) {
    const down = 0.5 - p.getY(i);
    const x = p.getX(i) + cx, z = p.getZ(i) + cz;
    const rough = Math.sin(x * 0.83 + z * 0.41) * Math.cos(z * 0.77 - x * 0.29 + down * 5) + 0.6 * Math.sin(x * 2.1 + down * 9) * Math.cos(z * 1.9);
    const taper = 1 - down ** 1.6 * 0.72 + rough * 0.09 * down;
    p.setXYZ(i, cx + p.getX(i) * taper + rough * down, -4.2 - down * long - rough * 2.4 * down, cz + p.getZ(i) * taper + rough * down);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

type Man = { id: number; piece: Piece; mesh: THREE.Mesh; body: THREE.Mesh; square: number; taken: boolean; from: THREE.Vector3; to: THREE.Vector3; begun: number; lift: number };

export async function createChess(renderer: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const scene = new THREE.Scene();
  scene.background = colour("#030407");
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3000);

  const { sky, sea, uniforms: air } = backdrop();
  const night = stars(), dust = motes(small ? 260 : 620);
  scene.add(sky, sea, night.points, dust.points);
  await pause();

  const glow = new THREE.HemisphereLight("#8fa4d8", "#888", 0.7);
  const sun = new THREE.DirectionalLight("#ffe6c4", 3.1);
  sun.position.set(-96, 78, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 4096);
  Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 10, far: 260 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.25;
  const rim = new THREE.DirectionalLight("#fff", 2.4);
  rim.position.set(80, 24, -90);
  scene.add(glow, sun, rim);

  const stone = veins();
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  const pale = new THREE.MeshPhysicalMaterial({ color: "#b9aa8e", map: stone, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  const deep = new THREE.MeshPhysicalMaterial({ color: "#223", map: stone, roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.14 });
  const rock = new THREE.MeshStandardMaterial({ color: "#3a3c42", roughness: 0.95, flatShading: true });
  const roots: THREE.BufferGeometry[] = [];
  const tiles: Record<"light" | "dark", THREE.BufferGeometry[]> = { light: [], dark: [] };
  START.forEach((_, i) => {
    if (isGap(i)) return;
    const tile = new RoundedBoxGeometry(SQUARE - 0.16, 4.6, SQUARE - 0.16, 3, 0.35);
    // Each square is cut from a different part of the stone.
    const uv = tile.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 0.6 + i * 0.37, uv.getY(k) * 0.6 + i * 0.61);
    const { x, z } = middleOf(i);
    tile.translate(x, -2.3, z);
    tiles[(Math.floor(i / COLS) + i) % 2 ? "dark" : "light"].push(tile);
    roots.push(root(i));
  });
  for (const [geometry, material] of [[tiles.light, pale], [tiles.dark, deep], [roots, rock]] as const) {
    const mesh = new THREE.Mesh(mergeGeometries([...geometry]), material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // What's left of the missing squares, still turning over in the dark.
  const random = seeded(5);
  const shards = START.flatMap((_, i) => (isGap(i) ? Array.from({ length: 5 }, () => i) : [])).map((square, n) => {
    const size = 1.2 + random() ** 2 * 3.6;
    const g = new THREE.DodecahedronGeometry(size, 0);
    g.scale(1, 0.45 + random() * 0.4, 0.7 + random() * 0.5);
    const mesh = new THREE.Mesh(g, n % 5 < 2 ? rock : n % 2 ? pale : deep);
    mesh.position.copy(middleOf(square)).add(new THREE.Vector3((random() - 0.5) * 13, -9 - random() * 30, (random() - 0.5) * 13));
    mesh.rotation.set(random() * 6, random() * 6, random() * 6);
    mesh.castShadow = false;
    scene.add(mesh);
    return { mesh, y: mesh.position.y, spin: (random() - 0.5) * 0.3, at: random() * 6 };
  });
  await pause();

  const ivory = new THREE.MeshPhysicalMaterial({ color: "#d8c6a6", roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.7 });
  const onyx = new THREE.MeshPhysicalMaterial({ color: "#0a0b0e", roughness: 0.18, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6 });
  const shapes = {} as Record<string, THREE.BufferGeometry>;
  for (const [kind, make] of Object.entries(carvings)) {
    shapes[kind] = make();
    await pause();
  }
  const tall: Record<string, number> = { p: 14, r: 15.2, b: 19.6, n: 19.4 };
  const hull = new THREE.MeshBasicMaterial({ visible: false });
  const men: Man[] = START.flatMap((piece, id) => {
    if (!piece) return [];
    const mesh = new THREE.Mesh(shapes[piece[1]], piece[0] === "w" ? ivory : onyx);
    mesh.castShadow = mesh.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.2, tall[piece[1]], 10).translate(0, tall[piece[1]] / 2, 0), hull);
    body.userData.id = id;
    mesh.add(body);
    // Hand-placed, so none of them stand quite square. The bishops' cuts all face out.
    mesh.rotation.y = piece === "wn" ? 0.5 : Math.sin(id * 5.1) * (piece[1] === "b" ? 0.4 : 0.2);
    const to = middleOf(id);
    mesh.position.copy(to);
    scene.add(mesh);
    return [{ id, piece, mesh, body, square: id, taken: false, from: to.clone(), to, begun: -9, lift: 0 }];
  });

  // Where a piece meets the board, light can't get in.
  const contact = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, depthWrite: false, opacity: 0.8,
    alphaMap: paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 30, 64, 64, 64); g.addColorStop(0, "#fff"); g.addColorStop(0.45, "#777"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }) });
  const under = men.map(() => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), contact);
    scene.add(mesh);
    return mesh;
  });

  const mark = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const column = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    alphaMap: paint(4, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#000"); g.addColorStop(1, "#bbb"); c.fillStyle = g; c.fillRect(0, 0, 4, 128); }) });
  const marks = Array.from({ length: 9 }, () => {
    const spot = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.1, 6, 56).rotateX(-Math.PI / 2), mark);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 9, 48, 1, true).translate(0, 4.5, 0), column);
    spot.add(ring, beam);
    spot.position.y = 0.1;
    spot.visible = false;
    scene.add(spot);
    return spot;
  });

  // The car from the road, to show how big everything is.
  const room = new THREE.PMREMGenerator(renderer);
  const { car, roll, night: lamps } = prado(room.fromScene(new THREE.Scene()).texture);
  lamps(0.75);
  car.position.x = 0;
  scene.add(car);

  const palette = { deep: colour("#000"), light: colour("#000"), inner: colour("#000") };
  /** Lights everything with the chosen colour. */
  const recolour = () => {
    const iris3 = IRISES[irisColour.get()];
    palette.deep.set(iris3.deep); palette.light.set(iris3.light); palette.inner.set(iris3.inner);
    air.deep.value.copy(palette.deep);
    air.light.value.copy(palette.light);
    deep.color.copy(palette.deep).multiplyScalar(1.25);
    glow.groundColor.copy(palette.light).lerp(palette.inner, 0.35);
    rim.color.copy(palette.light).lerp(colour("#fff"), 0.25);
    dust.uniforms.tint.value.copy(palette.light);
    mark.color.set(iris3.onBlack);
    column.color.set(iris3.onBlack);
    // What polished stone sees: the lights all round, and a soft light overhead.
    const around = new THREE.Scene();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      uniforms: { low: { value: palette.light }, warm: { value: palette.inner } },
      vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "varying vec3 v; uniform vec3 low,warm; void main(){ vec3 n=normalize(v); float a=atan(n.z,n.x); float wall=smoothstep(-.75,-.3,n.y)*smoothstep(.32,.0,n.y); vec3 c=mix(warm,low,smoothstep(-.6,0.,n.y))*wall*(1.1+.5*sin(a*23.)*sin(a*7.)); c+=vec3(1.,.93,.82)*4.*smoothstep(.93,.97,dot(n,normalize(vec3(-.6,.75,-.3)))); c+=vec3(.5,.6,.8)*1.4*smoothstep(.9,.96,dot(n,normalize(vec3(.7,.5,.5)))); gl_FragColor=vec4(c+.02,1.); }" }));
    around.add(shell);
    scene.environment = room.fromScene(around, 0.015).texture;
    car.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) o.material.envMap = scene.environment; });
    shell.geometry.dispose();
    shell.material.dispose();
  };
  recolour();
  scene.environmentIntensity = 0.75;
  await renderer.compileAsync(scene, camera);

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), caster = new THREE.Raycaster();
  const projected = new THREE.Vector3();
  let fitted = "", playEye: [number, number, number] = [0, 120, 60], playLook: [number, number, number] = [0, 0, 0];

  /** Finds where to stand so the whole board fits this screen. */
  const standBack = (w: number, h: number) => {
    // On a phone the address bar covers the foot of the picture, and the buttons for a finished game and the sign for the next stage go under the board.
    const { hidden, sign } = foot(w, h), under = hidden + (w > 860 ? (w / h < 1.25 ? 128 : 20) : 64 + (sign || 12));
    if (fitted === `${w} ${h} ${under}`) return;
    fitted = `${w} ${h} ${under}`;
    const probe = new THREE.PerspectiveCamera(PLAY_FOV, w / h, 0.5, 3000);
    const corners = [-32, 32].flatMap((x) => [new THREE.Vector3(x, 14, -46), new THREE.Vector3(x, 0, 49)]);
    let far = 150, z = 0;
    for (let i = 0; i < 40; i++) {
      probe.position.set(0, Math.sin(PLAY_ANGLE) * far, z + Math.cos(PLAY_ANGLE) * far);
      probe.lookAt(0, 0, z);
      probe.updateMatrixWorld();
      const seen = corners.map((c) => projected.copy(c).project(probe).clone());
      const top = Math.max(...seen.map((p) => p.y)), low = Math.min(...seen.map((p) => p.y)), side = Math.max(...seen.map((p) => p.x));
      const ceiling = 1 - (2 * 84) / h, floor = -1 + (2 * under) / h;
      z -= ((top + low) / 2 - (ceiling + floor) / 2) * 22;
      far *= mix(1, Math.max((top - low) / (ceiling - floor), side / 0.93), 0.6);
    }
    playEye = [0, Math.sin(PLAY_ANGLE) * far, z + Math.cos(PLAY_ANGLE) * far];
    playLook = [0, 0, z];
  };

  return {
    scene, camera, recolour,
    update(view: View, { time, mouse, w, h, ratio, calm }: Moment) {
      const { game } = journey;
      air.time.value = dust.uniforms.time.value = calm ? 0 : time;
      night.uniforms.scale.value = ratio;
      dust.uniforms.scale.value = (ratio * h) / 420;

      men.forEach((man, i) => {
        const { square, taken } = game.pieces.find((p) => p.id === man.id) ?? man;
        if (square !== man.square || taken !== man.taken) {
          man.square = square;
          man.taken = taken;
          man.from.copy(man.mesh.position);
          man.to.copy(middleOf(square));
          man.begun = calm ? -9 : time;
        }
        const { mesh } = man;
        const age = time - man.begun;
        if (taken) {
          // Knocked off the far side, once whoever took it has landed.
          const fall = Math.max(0, age - 0.42);
          mesh.visible = fall < 3;
          mesh.position.copy(man.from).add(new THREE.Vector3(Math.sin(man.id * 7) * 9 * fall, 16 * fall - 34 * fall * fall, -34 * fall));
          mesh.rotation.x = -fall * 3.4;
        } else {
          mesh.visible = true;
          mesh.rotation.x = 0;
          const t = clamp(age / 0.5);
          const ease = t * t * (3 - 2 * t);
          mesh.position.lerpVectors(man.from, man.to, ease);
          man.lift = calm ? Number(game.selected === square) * 2.6 : mix(man.lift, game.selected === square ? 2.6 + Math.sin(time * 3) * 0.35 : 0, 0.16);
          mesh.position.y = Math.max(0, mix(man.from.y, 0, ease)) + Math.sin(t * Math.PI) * (man.piece === "wn" ? 17 : 5.6) + (t < 1 ? 0 : man.lift);
        }
        const above = mesh.position.y;
        under[i].visible = !taken;
        under[i].position.set(mesh.position.x, 0.05, mesh.position.z);
        under[i].scale.setScalar(Math.max(0.01, 1 - above * 0.09));
      });
      marks.forEach((spot, i) => {
        const square = i ? game.targets[i - 1] : game.selected;
        spot.visible = square !== undefined && square !== null;
        if (square === undefined || square === null) return;
        const { x, z } = middleOf(square);
        spot.position.x = x;
        spot.position.z = z;
        spot.scale.setScalar(i && !calm ? 1 + Math.sin(time * 4 + i) * 0.04 : i ? 1 : 0.86);
      });
      shards.forEach(({ mesh, y, spin, at }) => {
        if (calm) return;
        mesh.position.y = y + Math.sin(time * 0.4 + at) * 1.4;
        mesh.rotation.y = at + time * spin;
        mesh.rotation.x = at + time * spin * 0.6;
      });

      car.position.z = view.go;
      roll(-view.go);
      lamps(0.75 * (1 - view.play));

      standBack(w, h);
      const narrow = 1 - smooth(0.7, 1.2, w / h);
      const { play } = view;
      eye.set(...view.eye).lerp(new THREE.Vector3(...playEye), play);
      look.set(...view.look).lerp(new THREE.Vector3(...playLook), play);
      const free = 1 - play;
      eye.x += mouse.x * mix(0.8, 5, play);
      eye.y -= mouse.y * 0.8 * free;
      camera.position.copy(eye);
      camera.fov = mix(view.fov + narrow * 16, PLAY_FOV, play);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.lookAt(look);
      camera.updateMatrixWorld();
      sky.position.copy(eye);
      air.power.value = mix(1.15, 0.8, play);
    },
    /** Lays a flat element, `width` pixels across, exactly over the board. */
    overlay(width, _height, w, h) {
      const size = (SQUARE * COLS) / width;
      return onScreen(camera, new THREE.Matrix4().set(size, 0, 0, -SQUARE * 2, 0, 0, 1, 0, 0, size, 0, -SQUARE * 3, 0, 0, 0, 1), w, h);
    },
    /** The square of whichever piece is under a point on the screen. */
    pick(x: number, y: number) {
      caster.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
      const [hit] = caster.intersectObjects(men.filter((m) => !m.taken).map((m) => m.body), false);
      return hit ? (men.find((m) => m.id === hit.object.userData.id)?.square ?? null) : null;
    },
  };
}


