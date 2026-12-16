/**
 * Shaders del Ink Lab. La escultura es una esfera subdividida que se desplaza con ruido
 * simplex con dominio deformado (como tinta en agua); las normales se recalculan en el
 * vértice para que la luz siga la forma. El fragmento pinta según la textura elegida.
 */

const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export const SCULPTURE_VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uSym;
uniform float uPulse;
uniform vec3 uPulseDir;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vSph;
varying float vDisp;
${SIMPLEX}
float field(vec3 p){
  vec3 q = p;
  // Espejo suave en el eje X (simetría ornamental) sin pliegue duro.
  q.x = mix(q.x, sqrt(q.x * q.x + 0.004), uSym);
  float t = uTime;
  vec3 w = vec3(
    snoise(q * uFreq * 0.6 + vec3(0.0, t * 0.11, 0.0)),
    snoise(q * uFreq * 0.6 + vec3(5.2, -t * 0.09, 1.3)),
    0.0
  );
  float n = snoise(q * uFreq + w * 0.9 + vec3(0.0, 0.0, t * 0.07));
  n += 0.45 * snoise(q * uFreq * 2.3 - w * 0.6 + t * 0.05);
  float pd = max(dot(p, uPulseDir), 0.0);
  n += uPulse * pow(pd, 6.0) * 1.4;
  return n;
}
vec3 displaced(vec3 s){ return s + s * field(s) * uAmp; }
void main(){
  vec3 s = normalize(position);
  vec3 t = normalize(cross(s, abs(s.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = normalize(cross(s, t));
  float eps = 0.01;
  float f = field(s);
  vec3 p = s + s * f * uAmp;
  vec3 pt = displaced(normalize(s + t * eps));
  vec3 pb = displaced(normalize(s + b * eps));
  vec3 n = normalize(cross(pt - p, pb - p));
  if (dot(n, s) < 0.0) n = -n;
  vDisp = f;
  vSph = s;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const SCULPTURE_FRAG = /* glsl */ `
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uLightDir;
uniform float uLight;
uniform float uMode;
uniform float uTime;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vSph;
varying float vDisp;
float hash(vec3 p){
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 L = normalize(uLightDir);
  float ndl = dot(N, L);
  float wrap = max((ndl + 0.35) / 1.35, 0.0);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 64.0);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  float k = clamp(vDisp * 0.55 + 0.5, 0.0, 1.0);
  float flow = 0.5 + 0.5 * sin(vDisp * 5.0 + vSph.y * 2.4 + uTime * 0.35);
  vec3 pig = mix(uC1, uC2, smoothstep(0.12, 0.6, k));
  pig = mix(pig, uC3, smoothstep(0.55, 0.95, k) * (0.55 + 0.45 * flow));

  float shade = wrap * uLight;
  vec3 col;
  if (uMode < 0.5) {
    // Líquida: pigmento húmedo con brillo especular.
    col = pig * (0.07 + shade) + spec * uLight * 1.5 * mix(vec3(1.0), uC3, 0.25);
  } else if (uMode < 1.5) {
    // Granulada: la luz decide qué puntos se encienden (dotwork).
    float g = hash(floor(vSph * 150.0));
    float dots = step(g, shade * 0.92 + 0.04);
    col = mix(uC1 * 0.2, pig * (0.3 + shade) + uC3 * 0.08, dots) + spec * uLight * 0.4;
  } else if (uMode < 2.5) {
    // Filamentos: curvas de nivel del campo de tinta.
    float d = abs(fract(vDisp * 7.0 + uTime * 0.04) - 0.5);
    float w = fwidth(vDisp * 7.0) * 1.2;
    float line = 1.0 - smoothstep(0.02, 0.02 + w + 0.03, d);
    col = pig * (0.04 + shade * 0.5) + line * mix(uC3, vec3(1.0), 0.2) * (0.4 + shade);
  } else {
    // Sombra: negro diluido, humo suave.
    float smoke = 0.5 + 0.5 * sin(vDisp * 3.0 + vSph.x * 1.7 - uTime * 0.2);
    col = vec3(luma(pig)) * (0.05 + shade * (0.6 + 0.4 * smoke)) + spec * uLight * 0.55;
  }
  col += fres * mix(uC2, uC3, 0.5) * (0.5 + 0.5 * uLight);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export const PARTICLES_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uSize;
varying float vSeed;
void main(){
  vec3 p = position;
  float a = uTime * (0.03 + aSeed * 0.07);
  float c = cos(a);
  float s = sin(a);
  p.xz = mat2(c, -s, s, c) * p.xz;
  p.y += sin(uTime * 0.3 + aSeed * 6.2831) * 0.08;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.35 + aSeed) / -mv.z;
  gl_Position = projectionMatrix * mv;
  vSeed = aSeed;
}
`;

export const PARTICLES_FRAG = /* glsl */ `
uniform vec3 uC2;
uniform vec3 uC3;
varying float vSeed;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 col = mix(uC2, uC3, vSeed) * 1.3;
  gl_FragColor = vec4(col * a, a);
  #include <colorspace_fragment>
}
`;
