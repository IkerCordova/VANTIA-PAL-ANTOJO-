'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTES, TEXTURES, type LabSettings } from './presets';
import { PARTICLES_FRAG, PARTICLES_VERT, SCULPTURE_FRAG, SCULPTURE_VERT } from './shaders';

export type Frame = { l: number; r: number; t: number; b: number };

type Ctrl = {
  vx: number;
  vy: number;
  dragging: boolean;
  pulse: number;
  pulseDir: THREE.Vector3;
  last: { x: number; y: number; t: number } | null;
  travel: number;
};

export type SceneProps = {
  settings: LabSettings;
  /** Movimiento continuo (tiempo y autogiro). Falso con movimiento reducido o en pausa. */
  motion: boolean;
  quality: 'high' | 'low';
  /** Zona libre para la escultura, en fracciones del lienzo (izquierda, derecha, arriba, abajo). */
  frame: Frame;
  /** Visible en pantalla: si no, no se dibuja nada. */
  active: boolean;
  /** Cambia para soltar un pulso de pigmento. */
  pulseKey: number;
  label: string;
  onReady: () => void;
};

/** Escultura de tinta (Three.js + React Three Fiber). Se carga solo en /ink-lab y en cliente. */
export default function InkLabScene({ settings, motion, quality, frame, active, pulseKey, label, onReady }: SceneProps) {
  const ctrl = useRef<Ctrl>({
    vx: 0,
    vy: 0,
    dragging: false,
    pulse: 0,
    pulseDir: new THREE.Vector3(0, 0, 1),
    last: null,
    travel: 0,
  });
  const invalidate = useRef<() => void>(() => {});
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => invalidate.current(), [settings, motion, frame, active]);
  useEffect(() => {
    if (!pulseKey) return;
    const c = ctrl.current;
    c.pulse = 1;
    c.pulseDir.set(Math.random() - 0.5, Math.random() - 0.5, 0.9).normalize();
    invalidate.current();
  }, [pulseKey]);

  const drop = (clientX: number, clientY: number) => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((clientY - r.top) / r.height) * 2 - 1);
    const c = ctrl.current;
    c.pulse = 1;
    c.pulseDir.set(nx * 1.4, ny * 1.4, 1).normalize();
    invalidate.current();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const c = ctrl.current;
    c.dragging = true;
    c.travel = 0;
    c.last = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = ctrl.current;
    if (!c.dragging || !c.last) return;
    const dx = e.clientX - c.last.x;
    const dy = e.clientY - c.last.y;
    c.travel += Math.abs(dx) + Math.abs(dy);
    c.vy += dx * 0.0016;
    c.vx += dy * 0.0012;
    c.last = { x: e.clientX, y: e.clientY, t: performance.now() };
    invalidate.current();
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = ctrl.current;
    if (c.dragging && c.travel < 6) drop(e.clientX, e.clientY);
    c.dragging = false;
    c.last = null;
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const c = ctrl.current;
    const step = 0.035;
    if (e.key === 'ArrowLeft') c.vy -= step;
    else if (e.key === 'ArrowRight') c.vy += step;
    else if (e.key === 'ArrowUp') c.vx -= step * 0.7;
    else if (e.key === 'ArrowDown') c.vx += step * 0.7;
    else if (e.key === 'Enter' || e.key === ' ') {
      c.pulse = 1;
      c.pulseDir.set(0, 0, 1);
    } else return;
    e.preventDefault();
    invalidate.current();
  };

  return (
    <div
      ref={box}
      tabIndex={0}
      role="group"
      aria-roledescription="escultura 3D"
      aria-label={label}
      data-cursor="Arrastra"
      className="absolute inset-0 touch-pan-y outline-none focus-visible:ring-1 focus-visible:ring-bone/50 focus-visible:ring-inset"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        ctrl.current.dragging = false;
        ctrl.current.last = null;
      }}
      onKeyDown={onKeyDown}
    >
      <Canvas
        frameloop={!active ? 'never' : motion ? 'always' : 'demand'}
        dpr={[1, quality === 'high' ? 1.75 : 1.4]}
        camera={{ position: [0, 0, 5.6], fov: 34, near: 0.1, far: 40 }}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        flat
        onCreated={(state) => {
          invalidate.current = () => state.invalidate();
          requestAnimationFrame(() => requestAnimationFrame(onReady));
        }}
      >
        <color attach="background" args={['#080808']} />
        <World settings={settings} motion={motion} quality={quality} frame={frame} ctrl={ctrl} />
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={0.32} luminanceSmoothing={0.25} intensity={settings.bloom * (quality === 'high' ? 1 : 0.8)} />
          <Vignette offset={0.28} darkness={0.72} />
          <Noise opacity={quality === 'high' ? 0.045 : 0.03} premultiply />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

const tmp = new THREE.Color();

function World({ settings, motion, quality, frame, ctrl }: { settings: LabSettings; motion: boolean; quality: 'high' | 'low'; frame: Frame; ctrl: React.RefObject<Ctrl> }) {
  const group = useRef<THREE.Group>(null);
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);

  const geometry = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, quality === 'high' ? 72 : 40);
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    const merged = mergeVertices(g);
    g.dispose();
    return merged;
  }, [quality]);

  const particles = useMemo(() => {
    const count = quality === 'high' ? 1800 : 700;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      v.randomDirection().multiplyScalar(1.65 + Math.pow(Math.random(), 1.6) * 2.1);
      v.y *= 0.62;
      pos.set([v.x, v.y, v.z], i * 3);
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, [quality]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => particles.dispose(), [particles]);

  // Uniformes compartidos entre la escultura y las partículas.
  const u = useMemo(() => {
    const [c1, c2, c3] = PALETTES[settings.palette].colors;
    return {
      uTime: { value: 0 },
      uAmp: { value: 0.18 + settings.turbulence * 0.32 },
      uFreq: { value: settings.freq },
      uSym: { value: settings.sym as number },
      uPulse: { value: 0 },
      uPulseDir: { value: new THREE.Vector3(0, 0, 1) },
      uC1: { value: new THREE.Color(c1) },
      uC2: { value: new THREE.Color(c2) },
      uC3: { value: new THREE.Color(c3) },
      uLightDir: { value: new THREE.Vector3(-0.6, 0.8, 0.9) },
      uLight: { value: settings.light },
      uMode: { value: TEXTURES[settings.texture].mode as number },
      uSize: { value: 0 },
    };
    // Los valores iniciales salen de la primera configuración; luego se interpolan en cada cuadro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sculptureMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SCULPTURE_VERT,
        fragmentShader: SCULPTURE_FRAG,
        uniforms: u,
      }),
    [u],
  );
  const particleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLES_VERT,
        fragmentShader: PARTICLES_FRAG,
        uniforms: { uTime: u.uTime, uSize: u.uSize, uC2: u.uC2, uC3: u.uC3 },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [u],
  );
  useEffect(
    () => () => {
      sculptureMat.dispose();
      particleMat.dispose();
    },
    [sculptureMat, particleMat],
  );

  // Cambiar de textura suelta un pulso que disimula el corte entre modos.
  const firstTexture = useRef(true);
  useEffect(() => {
    if (firstTexture.current) {
      firstTexture.current = false;
      return;
    }
    const c = ctrl.current;
    c.pulse = Math.max(c.pulse, 0.85);
    c.pulseDir.set(Math.random() - 0.5, Math.random() - 0.5, 0.8).normalize();
  }, [settings.texture, ctrl]);

  const targets = useMemo(
    () => ({
      c1: new THREE.Color(),
      c2: new THREE.Color(),
      c3: new THREE.Color(),
      light: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((state, delta) => {
    const g = group.current;
    const c = ctrl.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 4.5);
    let busy = false;

    if (motion) u.uTime.value += dt;

    const [h1, h2, h3] = PALETTES[settings.palette].colors;
    targets.c1.set(h1);
    targets.c2.set(h2);
    targets.c3.set(h3);
    for (const [uc, tc] of [
      [u.uC1.value, targets.c1],
      [u.uC2.value, targets.c2],
      [u.uC3.value, targets.c3],
    ] as const) {
      tmp.copy(uc);
      uc.lerp(tc, k);
      if (Math.abs(tmp.r - tc.r) + Math.abs(tmp.g - tc.g) + Math.abs(tmp.b - tc.b) > 0.002) busy = true;
    }

    const ease = (cur: number, to: number) => {
      const next = cur + (to - cur) * k;
      if (Math.abs(to - next) > 0.001) busy = true;
      return next;
    };
    u.uAmp.value = ease(u.uAmp.value, 0.18 + settings.turbulence * 0.32);
    u.uFreq.value = ease(u.uFreq.value, settings.freq);
    u.uSym.value = ease(u.uSym.value, settings.sym);
    u.uLight.value = ease(u.uLight.value, settings.light);
    u.uMode.value = TEXTURES[settings.texture].mode;

    const a = (settings.angle * Math.PI) / 180;
    targets.light.set(Math.cos(a), Math.sin(a), 0.85).normalize();
    if (u.uLightDir.value.distanceTo(targets.light) > 0.002) busy = true;
    u.uLightDir.value.lerp(targets.light, k);

    c.pulse *= Math.exp(-dt * 1.8);
    if (c.pulse > 0.005) busy = true;
    else c.pulse = 0;
    u.uPulse.value = c.pulse;
    // El pulso se expresa en el espacio de la escultura: se deshace la rotación del grupo.
    u.uPulseDir.value.copy(c.pulseDir).applyQuaternion(tmpQ.copy(g.quaternion).invert());

    g.rotation.y += c.vy;
    g.rotation.x = THREE.MathUtils.clamp(g.rotation.x + c.vx, -0.85, 0.85);
    const damp = Math.pow(0.9, dt * 60);
    c.vx *= damp;
    c.vy *= damp;
    if (Math.abs(c.vx) + Math.abs(c.vy) > 0.0002) busy = true;
    if (motion && !c.dragging) g.rotation.y += dt * 0.11;

    // Se centra y encaja en la zona libre (entre el título y el panel en escritorio).
    const fw = (frame.r - frame.l) * viewport.width;
    const fh = (frame.b - frame.t) * viewport.height;
    g.scale.setScalar(Math.min(1, fw / 3.1, fh / 3.1));
    g.position.x = ((frame.l + frame.r) / 2 - 0.5) * viewport.width;
    g.position.y = -((frame.t + frame.b) / 2 - 0.5) * viewport.height;
    u.uSize.value = 34 * state.viewport.dpr * Math.max(0.65, Math.min(1.2, size.height / 900));

    if (!motion && busy) state.invalidate();
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={sculptureMat} frustumCulled={false} />
      <points geometry={particles} material={particleMat} frustumCulled={false} />
    </group>
  );
}

const tmpQ = new THREE.Quaternion();
