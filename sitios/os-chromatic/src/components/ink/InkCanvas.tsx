'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

/**
 * TINTA EN AGUA
 *
 * Escena WebGL de la portada: tinta que se dispersa en un fluido, con separación cromática
 * en los bordes. Es la traducción visual de "Chromatic": la interfaz es negra y blanca,
 * y el color solo existe donde hay tinta.
 *
 * WebGL puro (sin librerías): un triángulo a pantalla completa y un shader de ruido con
 * deformación de dominio. Se dibuja a resolución reducida, se pausa fuera de pantalla o
 * con la pestaña oculta y respeta "reducir movimiento" (un solo cuadro, quieto).
 * El puntero deja una gota que empuja el fluido.
 */

const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uTime;
uniform float uReveal;
uniform vec2 uPointer;
uniform float uPointerForce;
uniform float uSeed;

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
// Paleta de tintas tomada de su trabajo: magenta, violeta, turquesa y naranja.
vec3 ink(float t){
  vec3 c0 = vec3(0.86, 0.10, 0.48);
  vec3 c1 = vec3(0.40, 0.16, 0.86);
  vec3 c2 = vec3(0.05, 0.60, 0.66);
  vec3 c3 = vec3(0.96, 0.38, 0.10);
  float x = fract(t) * 4.0;
  float f = smoothstep(0.0, 1.0, fract(x));
  if (x < 1.0) return mix(c0, c1, f);
  if (x < 2.0) return mix(c1, c2, f);
  if (x < 3.0) return mix(c2, c3, f);
  return mix(c3, c0, f);
}

// Deformación de dominio: q y r se calculan una vez; cada canal solo desplaza la última lectura.
vec2 warpField(vec2 uv, float t){
  vec2 q = vec2(fbm(uv + vec2(0.0, t * 0.6)), fbm(uv + vec2(5.2, 1.3) - t * 0.4));
  return vec2(fbm(uv + 3.6 * q + vec2(1.7, 9.2) + t * 0.25), fbm(uv + 3.6 * q + vec2(8.3, 2.8) - t * 0.2));
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  float aspect = uRes.x / uRes.y;
  vec2 uv = frag / uRes;
  vec2 st = (uv - 0.5) * vec2(aspect, 1.0);

  // Gota del puntero: remolino suave alrededor del cursor.
  vec2 pt = (uPointer - 0.5) * vec2(aspect, 1.0);
  vec2 d = st - pt;
  float fall = exp(-dot(d, d) * 9.0) * uPointerForce;
  st += vec2(-d.y, d.x) * fall * 0.35;

  float t = uTime * 0.045 + uSeed;
  vec2 base = st * 1.55;

  // Separación cromática: cada canal lee la densidad un poco desplazada.
  vec2 w = warpField(base, t);
  vec2 at = base + 4.0 * w;
  float dr = fbm(at + vec2(0.012, 0.0));
  float dg = fbm(at);
  float db = fbm(at - vec2(0.012, 0.0));

  // Revelado: la tinta brota desde el centro inferior.
  float bloom = smoothstep(0.0, 1.0, uReveal);
  float radial = length((uv - vec2(0.62, 0.38)) * vec2(aspect, 1.0));
  float mask = smoothstep(bloom * 1.9, bloom * 1.9 - 0.9, radial);

  vec3 hue = ink(w.x * 1.3 + w.y * 0.6 + t * 0.6);
  vec3 hue2 = ink(w.y * 1.1 - 0.25 + t * 0.4);
  vec3 col = vec3(0.0);
  vec3 dens = vec3(dr, dg, db);
  vec3 body = smoothstep(vec3(0.40), vec3(0.86), dens);
  col += mix(hue, hue2, smoothstep(0.3, 0.8, dg)) * body * 1.35;
  // Filamentos: bordes finos y brillantes donde la tinta se estira.
  float fil = smoothstep(0.025, 0.0, abs(dg - 0.56)) * 0.7;
  col += hue2 * fil;

  col *= mask;
  // La tinta se concentra a la derecha; el texto vive a la izquierda sobre negro.
  col *= smoothstep(0.05, 0.95, uv.x + 0.2 * uv.y) * 0.85 + 0.15;
  // Viñeta y piso negro.
  float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(aspect * 0.9, 1.0)));
  col *= vig;
  col = pow(col, vec3(1.08));
  float grain = (hash(frag + fract(uTime) * 100.0) - 0.5) * 0.035;
  o = vec4(col + grain, 1.0);
}`;

export function InkCanvas({ className, reveal = 1, interactive = true }: { className?: string; reveal?: number; interactive?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const revealRef = useRef(reveal);
  revealRef.current = reveal;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl) {
      canvas.dataset.fallback = 'true';
      return;
    }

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
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link');
    } catch {
      canvas.dataset.fallback = 'true';
      return;
    }
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(program, n);
    const uRes = u('uRes'), uTime = u('uTime'), uReveal = u('uReveal'), uPointer = u('uPointer'), uForce = u('uPointerForce'), uSeed = u('uSeed');
    gl.uniform1f(uSeed, Math.random() * 40);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const scale = coarse ? 0.62 : 0.55;

    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const pointer = { x: 0.7, y: 0.4, tx: 0.7, ty: 0.4, force: 0, target: 0 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = 1 - (e.clientY - r.top) / r.height;
      pointer.target = 1;
    };
    const onLeave = () => (pointer.target = 0);
    if (interactive && !reduced) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
    }

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 });
    io.observe(canvas);

    let raf = 0;
    let shown = 0;
    const start = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const t = (now - start) / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      pointer.force += (pointer.target - pointer.force) * 0.03;
      pointer.target *= 0.985;
      shown += (revealRef.current - shown) * 0.025;
      gl.uniform1f(uTime, t + 8);
      gl.uniform1f(uReveal, shown);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uForce, pointer.force);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    if (reduced) {
      gl.uniform1f(uTime, 14);
      gl.uniform1f(uReveal, 1);
      gl.uniform2f(uPointer, 0.7, 0.4);
      gl.uniform1f(uForce, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [interactive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        'block h-full w-full',
        // Sin WebGL: tinta estática con degradados de la misma paleta.
        'data-[fallback=true]:bg-[radial-gradient(60%_50%_at_72%_40%,rgba(201,72,140,.35),transparent_70%),radial-gradient(40%_40%_at_82%_70%,rgba(40,170,190,.28),transparent_70%),radial-gradient(35%_30%_at_60%_20%,rgba(235,150,40,.25),transparent_70%)]',
        className,
      )}
    />
  );
}
