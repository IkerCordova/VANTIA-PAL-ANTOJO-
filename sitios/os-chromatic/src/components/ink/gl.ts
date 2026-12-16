/**
 * Utilidades WebGL2 compartidas por las escenas de tinta (portada, intro, transiciones).
 * Un triángulo a pantalla completa y un fragment shader: sin librerías, carga mínima.
 */

export const GLSL_NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}
float fbm(vec2 p){
  float v = 0.0; float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = r * p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
// Pigmentos de la marca: violeta eléctrico, magenta cromático, carmesí profundo y naranja quemado.
vec3 ink(float t){
  vec3 c0 = vec3(0.42, 0.17, 0.90);
  vec3 c1 = vec3(0.84, 0.12, 0.48);
  vec3 c2 = vec3(0.60, 0.05, 0.17);
  vec3 c3 = vec3(0.88, 0.36, 0.10);
  float x = fract(t) * 4.0;
  float f = smoothstep(0.0, 1.0, fract(x));
  if (x < 1.0) return mix(c0, c1, f);
  if (x < 2.0) return mix(c1, c2, f);
  if (x < 3.0) return mix(c2, c3, f);
  return mix(c3, c0, f);
}
// Deformación de dominio: la tinta se estira y se enrosca como en agua.
vec2 warpField(vec2 uv, float t){
  vec2 q = vec2(fbm(uv + vec2(0.0, t * 0.6)), fbm(uv + vec2(5.2, 1.3) - t * 0.4));
  return vec2(fbm(uv + 3.6 * q + vec2(1.7, 9.2) + t * 0.25), fbm(uv + 3.6 * q + vec2(8.3, 2.8) - t * 0.2));
}
// Densidad de tinta con separación cromática por canal y su color.
vec3 inkField(vec2 base, float t, out float density){
  vec2 w = warpField(base, t);
  vec2 at = base + 4.0 * w;
  float dr = fbm(at + vec2(0.012, 0.0));
  float dg = fbm(at);
  float db = fbm(at - vec2(0.012, 0.0));
  vec3 hue = ink(w.x * 1.3 + w.y * 0.6 + t * 0.6);
  vec3 hue2 = ink(w.y * 1.1 - 0.25 + t * 0.4);
  vec3 body = smoothstep(vec3(0.40), vec3(0.86), vec3(dr, dg, db));
  vec3 col = mix(hue, hue2, smoothstep(0.3, 0.8, dg)) * body * 1.35;
  col += hue2 * smoothstep(0.025, 0.0, abs(dg - 0.56)) * 0.7;
  density = dg;
  return col;
}
`;

export const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

export interface FullscreenGL {
  gl: WebGL2RenderingContext;
  u: (name: string) => WebGLUniformLocation | null;
  draw: () => void;
  resize: (scale: number) => [number, number];
  dispose: () => void;
}

/** Compila el shader y prepara el triángulo. Devuelve null si no hay WebGL2 o falla la compilación. */
export function createFullscreen(canvas: HTMLCanvasElement, frag: string, opts: { alpha?: boolean } = {}): FullscreenGL | null {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: Boolean(opts.alpha),
    premultipliedAlpha: true,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  let program: WebGLProgram;
  try {
    program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link');
  } catch {
    return null;
  }
  gl.useProgram(program);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const cache = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
    return cache.get(name)!;
  };
  return {
    gl,
    u,
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
    resize: (scale: number) => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(u('uRes'), w, h);
      return [w, h];
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
