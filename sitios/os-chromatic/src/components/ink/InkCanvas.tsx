'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { createFullscreen, GLSL_NOISE } from './gl';

/**
 * TINTA EN AGUA
 *
 * Pigmentos que se dispersan en un líquido oscuro, con separación cromática en los bordes:
 * la traducción visual de "Chromatic". La interfaz es blanca y negra; el color solo existe
 * donde hay tinta.
 *
 * WebGL2 sin librerías, a resolución reducida. Se pausa fuera de pantalla o con la pestaña
 * oculta y, con "reducir movimiento", dibuja un solo cuadro quieto. El puntero deja una gota
 * que empuja el fluido.
 */

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uTime;
uniform float uReveal;
uniform vec2 uPointer;
uniform float uPointerForce;
uniform float uSeed;
uniform vec2 uFocus;
uniform float uBias;
${GLSL_NOISE}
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
  float dens;
  vec3 col = inkField(st * 1.55, t, dens);

  // Revelado: la tinta brota desde el foco.
  float bloom = smoothstep(0.0, 1.0, uReveal);
  float radial = length((uv - uFocus) * vec2(aspect, 1.0));
  col *= smoothstep(bloom * 1.9, bloom * 1.9 - 0.9, radial);
  // La tinta se concentra lejos del texto (uBias > 0: a la derecha).
  col *= mix(1.0, smoothstep(0.05, 0.95, uv.x + 0.2 * uv.y) * 0.85 + 0.15, uBias);
  // Luz del puntero: el pigmento se enciende un poco donde pasa.
  col *= 1.0 + fall * 0.6;
  float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(aspect * 0.9, 1.0)));
  col *= vig;
  col = pow(col, vec3(1.08));
  float grain = (hash(frag + fract(uTime) * 100.0) - 0.5) * 0.035;
  o = vec4(col + grain, 1.0);
}`;

export function InkCanvas({
  className,
  reveal = 1,
  interactive = true,
  focus = [0.62, 0.38],
  bias = 1,
}: {
  className?: string;
  reveal?: number;
  interactive?: boolean;
  /** Punto (0–1) desde donde brota la tinta. */
  focus?: [number, number];
  /** 1: la tinta se aparta del texto a la izquierda; 0: repartida. */
  bias?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const revealRef = useRef(reveal);
  revealRef.current = reveal;
  const [fx, fy] = focus;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = createFullscreen(canvas, FRAG);
    if (!scene) {
      canvas.dataset.fallback = 'true';
      return;
    }
    const { gl, u, draw } = scene;
    gl.uniform1f(u('uSeed'), Math.random() * 40);
    gl.uniform2f(u('uFocus'), fx, fy);
    gl.uniform1f(u('uBias'), bias);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const scale = coarse ? 0.5 : 0.55;
    const resize = () => scene.resize(scale);
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw();
    });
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
      gl.uniform1f(u('uTime'), t + 8);
      gl.uniform1f(u('uReveal'), shown);
      gl.uniform2f(u('uPointer'), pointer.x, pointer.y);
      gl.uniform1f(u('uPointerForce'), pointer.force);
      draw();
    };

    if (reduced) {
      gl.uniform1f(u('uTime'), 14);
      gl.uniform1f(u('uReveal'), 1);
      gl.uniform2f(u('uPointer'), 0.7, 0.4);
      gl.uniform1f(u('uPointerForce'), 0);
      draw();
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      scene.dispose();
    };
  }, [interactive, fx, fy, bias]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        'block h-full w-full',
        // Sin WebGL: tinta estática con degradados de los mismos pigmentos.
        'data-[fallback=true]:bg-[radial-gradient(60%_50%_at_72%_40%,rgba(212,32,122,.32),transparent_70%),radial-gradient(40%_40%_at_82%_70%,rgba(106,47,224,.3),transparent_70%),radial-gradient(35%_30%_at_60%_20%,rgba(220,90,28,.22),transparent_70%)]',
        className,
      )}
    />
  );
}
