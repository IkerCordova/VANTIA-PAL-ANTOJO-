import * as THREE from 'three';

/**
 * Ingredientes procedurales de la escena principal.
 * Todo se genera en el navegador: no hay modelos ni texturas que descargar.
 * Son los ingredientes que la carta menciona en ceviches, aguachiles y botanas:
 * limón, chile, pepino, cebolla morada, sal y camarón.
 */

/* ───────────── utilidades ───────────── */

export function aleatorio(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lienzo(tam: number) {
  const c = document.createElement('canvas');
  c.width = c.height = tam;
  const ctx = c.getContext('2d')!;
  return { c, ctx };
}

function textura(c: HTMLCanvasElement, anisotropia = 4) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropia;
  t.needsUpdate = true;
  return t;
}

/* ───────────── limón ───────────── */

function texturaLimon(tam = 512) {
  const { c, ctx } = lienzo(tam);
  const r = aleatorio(7);
  const C = tam / 2;
  const R = tam / 2 - 2;

  // cáscara
  const cas = ctx.createRadialGradient(C, C, R * 0.86, C, C, R);
  cas.addColorStop(0, '#5f9a26');
  cas.addColorStop(0.6, '#3f7a18');
  cas.addColorStop(1, '#24500d');
  ctx.fillStyle = cas;
  ctx.beginPath();
  ctx.arc(C, C, R, 0, Math.PI * 2);
  ctx.fill();

  // albedo (parte blanca)
  ctx.fillStyle = '#eef0cf';
  ctx.beginPath();
  ctx.arc(C, C, R * 0.925, 0, Math.PI * 2);
  ctx.fill();

  // gajos
  const N = 10;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2 + 0.035;
    const a1 = ((i + 1) / N) * Math.PI * 2 - 0.035;
    const g = ctx.createRadialGradient(C, C, R * 0.08, C, C, R * 0.86);
    g.addColorStop(0, '#e4ef9f');
    g.addColorStop(0.55, '#c3dd62');
    g.addColorStop(1, '#a3c93a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(C + Math.cos(a0) * R * 0.09, C + Math.sin(a0) * R * 0.09);
    ctx.arc(C, C, R * 0.855, a0, a1);
    ctx.lineTo(C + Math.cos(a1) * R * 0.09, C + Math.sin(a1) * R * 0.09);
    ctx.closePath();
    ctx.fill();

    // vesículas de jugo
    ctx.save();
    ctx.clip();
    for (let k = 0; k < 150; k++) {
      const rr = R * (0.12 + r() * 0.72);
      const aa = a0 + r() * (a1 - a0);
      ctx.save();
      ctx.translate(C + Math.cos(aa) * rr, C + Math.sin(aa) * rr);
      ctx.rotate(aa);
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,225,0.22)' : 'rgba(110,150,20,0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5 + r() * 10, 2 + r() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // centro
  ctx.fillStyle = '#f2f3d6';
  ctx.beginPath();
  ctx.arc(C, C, R * 0.075, 0, Math.PI * 2);
  ctx.fill();
  return textura(c);
}

/* ───────────── pepino ───────────── */

function texturaPepino(tam = 512) {
  const { c, ctx } = lienzo(tam);
  const r = aleatorio(11);
  const C = tam / 2;
  const R = tam / 2 - 2;

  ctx.fillStyle = '#1d3a16';
  ctx.beginPath();
  ctx.arc(C, C, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f9a3a';
  ctx.beginPath();
  ctx.arc(C, C, R * 0.955, 0, Math.PI * 2);
  ctx.fill();

  const carne = ctx.createRadialGradient(C, C, 0, C, C, R * 0.92);
  carne.addColorStop(0, '#b9d36d');
  carne.addColorStop(0.55, '#d3e39c');
  carne.addColorStop(1, '#b7d27a');
  ctx.fillStyle = carne;
  ctx.beginPath();
  ctx.arc(C, C, R * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // tres lóbulos de semillas
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const x = C + Math.cos(a) * R * 0.3;
    const y = C + Math.sin(a) * R * 0.3;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(160,190,92,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.27, R * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = 'rgba(246,246,224,0.95)';
      ctx.beginPath();
      ctx.ellipse(-R * 0.16 + k * R * 0.08, (r() - 0.5) * R * 0.06, R * 0.03, R * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return textura(c);
}

/* ───────────── materiales ───────────── */

export interface Materiales {
  limonCara: THREE.MeshPhysicalMaterial;
  limonCanto: THREE.MeshPhysicalMaterial;
  pepinoCara: THREE.MeshPhysicalMaterial;
  pepinoCanto: THREE.MeshPhysicalMaterial;
  cebolla: THREE.MeshPhysicalMaterial;
  chileRojo: THREE.MeshPhysicalMaterial;
  chileVerde: THREE.MeshPhysicalMaterial;
  rabito: THREE.MeshStandardMaterial;
  camaron: THREE.MeshPhysicalMaterial;
  ojo: THREE.MeshStandardMaterial;
  sal: THREE.MeshPhysicalMaterial;
  pimienta: THREE.MeshStandardMaterial;
}

export function crearMateriales(): Materiales {
  const tl = texturaLimon();
  const tp = texturaPepino();
  return {
    limonCara: new THREE.MeshPhysicalMaterial({
      map: tl,
      emissiveMap: tl,
      emissive: new THREE.Color('#4a6a10'),
      emissiveIntensity: 0.35,
      roughness: 0.32,
      clearcoat: 0.8,
      clearcoatRoughness: 0.25,
    }),
    limonCanto: new THREE.MeshPhysicalMaterial({ color: '#3d7417', roughness: 0.45, clearcoat: 0.5 }),
    pepinoCara: new THREE.MeshPhysicalMaterial({
      map: tp,
      emissiveMap: tp,
      emissive: new THREE.Color('#2c3b12'),
      emissiveIntensity: 0.25,
      roughness: 0.35,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    }),
    pepinoCanto: new THREE.MeshPhysicalMaterial({ color: '#1f3b17', roughness: 0.4, clearcoat: 0.6 }),
    cebolla: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.3,
      clearcoat: 0.9,
      clearcoatRoughness: 0.15,
      sheen: 0.4,
      sheenColor: new THREE.Color('#ffd6ec'),
    }),
    chileRojo: new THREE.MeshPhysicalMaterial({
      color: '#a8120b',
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
    chileVerde: new THREE.MeshPhysicalMaterial({
      color: '#2d6618',
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
    rabito: new THREE.MeshStandardMaterial({ color: '#5d7a2c', roughness: 0.7 }),
    camaron: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.3,
      clearcoat: 0.9,
      clearcoatRoughness: 0.18,
      sheen: 0.35,
      sheenColor: new THREE.Color('#ffd0b0'),
    }),
    ojo: new THREE.MeshStandardMaterial({ color: '#0d0705', roughness: 0.2, metalness: 0.1 }),
    sal: new THREE.MeshPhysicalMaterial({
      color: '#f6f2ea',
      roughness: 0.12,
      metalness: 0,
      clearcoat: 1,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    }),
    pimienta: new THREE.MeshStandardMaterial({ color: '#2a1f18', roughness: 0.85, flatShading: true }),
  };
}

/* ───────────── geometrías ───────────── */

export function geometriaRodaja(grosor: number) {
  return new THREE.CylinderGeometry(1, 1, grosor, 72, 1);
}

/** Aro de cebolla morada: morado por fuera, casi blanco por dentro. */
export function geometriaAroCebolla() {
  const g = new THREE.TorusGeometry(1, 0.075, 18, 96);
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const morado = new THREE.Color('#7a1d52');
  const blanco = new THREE.Color('#f3e6ef');
  const tmp = new THREE.Color();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).setZ(0).normalize();
    n.fromBufferAttribute(nor, i);
    const d = THREE.MathUtils.smoothstep(n.dot(v), -0.15, 0.55);
    tmp.copy(blanco).lerp(morado, d);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * Tubo a lo largo de una curva con radio variable.
 * `perfil(t)` devuelve el radio; `aplanado` comprime una dirección (cuerpo de camarón).
 */
function tuboVariable(
  curva: THREE.Curve<THREE.Vector3>,
  pasos: number,
  lados: number,
  perfil: (t: number) => number,
  aplanado = 1,
  colorDe?: (t: number, ang: number) => THREE.Color,
) {
  const marcos = curva.computeFrenetFrames(pasos, false);
  const posiciones: number[] = [];
  const colores: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    curva.getPointAt(t, p);
    const N = marcos.normals[i];
    const B = marcos.binormals[i];
    const r = perfil(t);
    for (let j = 0; j <= lados; j++) {
      const a = (j / lados) * Math.PI * 2;
      const cx = Math.cos(a) * r;
      const cy = Math.sin(a) * r * aplanado;
      posiciones.push(p.x + N.x * cx + B.x * cy, p.y + N.y * cx + B.y * cy, p.z + N.z * cx + B.z * cy);
      if (colorDe) {
        const c = colorDe(t, a);
        colores.push(c.r, c.g, c.b);
      }
    }
  }
  for (let i = 0; i < pasos; i++) {
    for (let j = 0; j < lados; j++) {
      const a = i * (lados + 1) + j;
      const b = (i + 1) * (lados + 1) + j;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  if (colorDe) g.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** Chile: cuerpo curvo que se afila en la punta, hombro redondeado junto al rabito. */
export function geometriaChile(semilla: number) {
  const r = aleatorio(semilla);
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.55, 0.06 + r() * 0.08, 0.02),
    new THREE.Vector3(1.15, 0.02 - r() * 0.1, -0.04),
    new THREE.Vector3(1.75, -0.16 - r() * 0.14, 0),
    new THREE.Vector3(2.25, -0.42 - r() * 0.16, 0.05),
  ]);
  const cuerpo = tuboVariable(curva, 90, 28, (t) => {
    const hombro = Math.sqrt(Math.min(1, t / 0.07));
    const punta = Math.pow(1 - t, 0.75);
    return 0.17 * hombro * (0.35 + 0.65 * punta) + 0.004;
  });
  const inicio = curva.getPointAt(0);
  const dir = curva.getTangentAt(0).negate();
  return { cuerpo, inicio, dir };
}

/** Camarón cocido: cuerpo en C segmentado, cola en abanico, antenas y ojo. */
export function geometriaCamaron() {
  const puntos: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const s = i / 24;
    const th = Math.PI * 0.2 + s * Math.PI * 1.32;
    const rho = 1.0 - s * 0.42;
    puntos.push(new THREE.Vector3(Math.cos(th) * rho, Math.sin(th) * rho, s * 0.22));
  }
  const curva = new THREE.CatmullRomCurve3(puntos);
  const SEG = 7;
  const naranja = new THREE.Color('#ee7a45');
  const dorso = new THREE.Color('#e2502a');
  const vientre = new THREE.Color('#f7c7a0');
  const banda = new THREE.Color('#c8401f');
  const tmp = new THREE.Color();

  const cuerpo = tuboVariable(
    curva,
    160,
    36,
    (t) => {
      const cabeza = t < 0.1 ? Math.sqrt(t / 0.1) : 1;
      const base = 0.3 - 0.21 * Math.pow(t, 1.15);
      const anillo = t > 0.22 ? 1 + 0.06 * Math.pow(Math.abs(Math.cos(Math.PI * (t - 0.22) * SEG * 1.28)), 6) : 1;
      return Math.max(0.03, base * cabeza * anillo);
    },
    0.82,
    (t, ang) => {
      // ang 0 apunta hacia afuera de la curva (dorso)
      const d = (Math.cos(ang) + 1) / 2;
      tmp.copy(vientre).lerp(naranja, Math.min(1, d * 1.4)).lerp(dorso, Math.max(0, d - 0.55) * 1.6);
      const fase = t > 0.22 ? Math.pow(Math.abs(Math.sin(Math.PI * (t - 0.22) * SEG * 1.28)), 14) : 0;
      if (fase > 0.05) tmp.lerp(banda, fase * 0.55 * d);
      return tmp.clone();
    },
  );

  // Cola en abanico
  const fin = curva.getPointAt(1);
  const tangente = curva.getTangentAt(1);
  const cola: THREE.BufferGeometry[] = [];
  const hoja = new THREE.SphereGeometry(1, 20, 12);
  const colAbanico = new THREE.Color('#d8482a');
  for (const [ang, largo] of [
    [-0.75, 0.3],
    [-0.28, 0.36],
    [0.28, 0.36],
    [0.75, 0.3],
  ] as const) {
    const g = hoja.clone();
    g.scale(0.09, 0.022, largo);
    g.translate(0, 0, largo * 0.85);
    g.rotateY(ang);
    // lookAt orienta +Z desde el objetivo hacia el ojo: se invierte para que la cola siga la tangente.
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), tangente.clone().negate(), new THREE.Vector3(0, 0, 1));
    g.applyMatrix4(m);
    g.translate(fin.x, fin.y, fin.z);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([colAbanico.r, colAbanico.g, colAbanico.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    cola.push(g);
  }

  // Antenas
  const cabeza = curva.getPointAt(0);
  const haciaAdelante = curva.getTangentAt(0).negate();
  const antenas = [0.35, -0.2].map((desvio, k) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const s = i / 8;
      pts.push(
        cabeza
          .clone()
          .addScaledVector(haciaAdelante, s * (1.25 + k * 0.3))
          .add(new THREE.Vector3(s * desvio, -s * s * 0.9, s * 0.25 * (k ? -1 : 1))),
      );
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.011, 6, false);
  });

  // Ojo: pequeño y a un costado, como en un camarón real
  const ojo = new THREE.SphereGeometry(0.03, 14, 10);
  const pOjo = curva.getPointAt(0.04);
  ojo.translate(pOjo.x - 0.01, pOjo.y + 0.06, pOjo.z + 0.21);

  // Rostro: la espina frontal del caparazón
  const rostro = new THREE.ConeGeometry(0.05, 0.5, 10);
  rostro.translate(0, 0.25, 0);
  rostro.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), haciaAdelante.clone().normalize()));
  const normalCabeza = new THREE.Vector3(cabeza.x, cabeza.y, 0).normalize();
  rostro.translate(cabeza.x + normalCabeza.x * 0.12, cabeza.y + normalCabeza.y * 0.12, cabeza.z);
  {
    const n = rostro.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = new THREE.Color('#e2502a');
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    rostro.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }

  return { cuerpo, cola, antenas, ojo, rostro };
}

/* ───────────── brasas ───────────── */

export function materialBrasas() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTiempo: { value: 0 },
      uAltura: { value: 9 },
      uPixel: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTiempo;
      uniform float uAltura;
      uniform float uPixel;
      attribute float aVel;
      attribute float aFase;
      attribute float aTam;
      varying float vVida;
      varying float vFase;
      void main() {
        vec3 p = position;
        float y = mod(p.y + uTiempo * aVel + aFase * uAltura, uAltura);
        vVida = y / uAltura;
        vFase = aFase;
        p.y = y - uAltura * 0.5;
        p.x += sin(uTiempo * 0.6 + aFase * 12.0) * 0.25 * vVida;
        p.z += cos(uTiempo * 0.5 + aFase * 9.0) * 0.18 * vVida;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aTam * uPixel * (14.0 / -mv.z) * (1.0 - vVida * 0.6);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTiempo;
      varying float vVida;
      varying float vFase;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float nucleo = smoothstep(0.5, 0.0, d);
        nucleo *= nucleo;
        float parpadeo = 0.65 + 0.35 * sin(uTiempo * (3.0 + vFase * 5.0) + vFase * 40.0);
        vec3 ambar = vec3(1.0, 0.72, 0.32);
        vec3 brasa = vec3(0.95, 0.28, 0.08);
        vec3 col = mix(ambar, brasa, vVida);
        float alfa = nucleo * parpadeo * smoothstep(0.0, 0.08, vVida) * (1.0 - smoothstep(0.7, 1.0, vVida));
        gl_FragColor = vec4(col * alfa, alfa);
      }
    `,
  });
}

export function geometriaBrasas(cuantas: number, ancho: number, alto: number, fondo: number, centroX: number) {
  const r = aleatorio(23);
  const pos = new Float32Array(cuantas * 3);
  const vel = new Float32Array(cuantas);
  const fase = new Float32Array(cuantas);
  const tam = new Float32Array(cuantas);
  for (let i = 0; i < cuantas; i++) {
    pos[i * 3] = centroX + (r() - 0.5) * ancho;
    pos[i * 3 + 1] = 0;
    pos[i * 3 + 2] = (r() - 0.65) * fondo;
    vel[i] = 0.25 + r() * 0.55;
    fase[i] = r();
    tam[i] = 0.6 + Math.pow(r(), 3) * 2.6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aVel', new THREE.BufferAttribute(vel, 1));
  g.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
  g.setAttribute('aTam', new THREE.BufferAttribute(tam, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(centroX, 0, 0), 40);
  return g;
}
