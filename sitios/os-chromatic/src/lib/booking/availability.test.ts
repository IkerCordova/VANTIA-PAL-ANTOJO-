import { describe, expect, it } from 'vitest';
import { computeAvailability, isSlotAvailable } from './availability';
import { dateKeyIn, formatTime, timeKeyIn, zonedToUtc } from './time';

const TEPIC = 'America/Mazatlan';
const GDL = 'America/Mexico_City';

const base = {
  timezone: TEPIC,
  durationMinutes: 180,
  slotIntervalMinutes: 60,
  bufferMinutes: 30,
  minNoticeHours: 24,
  maxAdvanceDays: 60,
  // Martes a sábado, 11:00–19:00
  schedule: [2, 3, 4, 5, 6].map((weekday) => ({ weekday, start_time: '11:00', end_time: '19:00' })),
  timeOff: [],
  bookings: [],
};

// Lunes 4 de enero de 2027, 10:00 en Tepic
const NOW = zonedToUtc('2027-01-04', '10:00', TEPIC);

describe('zonas horarias', () => {
  it('convierte la hora de Tepic (UTC−7) y de Guadalajara (UTC−6) a UTC', () => {
    expect(new Date(zonedToUtc('2027-01-05', '11:00', TEPIC)).toISOString()).toBe('2027-01-05T18:00:00.000Z');
    expect(new Date(zonedToUtc('2027-01-05', '11:00', GDL)).toISOString()).toBe('2027-01-05T17:00:00.000Z');
  });

  it('vuelve a la fecha y hora local', () => {
    const t = zonedToUtc('2027-03-10', '18:30', TEPIC);
    expect(dateKeyIn(TEPIC, t)).toBe('2027-03-10');
    expect(timeKeyIn(TEPIC, t)).toBe('18:30');
    expect(formatTime(t, TEPIC)).toMatch(/6:30/);
  });

  it('maneja zonas con horario de verano', () => {
    const t = zonedToUtc('2027-07-01', '12:00', 'America/Los_Angeles');
    expect(new Date(t).toISOString()).toBe('2027-07-01T19:00:00.000Z');
  });
});

describe('disponibilidad', () => {
  it('respeta días laborales, duración y anticipación mínima', () => {
    const days = computeAvailability({ ...base, now: NOW, from: '2027-01-04', to: '2027-01-10' });
    const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
    expect(byDate['2027-01-04'].closed).toBe(true); // lunes
    expect(byDate['2027-01-10'].closed).toBe(true); // domingo
    // Martes: la anticipación de 24 h deja fuera las 11:00 y abre desde las 10:00 del martes → primera 11:00
    const martes = byDate['2027-01-05'].slots.map((s) => timeKeyIn(TEPIC, s.start));
    expect(martes).toEqual(['11:00', '12:00', '13:00', '14:00', '15:00', '16:00']);
  });

  it('no ofrece horarios encimados con una cita ni dentro del margen', () => {
    const cita = { start: zonedToUtc('2027-01-06', '13:00', TEPIC), end: zonedToUtc('2027-01-06', '16:00', TEPIC) };
    const [dia] = computeAvailability({ ...base, now: NOW, from: '2027-01-06', to: '2027-01-06', bookings: [cita] });
    const horas = dia.slots.map((s) => timeKeyIn(TEPIC, s.start));
    // 11:00 terminaría 14:00 (choca). 16:00 cae dentro del margen de 30 min. 17:00 no cabe (terminaría 20:00).
    expect(horas).toEqual([]);
    expect(dia.full).toBe(true);
    const [libre] = computeAvailability({ ...base, durationMinutes: 60, now: NOW, from: '2027-01-06', to: '2027-01-06', bookings: [cita] });
    expect(libre.slots.map((s) => timeKeyIn(TEPIC, s.start))).toEqual(['11:00', '17:00', '18:00']);
  });

  it('un día sin horarios solo por la anticipación mínima no se marca como lleno', () => {
    // Martes 10:00 + 48 h = jueves 10:00: el martes y el miércoles quedan fuera del plazo, sin ninguna cita.
    const days = computeAvailability({ ...base, minNoticeHours: 48, now: zonedToUtc('2027-01-05', '10:00', TEPIC), from: '2027-01-05', to: '2027-01-07' });
    expect(days[0].slots).toEqual([]);
    expect(days[0].full).toBe(false);
    expect(days[0].closed).toBe(false);
    expect(days[2].slots.length).toBeGreaterThan(0);
  });

  it('respeta bloqueos de día completo y parciales', () => {
    const completo = { start: zonedToUtc('2027-01-07', '00:00', TEPIC), end: zonedToUtc('2027-01-08', '00:00', TEPIC) };
    const parcial = { start: zonedToUtc('2027-01-08', '11:00', TEPIC), end: zonedToUtc('2027-01-08', '15:00', TEPIC) };
    const days = computeAvailability({ ...base, now: NOW, from: '2027-01-07', to: '2027-01-08', timeOff: [completo, parcial] });
    expect(days[0].closed).toBe(true);
    expect(days[1].slots.map((s) => timeKeyIn(TEPIC, s.start))).toEqual(['15:00', '16:00']);
  });

  it('no permite reservar más allá del horizonte', () => {
    const days = computeAvailability({ ...base, maxAdvanceDays: 3, now: NOW, from: '2027-01-05', to: '2027-01-09' });
    expect(days.find((d) => d.date === '2027-01-08')?.closed).toBe(true);
    expect(days.find((d) => d.date === '2027-01-07')?.slots.length).toBeGreaterThan(0);
  });

  it('valida un horario puntual con las mismas reglas', () => {
    const ok = zonedToUtc('2027-01-06', '12:00', TEPIC);
    const fuera = zonedToUtc('2027-01-06', '12:30', TEPIC);
    expect(isSlotAvailable({ ...base, now: NOW }, ok)).toBe(true);
    expect(isSlotAvailable({ ...base, now: NOW }, fuera)).toBe(false);
  });
});
