// A camera lens, worked out per pixel: glass, an engraved ring, turned metal and nine shutter blades.
export const lensShader = /* glsl */ `
precision highp float;
uniform vec2 uSize, uCenter, uShine;
uniform float uPupil, uOpen, uShade, uHole, uTurn;
uniform vec3 uDeep, uLight;
uniform sampler2D uWords;

const float TAU = 6.2831853;
const vec3 NIGHT = vec3(0.0196);
const vec3 VIOLET = vec3(0.42, 0.30, 0.95);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float band(float a, float b, float x, float soft) { return smoothstep(a - soft, a + soft, x) * (1.0 - smoothstep(b - soft, b + soft, x)); }
float arc(float angle, float middle, float width) {
  float d = abs(mod(angle - middle + TAU * 0.5, TAU) - TAU * 0.5);
  return 1.0 - smoothstep(width * 0.55, width, d);
}

void main() {
  vec2 p = gl_FragCoord.xy - uCenter;
  float r = max(length(p), 0.001);
  vec2 dir = p / r;
  float t = r / uPupil;
  float px = 0.8 / uPupil;
  float solid = 1.0 - uHole * mix(1.0, 0.45, uShade * smoothstep(0.55, 1.0, t));
  // With the shutter open, the middle of the glass is clear, so leave early.
  if (t < 0.78 && uOpen > 0.999) { gl_FragColor = vec4(NIGHT * solid, solid); return; }
  float angle = atan(p.y, p.x);
  float up = gl_FragCoord.y / uSize.y;

  // Turned metal catches the light in soft wedges that stay put while the ring turns.
  float sheen = pow(abs(dot(dir, normalize(vec2(-0.62, 0.78)))), 14.0) + 0.55 * pow(abs(dot(dir, normalize(vec2(0.93, 0.36)))), 22.0);
  float grain = hash(vec2(floor(r * 0.8), 3.0)) - 0.5;

  // The body, then each ring over it, from the outside in.
  vec3 col = mix(vec3(0.050, 0.053, 0.058), vec3(0.016), smoothstep(1.55, 2.9, t)) + (hash(floor(gl_FragCoord.xy * 0.7)) - 0.5) * 0.012;
  col *= 0.35 + 0.65 * smoothstep(1.60, 1.78, t);

  float barrel = band(1.33, 1.60, t, px);
  vec3 metal = vec3(0.058, 0.061, 0.067) * (1.0 + grain * 0.22) + vec3(0.30, 0.32, 0.35) * sheen * (0.75 + grain * 0.3);
  metal *= 0.65 + 0.35 * smoothstep(1.60, 1.52, t);
  col = mix(col, metal, barrel);
  col += vec3(0.34, 0.36, 0.38) * band(1.594, 1.60, t, px) * (0.25 + sheen);

  // The coloured line every good lens has.
  col = mix(col, uLight * (0.72 + 0.6 * sheen), band(1.312, 1.326, t, px));

  float plate = band(1.125, 1.306, t, px);
  col = mix(col, vec3(0.022, 0.023, 0.026) * (1.0 + grain * 0.25) + vec3(0.16, 0.17, 0.19) * sheen, plate);
  float around = fract(0.25 - (angle - uTurn) / TAU);
  float words = texture2D(uWords, vec2(around, (t - 1.133) / 0.165)).r * step(1.133, t) * step(t, 1.298);
  col = mix(col, vec3(0.90, 0.92, 0.92), words * plate);

  // The stepped wall down to the glass, picking up the colour of its coating.
  float wall = band(1.022, 1.125, t, px);
  float steps = fract((t - 1.022) / 0.0172);
  vec3 stepped = vec3(0.012) + vec3(0.075, 0.08, 0.09) * smoothstep(0.72, 0.98, steps) * (0.35 + 1.6 * sheen);
  stepped += uLight * 0.20 * arc(angle, 5.35, 1.1) * (1.0 - steps) + VIOLET * 0.16 * arc(angle, 2.5, 0.9) * (1.0 - steps);
  col = mix(col, stepped, wall);
  col = mix(col, vec3(0.13, 0.14, 0.15) + vec3(0.75) * sheen, band(1.0, 1.022, t, px));

  // Through the glass you see the valley, under reflections that hug the edge and leave the words alone.
  vec2 slide = uShine / uPupil;
  float near = length(p / uPupil - slide * 0.05);
  float far = length(p / uPupil + slide * 0.09);
  vec3 shine = uLight * 0.50 * band(0.90, 0.965, near, 0.022) * arc(angle, 5.3, 1.25);
  shine += VIOLET * 0.42 * band(0.86, 0.93, far, 0.025) * arc(angle, 5.0, 0.8);
  shine += VIOLET * 0.30 * band(0.93, 0.985, far, 0.015) * arc(angle, 1.0, 0.9);
  shine += vec3(0.80, 0.90, 1.0) * 0.42 * band(0.875, 0.955, near, 0.008) * arc(angle, 2.36, 0.34);
  shine += vec3(0.80, 0.90, 1.0) * 0.20 * band(0.875, 0.955, near, 0.008) * arc(angle, 2.86, 0.10);
  float glassAlpha = clamp(max(solid, max(shine.r, max(shine.g, shine.b))), 0.0, 1.0);
  vec3 glass = NIGHT * solid + shine;

  // Nine straight blades, each lying over the next.
  float hole = uPupil * uOpen * 1.03;
  float spin = (1.0 - uOpen) * 1.1;
  vec3 blade = vec3(0.0);
  float shut = 0.0;
  for (int i = 0; i < 9; i++) {
    if (uOpen > 0.999) break;
    float a = float(i) * TAU / 9.0 + spin;
    vec2 n = vec2(cos(a), sin(a));
    float d = dot(p, n) - hole;
    float next = dot(p, vec2(cos(a + TAU / 9.0), sin(a + TAU / 9.0))) - hole;
    float on = smoothstep(-1.0, 1.0, d) * (1.0 - smoothstep(-1.0, 1.0, next));
    vec3 face = vec3(0.060, 0.064, 0.072) * (1.0 + 0.8 * dot(n, vec2(-0.6, 0.8)));
    face += vec3(0.30, 0.32, 0.35) * exp(-max(d, 0.0) / (uPupil * 0.007));
    face *= 1.0 - 0.7 * exp(min(next, 0.0) / (uPupil * 0.05));
    face += uDeep * 0.22 * smoothstep(0.2, 1.0, t);
    blade = mix(blade, face, on);
    shut = max(shut, on);
  }
  glass = mix(glass, blade + shine * 0.6, shut);
  glassAlpha = mix(glassAlpha, 1.0, shut);

  float outside = smoothstep(1.0 - px, 1.0 + px, t);
  vec4 all = mix(vec4(glass, glassAlpha), vec4(col, 1.0), outside);
  all.rgb *= mix(1.0, 0.35, uShade * smoothstep(0.80, 1.0, up) * outside);
  all.rgb += (hash(gl_FragCoord.xy) - 0.5) * 0.012 * all.a;
  gl_FragColor = all;
}`;
