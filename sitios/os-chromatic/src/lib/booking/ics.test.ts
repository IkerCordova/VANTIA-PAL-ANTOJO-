import { describe, expect, it } from 'vitest';
import { bookingIcs } from './ics';

describe('bookingIcs', () => {
  const ics = bookingIcs({ uid: 'x@os', start: Date.UTC(2027, 0, 12, 18), end: Date.UTC(2027, 0, 12, 21), title: 'Sesión; tatuaje, color', description: 'Folio CITA-ABC234\nhttps://ejemplo.mx/reserva', location: 'Tepic, Nayarit' });
  it('usa horas UTC y saltos CRLF', () => {
    expect(ics).toContain('DTSTART:20270112T180000Z\r\n');
    expect(ics).toContain('DTEND:20270112T210000Z\r\n');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
  it('escapa comas, punto y coma y saltos de línea', () => {
    expect(ics).toContain('SUMMARY:Sesión\\; tatuaje\\, color');
    expect(ics).toContain('Folio CITA-ABC234\\nhttps');
  });
  it('ninguna línea pasa de 75 octetos', () => {
    for (const line of ics.split('\r\n')) expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
  });
  it('marca cancelación', () => {
    const c = bookingIcs({ uid: 'x', start: 0, end: 1, title: 't', description: 'd', location: 'l', cancelled: true });
    expect(c).toContain('METHOD:CANCEL');
    expect(c).toContain('STATUS:CANCELLED');
  });
});
