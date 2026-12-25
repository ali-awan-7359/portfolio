import { irisShader } from "./iris-shader";
import { lensShader } from "./lens-shader";

type Rgb = [number, number, number];
const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;

/** `onBlack` and `onWhite` are the page accents that go with each eye colour. */
export const IRISES = [
  { name: "Green", deep: "#12352f", light: "#8fb79a", inner: "#c4883c", onBlack: "#a5dabb", onWhite: "#1b664c" },
  { name: "Blue", deep: "#12304f", light: "#9cc4dd", inner: "#b9a27a", onBlack: "#a6d2f2", onWhite: "#1a5a94" },
  { name: "Hazel", deep: "#3a2a14", light: "#b08d4e", inner: "#a4541f", onBlack: "#e6c486", onWhite: "#80500f" },
  { name: "Brown", deep: "#1f0d06", light: "#8a4a22", inner: "#6a3010", onBlack: "#ecb08c", onWhite: "#8f4218" },
] as const;

let chosen = 0;
const listeners = new Set<() => void>();

export const irisColour = {
  get: () => chosen,
  getServer: () => 0,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  choose(index: number) {
    chosen = index;
    const root = document.documentElement.style;
    root.setProperty("--on-black", IRISES[index].onBlack);
    root.setProperty("--on-white", IRISES[index].onWhite);
    listeners.forEach((listener) => listener());
  },
};

/** All lengths are CSS pixels, with y measured down from the top. */
export type Frame = {
  x: number;
  y: number;
  pupil: number;
  iris: number;
  shineX: number;
  shineY: number;
  open: number;
  shade: number;
  /** Lens only: how far you can see through the glass, 0 to 1. */
  hole?: number;
  /** Lens only: how far the engraved ring has turned, in radians. */
  turn?: number;
};

/** How finely the picture is drawn, from sharpest to roughest, for a screen with this many pixels per CSS pixel. */
const levelsFor = (screen: number) => [Math.max(1.25, Math.min(screen, 2)), Math.min(screen, 1.5), Math.min(screen, 1.5) * 0.85];

const NAMES = ["uSize", "uCenter", "uShine", "uPupil", "uIris", "uOpen", "uShade", "uHole", "uTurn", "uDeep", "uLight", "uInner"] as const;

/** A human eye. Returns null when WebGL isn't available. */
export const createIris = (canvas: HTMLCanvasElement) => create(canvas, irisShader, false);

/** A camera lens you can see through, with these words engraved around it. In a Frame, its glass is the pupil. */
export function createLens(canvas: HTMLCanvasElement, words: string) {
  const lens = create(canvas, lensShader, true);
  const strip = document.createElement("canvas");
  strip.width = 4096;
  strip.height = 88;
  const c = strip.getContext("2d");
  if (!lens || !c) return null;
  c.fillStyle = "#fff";
  c.font = `500 43px ${getComputedStyle(canvas).fontFamily}`;
  c.letterSpacing = "9px";
  c.textAlign = "center";
  c.textBaseline = "middle";
  // Once over the top and once underneath.
  for (const x of [0, 2048, 4096]) c.fillText(words, x, 46);
  lens.engrave(strip);
  return lens;
}

function create(canvas: HTMLCanvasElement, fragment: string, through: boolean) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: through });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }"],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)]));

  const palette = (i: number) => [rgb(IRISES[i].deep), rgb(IRISES[i].light), rgb(IRISES[i].inner)];
  const now = palette(chosen);
  const levels = levelsFor(devicePixelRatio || 1);
  let ratio = levels[1];

  return {
    engrave(strip: HTMLCanvasElement) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, strip);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    /** Follows how finely the world behind is drawn. The lens is cheap, so it only gets rougher when nothing else is left. */
    setLevel(level: number) {
      ratio = levels[level === 0 ? 0 : level < 4 ? 1 : 2];
    },
    /** Draws one frame. Returns true while the colour is still easing to a new choice. */
    draw(f: Frame, instant = false) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      let moving = false;
      palette(chosen).forEach((target, i) =>
        target.forEach((value, j) => {
          const gap = value - now[i][j];
          if (instant || Math.abs(gap) < 0.003) now[i][j] = value;
          else {
            now[i][j] += gap * 0.09;
            moving = true;
          }
        }),
      );
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.uSize, w, h);
      gl.uniform2f(at.uCenter, f.x * ratio, (height - f.y) * ratio);
      gl.uniform2f(at.uShine, f.shineX * ratio, -f.shineY * ratio);
      gl.uniform1f(at.uPupil, f.pupil * ratio);
      gl.uniform1f(at.uIris, f.iris * ratio);
      gl.uniform1f(at.uOpen, f.open);
      gl.uniform1f(at.uShade, f.shade);
      gl.uniform1f(at.uHole, f.hole ?? 0);
      gl.uniform1f(at.uTurn, f.turn ?? 0);
      gl.uniform3fv(at.uDeep, now[0]);
      gl.uniform3fv(at.uLight, now[1]);
      gl.uniform3fv(at.uInner, now[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return moving;
    },
  };
}
