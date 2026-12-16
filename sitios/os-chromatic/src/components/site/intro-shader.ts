import { GLSL_NOISE } from '@/components/ink/gl';

/**
 * Escena de la intro en un solo shader (barato en GPU, sin texturas):
 *   uParticles  partículas que aparecen en el vacío
 *   uLine       la línea de luz que se traza desde el centro
 *   uInk        los pigmentos que brotan de la línea y se dispersan
 *   uExit       la máscara de tinta que se abre desde el punto de entrada y deja ver el sitio
 * La salida es transparente dentro de la máscara (alpha premultiplicado).
 */
export const INTRO_FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uTime;
uniform float uParticles;
uniform float uLine;
uniform float uInk;
uniform float uExit;
uniform vec2 uOrigin;
uniform vec2 uPointer;
uniform float uSeed;
${GLSL_NOISE}

float stars(vec2 st, float scale, float t){
  vec2 g = st * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id + uSeed);
  vec2 off = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
  float d = length(f - off * 0.7);
  float tw = 0.55 + 0.45 * sin(t * (0.8 + h * 2.4) + h * 40.0);
  return smoothstep(0.05 * h + 0.012, 0.0, d) * step(0.78, h) * tw;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  float aspect = uRes.x / uRes.y;
  vec2 uv = frag / uRes;
  vec2 st = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  // Distorsión líquida al salir: el fluido gira alrededor del origen.
  vec2 oc = (uOrigin - 0.5) * vec2(aspect, 1.0);
  vec2 rel = st - oc;
  float swirl = uExit * 0.9 * exp(-dot(rel, rel) * 1.5);
  float cs = cos(swirl), sn = sin(swirl);
  st = oc + mat2(cs, -sn, sn, cs) * rel;

  // Gota del puntero.
  vec2 pt = (uPointer - 0.5) * vec2(aspect, 1.0);
  vec2 dp = st - pt;
  st += vec2(-dp.y, dp.x) * exp(-dot(dp, dp) * 10.0) * 0.18 * uInk;

  // 1 · Partículas a la deriva.
  vec2 drift = st + vec2(0.0, -t * 0.011);
  float p = stars(drift, 42.0, t) + stars(drift * 1.6 + 3.0, 42.0, t * 1.2) * 0.55;
  vec3 col = vec3(0.94, 0.92, 0.89) * p * uParticles * (1.0 - uInk * 0.55);

  // 2 · Línea de luz.
  float reach = uLine * aspect * 0.62;
  float lx = smoothstep(reach, reach - 0.35, abs(st.x));
  float core = exp(-abs(st.y) * uRes.y * 0.9);
  float halo = exp(-abs(st.y) * 22.0) * 0.22;
  float fadeLine = 1.0 - smoothstep(0.25, 0.85, uInk);
  col += vec3(1.0, 0.97, 0.93) * lx * (core + halo) * fadeLine;

  // 3 · La tinta brota de la línea y se abre en vertical.
  float dens;
  vec3 inkCol = inkField(st * 1.45, t * 0.05 + uSeed, dens);
  float edge = (fbm(st * 2.6 + vec2(t * 0.04, 0.0)) - 0.5) * 0.55;
  float spread = uInk * 0.62;
  float band = smoothstep(spread + 0.12, spread - 0.22, abs(st.y) + edge);
  float sideFade = smoothstep(aspect * 0.75, aspect * 0.15, abs(st.x) + edge * 0.5);
  float inkMask = band * sideFade * smoothstep(0.0, 0.2, uInk);
  // Hueco más oscuro detrás de la marca para que se lea.
  float hush = 1.0 - 0.55 * exp(-dot(st * vec2(0.9, 2.4), st * vec2(0.9, 2.4)) * 3.0) * uInk;
  col += inkCol * inkMask * 1.15 * hush;

  // 4 · Máscara de salida con borde de pigmento.
  vec2 rel2 = (uv - 0.5) * vec2(aspect, 1.0) - oc;
  float dist = length(rel2) + (fbm(rel2 * 3.2 + t * 0.25) - 0.5) * 0.32 * uExit;
  float R = uExit * (length(vec2(aspect, 1.0)) * 1.35);
  float outside = smoothstep(R - 0.015, R + 0.015, dist);
  float rim = smoothstep(0.16, 0.0, abs(dist - R)) * step(0.0005, uExit);
  col += ink(dist * 1.8 + t * 0.15) * rim * 1.6;

  float grain = (hash(frag + fract(t) * 100.0) - 0.5) * 0.03;
  col += grain;
  float a = clamp(outside + rim * 0.85 * (1.0 - outside), 0.0, 1.0);
  o = vec4(col * a, a);
}`;
