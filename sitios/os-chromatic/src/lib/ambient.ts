/**
 * Ambiente sonoro opcional (apagado por defecto).
 *
 * Se sintetiza en el navegador con Web Audio: un zumbido grave que respira y un rumor de
 * agua filtrado. No descarga archivos y solo arranca con un gesto del usuario (el botón
 * "Sonido"), como exigen los navegadores.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let on = false;
const listeners = new Set<(on: boolean) => void>();

export const isSoundOn = () => on;

export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function build() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  const c = new AC();
  const m = c.createGain();
  m.gain.value = 0;
  m.connect(c.destination);

  // Zumbido: tres osciladores apenas desafinados detrás de un filtro que se abre y se cierra.
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  lp.Q.value = 0.8;
  lp.connect(m);
  [
    [55, 'sine', 0.22, -5],
    [82.41, 'sine', 0.12, 4],
    [110, 'triangle', 0.045, 7],
  ].forEach(([f, type, g, detune]) => {
    const o = c.createOscillator();
    o.type = type as OscillatorType;
    o.frequency.value = f as number;
    o.detune.value = detune as number;
    const gain = c.createGain();
    gain.gain.value = g as number;
    o.connect(gain).connect(lp);
    o.start();
  });
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.045;
  const depth = c.createGain();
  depth.gain.value = 160;
  lfo.connect(depth).connect(lp.frequency);
  lfo.start();

  // Agua: ruido marrón por un pasabanda.
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.2;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 520;
  bp.Q.value = 0.5;
  const ng = c.createGain();
  ng.gain.value = 0.07;
  src.connect(bp).connect(ng).connect(m);
  src.start();

  ctx = c;
  master = m;
}

export async function setSound(next: boolean) {
  if (next && !ctx) build();
  if (!ctx || !master) return;
  if (next) await ctx.resume();
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(next ? 0.45 : 0, now, next ? 1.1 : 0.35);
  on = next;
  listeners.forEach((fn) => fn(on));
  if (!next) {
    window.setTimeout(() => {
      if (!on) void ctx?.suspend();
    }, 1800);
  }
}
