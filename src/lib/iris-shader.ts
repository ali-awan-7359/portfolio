// A procedural human iris. Everything is computed per pixel: there is no image.
export const irisShader = /* glsl */ `
precision highp float;
uniform vec2 uSize, uCenter, uShine;
uniform float uPupil, uIris, uOpen, uShade, uHole;
uniform vec3 uDeep, uLight, uInner;

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, vec3(p.y, p.z, p.x) + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z);
}
vec2 turn(vec2 d, float a) {
  float c = cos(a), s = sin(a);
  return vec2(d.x * c - d.y * s, d.x * s + d.y * c);
}
float ridge(float n) { return 1.0 - abs(n * 2.0 - 1.0); }

// Radial strands: fine around the circle, stretched along the radius, gently wavy.
float strands(vec2 dir, float t) {
  vec2 d = turn(dir, (noise(vec3(dir * 6.0 + 20.0, t * 2.6)) - 0.5) * 0.085 + (noise(vec3(dir * 15.0 + 40.0, t * 6.0)) - 0.5) * 0.03);
  float a = ridge(noise(vec3(d * 17.0 + 60.37, t * 1.6)));
  float b = ridge(noise(vec3(d * 46.0 + 80.43, t * 2.8 + 7.0)));
  float c = ridge(noise(vec3(d * 115.0 + 130.41, t * 4.0 + 3.0)));
  return a * a * 0.36 + b * b * 0.38 + c * c * 0.26;
}

void main() {
  vec2 p = gl_FragCoord.xy - uCenter;
  float r = max(length(p), 0.001);
  vec2 dir = p / r;
  float pupil = uPupil * (1.0 + 0.02 * (noise(vec3(dir * 5.0, 2.0)) - 0.5));
  // Most of the zoom is plain black, so leave early.
  float solid = 1.0 - uHole * mix(1.0, 0.45, uShade * smoothstep(0.55, 1.0, r / pupil));
  float up = gl_FragCoord.y / uSize.y;
  // Eyelids: two arcs that meet in the middle.
  float x = gl_FragCoord.x / uSize.x * 2.0 - 1.0;
  float lids = smoothstep(0.0, 0.05, uOpen * 0.84 * (1.0 - 0.35 * x * x) - abs(up - 0.5));
  if (r < pupil * 0.98 - 2.0) { float a = mix(1.0, solid, lids); gl_FragColor = vec4(vec3(0.0196) * a, a); return; }
  float t = clamp((r - pupil) / (uIris - pupil), 0.0, 1.0);

  float f = strands(dir, t);
  float relief = f - strands(turn(dir, 0.006), t);
  float ring = 0.27 + 0.16 * (noise(vec3(dir * 5.0, 1.0)) - 0.5) + 0.05 * (noise(vec3(dir * 17.0, 4.0)) - 0.5);

  vec3 col = mix(uDeep, uLight, smoothstep(0.12, 0.78, f));
  float inner = 1.0 - smoothstep(ring - 0.10, ring + 0.16, t);
  col = mix(col, uInner * (0.35 + 1.25 * f), inner * 0.9);
  float edge = (t - ring) / 0.045;
  col += uLight * 0.42 * exp(-edge * edge) * f;

  // Crypts: the dark, petal-shaped gaps between strands.
  float gaps = smoothstep(0.60, 0.80, noise(vec3(dir * 9.0 + 30.0, t * 3.4 + 11.0)));
  col *= 1.0 - 0.75 * (1.0 - f) * gaps * smoothstep(0.18, 0.36, t);
  // Contraction furrows: faint arcs near the outside.
  col *= 1.0 - 0.16 * smoothstep(0.5, 0.75, t) * ridge(noise(vec3(dir * 2.0, t * 13.0)));
  col *= clamp(1.0 + relief * 2.2, 0.35, 1.8);

  // Light comes from the upper left and gathers on the far side.
  col *= 0.95 + 0.55 * dot(dir, vec2(0.55, -0.83));
  col *= mix(1.0, 0.10, smoothstep(0.66, 1.0, t));
  col *= 0.18 + 0.82 * smoothstep(0.0, 0.10, t);
  col = col * 1.7 / (1.0 + 0.75 * col);

  vec3 white = vec3(0.80, 0.77, 0.76) * (1.0 - 0.45 * smoothstep(1.0, 2.1, r / uIris));
  col = mix(col, white, smoothstep(uIris * 0.975, uIris * 1.05, r));
  float soft = uPupil * 0.014 + 1.0;
  float outside = smoothstep(pupil - soft, pupil + soft, r);

  // A curved, four-pane window reflected in the cornea.
  vec2 q = (p - uShine) / (uIris * 0.17);
  q = turn(q, 0.16);
  q.x *= 1.0 + q.y * 0.10;
  float pane = (1.0 - smoothstep(0.93, 1.0, abs(q.x) * 1.25)) * (1.0 - smoothstep(0.93, 1.0, abs(q.y)));
  pane *= smoothstep(0.03, 0.07, abs(q.x)) * smoothstep(0.03, 0.07, abs(q.y - 0.12));
  col = mix(col, vec3(0.93, 0.97, 1.0), pane * (0.66 + 0.22 * q.y) * outside);

  col *= mix(1.0, 0.16, uShade * smoothstep(0.62, 1.0, up));
  col += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) * 0.018;
  col = mix(vec3(0.0196) * solid, col, outside);

  col = mix(vec3(0.0196), col, lids);
  gl_FragColor = vec4(col, mix(1.0, mix(solid, 1.0, outside), lids));
}`;
