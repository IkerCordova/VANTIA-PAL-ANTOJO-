'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  aleatorio,
  crearMateriales,
  geometriaAroCebolla,
  geometriaBrasas,
  geometriaCamaron,
  geometriaChile,
  geometriaRodaja,
  materialBrasas,
  type Materiales,
} from './ingredientes';

export interface EstadoEscena {
  /** 0 → 1 mientras se recorre la portada. */
  progreso: number;
  /** Puntero normalizado −1 → 1. */
  px: number;
  py: number;
}

type Tipo = 'camaron' | 'limon' | 'pepino' | 'cebolla' | 'chileRojo' | 'chileVerde';

interface Pieza {
  tipo: Tipo;
  pos: [number, number, number];
  esc: number;
  rot: [number, number, number];
}

/** Composición: se lee de derecha a izquierda, con el camarón como protagonista. */
const COMPOSICION: Pieza[] = [
  { tipo: 'camaron', pos: [3.1, 0.15, 0.6], esc: 1.05, rot: [0.25, -0.35, 0.15] },
  { tipo: 'camaron', pos: [5.7, 2.15, -4.4], esc: 0.8, rot: [0.2, 0.5, -0.6] },
  { tipo: 'limon', pos: [2.2, 2.05, -1.6], esc: 0.7, rot: [1.1, 0.2, 0.4] },
  { tipo: 'limon', pos: [5.05, 0.85, -1.0], esc: 0.62, rot: [0.5, 0.9, -0.3] },
  { tipo: 'limon', pos: [4.0, -2.15, 1.2], esc: 0.48, rot: [1.4, -0.4, 0.1] },
  { tipo: 'limon', pos: [1.3, -2.6, -4.4], esc: 0.6, rot: [0.7, 0.4, 1.2] },
  { tipo: 'pepino', pos: [2.05, -1.4, 1.35], esc: 0.42, rot: [1.2, 0.3, -0.5] },
  { tipo: 'pepino', pos: [6.05, -0.45, -0.8], esc: 0.5, rot: [0.4, -0.7, 0.2] },
  { tipo: 'pepino', pos: [3.6, 2.75, -3.4], esc: 0.46, rot: [0.9, 0.5, 0.7] },
  { tipo: 'cebolla', pos: [3.95, 1.3, 1.6], esc: 0.4, rot: [0.6, 0.8, 0] },
  { tipo: 'cebolla', pos: [1.55, 0.55, -3.1], esc: 0.55, rot: [1.2, -0.2, 0.3] },
  { tipo: 'cebolla', pos: [6.45, -1.95, -3.6], esc: 0.66, rot: [0.3, 0.6, 0.9] },
  { tipo: 'chileRojo', pos: [1.9, 1.15, 1.5], esc: 0.5, rot: [0.3, 0.6, -0.5] },
  { tipo: 'chileRojo', pos: [5.35, 2.7, -1.2], esc: 0.5, rot: [0.6, -0.3, -0.6] },
  { tipo: 'chileVerde', pos: [3.05, -2.75, -0.8], esc: 0.52, rot: [-0.3, 0.4, 0.4] },
  { tipo: 'chileVerde', pos: [0.9, 1.1, -5.2], esc: 0.6, rot: [0.5, 0.2, -1.1] },
];

function useGeometrias() {
  return useMemo(() => {
    const chileA = geometriaChile(3);
    const chileB = geometriaChile(9);
    return {
      limon: geometriaRodaja(0.17),
      pepino: geometriaRodaja(0.13),
      cebolla: geometriaAroCebolla(),
      chiles: [chileA, chileB],
      rabito: new THREE.CylinderGeometry(0.035, 0.05, 0.38, 10),
      caliz: new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      camaron: geometriaCamaron(),
      sal: new THREE.OctahedronGeometry(1, 0),
      pimienta: new THREE.DodecahedronGeometry(1, 0),
    };
  }, []);
}

function Ingrediente({
  pieza,
  indice,
  m,
  g,
  reducido,
}: {
  pieza: Pieza;
  indice: number;
  m: Materiales;
  g: ReturnType<typeof useGeometrias>;
  reducido: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const azar = useMemo(() => {
    const r = aleatorio(100 + indice);
    return { fase: r() * Math.PI * 2, vel: 0.35 + r() * 0.35, amp: 0.08 + r() * 0.12, giro: (r() - 0.5) * 0.25 };
  }, [indice]);

  useFrame((estado, delta) => {
    if (!ref.current || reducido) return;
    const t = estado.clock.elapsedTime;
    ref.current.position.y = pieza.pos[1] + Math.sin(t * azar.vel + azar.fase) * azar.amp;
    ref.current.rotation.x += delta * azar.giro * 0.6;
    ref.current.rotation.y += delta * azar.giro;
  });

  let contenido: React.ReactNode = null;
  switch (pieza.tipo) {
    case 'limon':
      contenido = <mesh geometry={g.limon} material={[m.limonCanto, m.limonCara, m.limonCara]} />;
      break;
    case 'pepino':
      contenido = <mesh geometry={g.pepino} material={[m.pepinoCanto, m.pepinoCara, m.pepinoCara]} />;
      break;
    case 'cebolla':
      contenido = <mesh geometry={g.cebolla} material={m.cebolla} />;
      break;
    case 'chileRojo':
    case 'chileVerde': {
      const ch = g.chiles[indice % 2];
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ch.dir);
      contenido = (
        <group position={[-1.1, 0.2, 0]}>
          <mesh geometry={ch.cuerpo} material={pieza.tipo === 'chileRojo' ? m.chileRojo : m.chileVerde} />
          <mesh
            geometry={g.caliz}
            material={m.rabito}
            position={ch.inicio.clone().addScaledVector(ch.dir, -0.02)}
            quaternion={q}
          />
          <mesh
            geometry={g.rabito}
            material={m.rabito}
            position={ch.inicio.clone().addScaledVector(ch.dir, 0.2)}
            quaternion={q}
          />
        </group>
      );
      break;
    }
    case 'camaron':
      contenido = (
        <group>
          <mesh geometry={g.camaron.cuerpo} material={m.camaron} />
          {g.camaron.cola.map((c, i) => (
            <mesh key={i} geometry={c} material={m.camaron} />
          ))}
          {g.camaron.antenas.map((a, i) => (
            <mesh key={`a${i}`} geometry={a} material={m.camaron} />
          ))}
          <mesh geometry={g.camaron.ojo} material={m.ojo} />
          <mesh geometry={g.camaron.rostro} material={m.camaron} />
        </group>
      );
      break;
  }

  return (
    <group ref={ref} position={pieza.pos} rotation={pieza.rot} scale={pieza.esc}>
      {contenido}
    </group>
  );
}

function Granos({ m, g, movil }: { m: Materiales; g: ReturnType<typeof useGeometrias>; movil: boolean }) {
  const sal = useRef<THREE.InstancedMesh>(null);
  const pim = useRef<THREE.InstancedMesh>(null);
  const nSal = movil ? 22 : 44;
  const nPim = movil ? 12 : 26;

  useEffect(() => {
    const r = aleatorio(41);
    const o = new THREE.Object3D();
    const colocar = (mesh: THREE.InstancedMesh | null, n: number, base: number) => {
      if (!mesh) return;
      for (let i = 0; i < n; i++) {
        o.position.set(0.6 + r() * 6.6, -3 + r() * 6, -5 + r() * 6.5);
        o.rotation.set(r() * 6, r() * 6, r() * 6);
        const s = base * (0.5 + r());
        o.scale.set(s, s * (0.7 + r() * 0.6), s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    colocar(sal.current, nSal, 0.05);
    colocar(pim.current, nPim, 0.032);
  }, [nSal, nPim]);

  return (
    <>
      <instancedMesh ref={sal} args={[g.sal, m.sal, nSal]} />
      <instancedMesh ref={pim} args={[g.pimienta, m.pimienta, nPim]} />
    </>
  );
}

function Brasas({ movil, reducido }: { movil: boolean; reducido: boolean }) {
  const mat = useMemo(() => materialBrasas(), []);
  const geo = useMemo(() => geometriaBrasas(movil ? 140 : 280, 9, 9, 9, 3.4), [movil]);
  const dpr = useThree((s) => s.viewport.dpr);
  useEffect(() => {
    mat.uniforms.uPixel.value = dpr;
  }, [dpr, mat]);
  useFrame((s) => {
    mat.uniforms.uTiempo.value = reducido ? 12 : s.clock.elapsedTime;
  });
  return <points geometry={geo} material={mat} />;
}

function Composicion({
  estado,
  reducido,
  onListo,
}: {
  estado: RefObject<EstadoEscena>;
  reducido: boolean;
  onListo: () => void;
}) {
  const m = useMemo(() => crearMateriales(), []);
  const g = useGeometrias();
  const grupo = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const movil = size.width / size.height < 0.9;
  const cuadros = useRef(0);

  // Encuadre según proporción de pantalla
  const encuadre = useMemo(() => {
    const aspecto = size.width / size.height;
    if (aspecto < 0.9) return { x: -2.05, y: 1.3, esc: 0.62, z: 0, mirarX: 0 };
    if (aspecto < 1.3) return { x: -1.5, y: 0.45, esc: 0.82, z: 0, mirarX: 0.35 };
    return { x: 0, y: 0, esc: 1, z: 0, mirarX: 0.6 };
  }, [size.width, size.height]);

  const piezas = useMemo(
    () => (movil ? COMPOSICION.filter((_, i) => i % 3 !== 2 || i < 3) : COMPOSICION),
    [movil],
  );

  useFrame((s, delta) => {
    const e = estado.current;
    if (!e) return;
    const k = 1 - Math.pow(0.0015, delta);
    const p = e.progreso;
    // Paralaje del puntero y avance de cámara con el scroll
    camera.position.x += (e.px * 0.55 - camera.position.x) * k;
    camera.position.y += (-e.py * 0.35 + p * 0.6 - camera.position.y) * k;
    camera.position.z += (9 - p * 4.2 - camera.position.z) * k;
    camera.lookAt(encuadre.mirarX, 0.1 + p * 0.3, 0);
    if (grupo.current && !reducido) {
      grupo.current.rotation.y += (p * 0.5 + e.px * 0.06 - grupo.current.rotation.y) * k;
    }
    if (cuadros.current < 3 && ++cuadros.current === 3) onListo();
  });

  return (
    <group position={[encuadre.x, encuadre.y, encuadre.z]} scale={encuadre.esc}>
      <group ref={grupo}>
        {piezas.map((p, i) => (
          <Ingrediente key={i} pieza={p} indice={i} m={m} g={g} reducido={reducido} />
        ))}
        <Granos m={m} g={g} movil={movil} />
      </group>
      <Brasas movil={movil} reducido={reducido} />
    </group>
  );
}

function Ambiente() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.32;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

export default function Escena({
  estado,
  activo,
  reducido,
  onListo,
}: {
  estado: RefObject<EstadoEscena>;
  activo: boolean;
  reducido: boolean;
  onListo: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 9], fov: 34, near: 0.1, far: 60 }}
      frameloop={activo ? (reducido ? 'demand' : 'always') : 'never'}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden
    >
      <fog attach="fog" args={['#0b0a08', 7.5, 21]} />
      <Ambiente />
      <ambientLight intensity={0.12} color="#ffd9b0" />
      {/* Brasa: luz cálida desde abajo */}
      <pointLight position={[1.5, -3.6, 3.2]} intensity={46} distance={16} decay={2} color="#ff6a1f" />
      <pointLight position={[4.5, -2.5, -1.5]} intensity={18} distance={10} decay={2} color="#ff8a2a" />
      {/* Mar: contraluz frío */}
      <directionalLight position={[5, 6, -7]} intensity={2.6} color="#8fc0dc" />
      {/* Relleno */}
      <directionalLight position={[-2, 4, 8]} intensity={0.9} color="#fff1df" />
      <Composicion estado={estado} reducido={reducido} onListo={onListo} />
    </Canvas>
  );
}
