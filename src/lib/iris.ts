import { irisShader } from "./iris-shader";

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
  /** How far you can see through the pupil, 0 to 1. Needs a canvas made with `through`. */
  hole?: number;
};

const NAMES = ["uSize", "uCenter", "uShine", "uPupil", "uIris", "uOpen", "uShade", "uHole", "uDeep", "uLight", "uInner"] as const;

/** Returns null when WebGL isn't available; the CSS iris behind the canvas shows instead. */
export function createIris(canvas: HTMLCanvasElement, through = false) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: through });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }"],
    [gl.FRAGMENT_SHADER, irisShader],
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
  let quality = 1;

  return {
    /** Trades sharpness for speed. */
    lowerQuality() {
      quality = Math.max(0.4, quality * 0.8);
    },
    /** Draws one frame. Returns true while the colour is still easing to a new choice. */
    draw(f: Frame, instant = false) {
      const ratio = Math.min(devicePixelRatio || 1, 1.5) * quality;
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
      gl.uniform3fv(at.uDeep, now[0]);
      gl.uniform3fv(at.uLight, now[1]);
      gl.uniform3fv(at.uInner, now[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return moving;
    },
  };
}
