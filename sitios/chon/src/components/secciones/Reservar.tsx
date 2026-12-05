'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import { cn } from '@/lib/cn';
import { enlaceWhatsApp, whatsappDeSucursal } from '@/lib/enlaces';
import { fechaLarga, hora12, horariosDelDia, hoyISO } from '@/lib/horario';
import { useExperiencia } from '../Experiencia';
import { Boton, Flecha, Pendiente } from '../ui/base';
import { Revelar, RotuloSeccion, Titular } from '../ui/Revelar';

type Canal = 'endpoint' | 'whatsapp' | 'correo' | null;
type Estado =
  | { tipo: 'editando' }
  | { tipo: 'enviando' }
  | { tipo: 'abierto'; canal: 'whatsapp' | 'correo'; enlace: string }
  | { tipo: 'recibida' }
  | { tipo: 'error' }
  | { tipo: 'sinCanal'; mensaje: string };

interface Datos {
  nombre: string;
  telefono: string;
  personas: number;
  fecha: string;
  hora: string;
  sucursalId: string;
  comentarios: string;
}

const SUCS = RESTAURANTE.sucursales;
const nombreSucursal = (id: string) => {
  const i = SUCS.findIndex((s) => s.id === id);
  return SUCS[i]?.nombre ?? (SUCS.length > 1 ? `Sucursal ${i + 1}` : null);
};

function mensajeDe(d: Datos) {
  const suc = nombreSucursal(d.sucursalId);
  return [
    `Hola ${RESTAURANTE.nombre}, quiero solicitar una reservación:`,
    `• Nombre: ${d.nombre}`,
    `• Personas: ${d.personas}`,
    `• Fecha: ${fechaLarga(d.fecha)}`,
    `• Hora: ${hora12(d.hora)}`,
    suc ? `• Sucursal: ${suc}` : null,
    `• Teléfono: ${d.telefono}`,
    d.comentarios ? `• Comentarios: ${d.comentarios}` : null,
    '',
    'Quedo en espera de su confirmación. ¡Gracias!',
  ]
    .filter((x) => x !== null)
    .join('\n');
}

function Campo({
  etiqueta,
  error,
  children,
  htmlFor,
  className,
}: {
  etiqueta: string;
  error?: string;
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col', className)}>
      <label htmlFor={htmlFor} className="rotulo text-ceniza">
        {etiqueta}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-[13px] text-ambar"
            id={htmlFor ? `${htmlFor}-error` : undefined}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const claseCampo =
  'mt-2 h-12 w-full border-b border-sal/20 bg-transparent font-display text-[24px] text-sal outline-none focus-visible:outline-none transition-colors placeholder:text-sal/25 focus:border-llama aria-[invalid=true]:border-ambar';

export function Reservar() {
  const { prellenado } = useExperiencia();
  const uid = useId();
  const [d, setD] = useState<Datos>({
    nombre: '',
    telefono: '',
    personas: 2,
    fecha: '',
    hora: '',
    sucursalId: SUCS[0].id,
    comentarios: '',
  });
  const [errores, setErrores] = useState<Partial<Record<keyof Datos, string>>>({});
  const [estado, setEstado] = useState<Estado>({ tipo: 'editando' });
  const [hoy, setHoy] = useState('');

  useEffect(() => setHoy(hoyISO()), []);

  // Datos que llegan desde un platillo o una sucursal
  useEffect(() => {
    if (!prellenado.marca) return;
    setD((x) => ({
      ...x,
      sucursalId: prellenado.sucursalId ?? x.sucursalId,
      comentarios: prellenado.nota ? (x.comentarios ? `${x.comentarios}\n${prellenado.nota}` : prellenado.nota) : x.comentarios,
    }));
    setEstado({ tipo: 'editando' });
  }, [prellenado]);

  const sucursal = SUCS.find((s) => s.id === d.sucursalId) ?? SUCS[0];
  const horas = useMemo(
    () => (sucursal.horarios ? horariosDelDia(sucursal.horarios, d.fecha, RESTAURANTE.reservaciones.intervaloMinutos) : []),
    [sucursal, d.fecha],
  );

  const canal: Canal = RESTAURANTE.reservaciones.endpoint
    ? 'endpoint'
    : whatsappDeSucursal(sucursal)
      ? 'whatsapp'
      : RESTAURANTE.contacto.correo
        ? 'correo'
        : null;

  if (RESTAURANTE.reservaciones.habilitadas === false) return null;
  if (!canal && !RESTAURANTE.mostrarPendientes) return null;

  const cambiar = <K extends keyof Datos>(k: K, v: Datos[K]) => {
    setD((x) => ({ ...x, [k]: v, ...(k === 'fecha' ? { hora: '' } : {}) }));
    if (errores[k]) setErrores((e) => ({ ...e, [k]: undefined }));
  };

  const validar = () => {
    const e: typeof errores = {};
    if (d.nombre.trim().length < 2) e.nombre = 'Escribe tu nombre.';
    if (d.telefono.replace(/\D/g, '').length < 10) e.telefono = 'Escribe un teléfono de 10 dígitos.';
    if (!d.fecha) e.fecha = 'Elige una fecha.';
    else if (hoy && d.fecha < hoy) e.fecha = 'Elige una fecha a partir de hoy.';
    if (!d.hora) e.hora = 'Elige una hora.';
    setErrores(e);
    const primero = Object.keys(e)[0];
    if (primero) document.getElementById(`${uid}-${primero}`)?.focus();
    return !primero;
  };

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    const mensaje = mensajeDe(d);

    if (canal === 'endpoint') {
      setEstado({ tipo: 'enviando' });
      try {
        const r = await fetch(RESTAURANTE.reservaciones.endpoint!, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...d, sucursal: nombreSucursal(d.sucursalId), mensaje }),
        });
        setEstado(r.ok ? { tipo: 'recibida' } : { tipo: 'error' });
      } catch {
        setEstado({ tipo: 'error' });
      }
      return;
    }
    if (canal === 'whatsapp') {
      const enlace = enlaceWhatsApp(whatsappDeSucursal(sucursal)!, mensaje);
      window.open(enlace, '_blank', 'noopener,noreferrer');
      setEstado({ tipo: 'abierto', canal, enlace });
      return;
    }
    if (canal === 'correo') {
      const enlace = `mailto:${RESTAURANTE.contacto.correo}?subject=${encodeURIComponent(
        `Solicitud de reservación · ${d.personas} personas · ${d.fecha}`,
      )}&body=${encodeURIComponent(mensaje)}`;
      window.location.href = enlace;
      setEstado({ tipo: 'abierto', canal, enlace });
      return;
    }
    setEstado({ tipo: 'sinCanal', mensaje });
  };

  const err = (k: keyof Datos) =>
    errores[k] ? { 'aria-invalid': true as const, 'aria-describedby': `${uid}-${k}-error` } : {};

  return (
    <section id="reservar" aria-labelledby="reservar-titulo" className="relative overflow-hidden bg-carbon py-[clamp(96px,13vw,200px)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(55% 45% at 15% 85%, rgba(232,87,31,.16), transparent 70%)' }}
      />
      <div className="contenedor relative grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <RotuloSeccion numero="05" texto="Reservaciones" />
          <Titular texto="Reserva tu *mesa*." className="mt-6 text-[clamp(56px,8vw,128px)] text-sal" />
          <span id="reservar-titulo" className="sr-only">
            Reservar mesa
          </span>
          <Revelar retraso={0.15}>
            <ol className="mt-12 space-y-0 border-t border-sal/10">
              {[
                ['Llenas la solicitud', 'Personas, fecha, hora y tus datos.'],
                [
                  canal === 'endpoint'
                    ? `La recibe ${RESTAURANTE.nombre}`
                    : canal === 'correo'
                      ? 'Se envía por correo'
                      : canal === 'whatsapp'
                        ? 'Se envía por WhatsApp'
                        : `Llega a ${RESTAURANTE.nombre}`,
                  'Con todos los datos, lista para revisar.',
                ],
                [`${RESTAURANTE.nombre} te confirma`, 'Tu mesa queda reservada cuando el restaurante te responde.'],
              ].map(([t, x], i) => (
                <li key={t} className="grid grid-cols-[40px_1fr] gap-4 border-b border-sal/10 py-5">
                  <span className="cifra text-[26px] leading-none text-llama">{i + 1}</span>
                  <span>
                    <span className="block text-[17px] text-sal">{t}</span>
                    <span className="mt-1 block text-[14px] text-ceniza">{x}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Revelar>
          {RESTAURANTE.mostrarPendientes && (RESTAURANTE.reservaciones.habilitadas === null || !canal) && (
            <Revelar retraso={0.25} className="mt-8 flex flex-wrap gap-2">
              {RESTAURANTE.reservaciones.habilitadas === null && <Pendiente campo="¿Aceptan reservaciones?" />}
              {!canal && <Pendiente campo="WhatsApp o correo de reservaciones" />}
            </Revelar>
          )}
        </div>

        <Revelar retraso={0.1} className="lg:col-span-7">
          <div className="relative rounded-[28px] border border-sal/10 bg-carbon-2/90 p-6 backdrop-blur sm:p-10 lg:p-12">
            <AnimatePresence mode="wait">
              {estado.tipo === 'editando' || estado.tipo === 'enviando' || estado.tipo === 'error' ? (
                <motion.form
                  key="form"
                  noValidate
                  onSubmit={enviar}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid gap-x-8 gap-y-9 sm:grid-cols-2"
                >
                  <Campo etiqueta="Nombre" htmlFor={`${uid}-nombre`} error={errores.nombre} className="sm:col-span-2">
                    <input
                      id={`${uid}-nombre`}
                      value={d.nombre}
                      onChange={(e) => cambiar('nombre', e.target.value)}
                      autoComplete="name"
                      placeholder="Tu nombre"
                      className={claseCampo}
                      {...err('nombre')}
                    />
                  </Campo>

                  <Campo etiqueta="Personas" htmlFor={`${uid}-personas`}>
                    <div className="mt-2 flex h-12 items-center justify-between border-b border-sal/20">
                      <button
                        type="button"
                        onClick={() => cambiar('personas', Math.max(1, d.personas - 1))}
                        className="grid h-10 w-10 place-items-center rounded-full border border-sal/15 text-sal transition-colors hover:border-llama disabled:opacity-30"
                        disabled={d.personas <= 1}
                        aria-label="Una persona menos"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <output id={`${uid}-personas`} aria-live="polite" className="font-display text-[28px] text-sal">
                        {d.personas} <span className="text-[18px] text-sal-2">{d.personas === 1 ? 'persona' : 'personas'}</span>
                      </output>
                      <button
                        type="button"
                        onClick={() => cambiar('personas', Math.min(RESTAURANTE.reservaciones.maxPersonas, d.personas + 1))}
                        className="grid h-10 w-10 place-items-center rounded-full border border-sal/15 text-sal transition-colors hover:border-llama disabled:opacity-30"
                        disabled={d.personas >= RESTAURANTE.reservaciones.maxPersonas}
                        aria-label="Una persona más"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </Campo>

                  <Campo etiqueta="Teléfono" htmlFor={`${uid}-telefono`} error={errores.telefono}>
                    <input
                      id={`${uid}-telefono`}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={d.telefono}
                      onChange={(e) => cambiar('telefono', e.target.value)}
                      placeholder="10 dígitos"
                      className={claseCampo}
                      {...err('telefono')}
                    />
                  </Campo>

                  <Campo etiqueta="Fecha" htmlFor={`${uid}-fecha`} error={errores.fecha}>
                    <input
                      id={`${uid}-fecha`}
                      type="date"
                      min={hoy || undefined}
                      value={d.fecha}
                      onChange={(e) => cambiar('fecha', e.target.value)}
                      className={cn(claseCampo, '[color-scheme:dark]')}
                      {...err('fecha')}
                    />
                  </Campo>

                  <Campo etiqueta="Hora" htmlFor={`${uid}-hora`} error={errores.hora}>
                    {sucursal.horarios ? (
                      <select
                        id={`${uid}-hora`}
                        value={d.hora}
                        onChange={(e) => cambiar('hora', e.target.value)}
                        disabled={!d.fecha}
                        className={cn(claseCampo, 'appearance-none disabled:opacity-40')}
                        {...err('hora')}
                      >
                        <option value="">{d.fecha ? (horas.length ? 'Elige una hora' : 'Sin servicio ese día') : 'Primero la fecha'}</option>
                        {horas.map((h) => (
                          <option key={h} value={h}>
                            {hora12(h)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`${uid}-hora`}
                        type="time"
                        step={RESTAURANTE.reservaciones.intervaloMinutos * 60}
                        value={d.hora}
                        onChange={(e) => cambiar('hora', e.target.value)}
                        className={cn(claseCampo, '[color-scheme:dark]')}
                        {...err('hora')}
                      />
                    )}
                  </Campo>

                  {SUCS.length > 1 && (
                    <Campo etiqueta="Sucursal" htmlFor={`${uid}-sucursal`} className="sm:col-span-2">
                      <select
                        id={`${uid}-sucursal`}
                        value={d.sucursalId}
                        onChange={(e) => cambiar('sucursalId', e.target.value)}
                        className={cn(claseCampo, 'appearance-none')}
                      >
                        {SUCS.map((s, i) => (
                          <option key={s.id} value={s.id}>
                            {s.nombre ?? `Sucursal ${i + 1}`}
                          </option>
                        ))}
                      </select>
                    </Campo>
                  )}

                  <Campo etiqueta="Comentarios (opcional)" htmlFor={`${uid}-comentarios`} className="sm:col-span-2">
                    <textarea
                      id={`${uid}-comentarios`}
                      value={d.comentarios}
                      onChange={(e) => cambiar('comentarios', e.target.value)}
                      rows={2}
                      placeholder="Cumpleaños, silla para bebé, platillo que te interesa…"
                      className={cn(claseCampo, 'h-auto resize-none py-2 text-[20px] leading-snug')}
                    />
                  </Campo>

                  <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="max-w-[40ch] text-[13px] leading-relaxed text-ceniza">
                      Es una solicitud: tu mesa queda confirmada cuando {RESTAURANTE.nombre} te responde.
                    </p>
                    <Boton type="submit" disabled={estado.tipo === 'enviando'} icono={<Flecha />}>
                      {estado.tipo === 'enviando'
                        ? 'Enviando…'
                        : canal === 'whatsapp'
                          ? 'Enviar por WhatsApp'
                          : canal === 'correo'
                            ? 'Enviar por correo'
                            : 'Solicitar reservación'}
                    </Boton>
                  </div>
                  {estado.tipo === 'error' && (
                    <p role="alert" className="text-[14px] text-ambar sm:col-span-2">
                      No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo.
                    </p>
                  )}
                </motion.form>
              ) : (
                <motion.div
                  key="estado"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  role="status"
                  className="flex min-h-[420px] flex-col justify-center"
                >
                  {estado.tipo === 'abierto' && (
                    <>
                      <p className="rotulo text-llama">Solicitud lista</p>
                      <p className="display mt-4 text-[clamp(40px,4.6vw,64px)] text-sal">
                        Envíala desde {estado.canal === 'whatsapp' ? 'WhatsApp' : 'tu correo'}.
                      </p>
                      <p className="mt-5 max-w-[46ch] text-[16px] leading-relaxed text-sal-2">
                        Abrimos {estado.canal === 'whatsapp' ? 'WhatsApp' : 'tu correo'} con todos los datos. Tu mesa queda
                        confirmada cuando {RESTAURANTE.nombre} te responda.
                      </p>
                      <div className="mt-8 flex flex-wrap gap-3">
                        <Boton href={estado.enlace} target="_blank" rel="noopener noreferrer" icono={<Flecha direccion="diagonal" />}>
                          Abrir de nuevo
                        </Boton>
                        <Boton variante="linea" onClick={() => setEstado({ tipo: 'editando' })}>
                          Editar solicitud
                        </Boton>
                      </div>
                    </>
                  )}
                  {estado.tipo === 'recibida' && (
                    <>
                      <p className="rotulo text-llama">Solicitud recibida</p>
                      <p className="display mt-4 text-[clamp(40px,4.6vw,64px)] text-sal">Gracias, {d.nombre.split(' ')[0]}.</p>
                      <p className="mt-5 max-w-[46ch] text-[16px] leading-relaxed text-sal-2">
                        {RESTAURANTE.nombre} recibió tu solicitud y te contactará al {d.telefono} para confirmarla.
                      </p>
                      <div className="mt-8">
                        <Boton variante="linea" onClick={() => setEstado({ tipo: 'editando' })}>
                          Hacer otra solicitud
                        </Boton>
                      </div>
                    </>
                  )}
                  {estado.tipo === 'sinCanal' && (
                    <>
                      <Pendiente campo="Canal de reservaciones" />
                      <p className="display mt-6 text-[clamp(34px,3.8vw,52px)] text-sal">Así llegará la solicitud.</p>
                      <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-sal-2">
                        El formulario funciona; solo falta el WhatsApp, el correo o el sistema de reservaciones de{' '}
                        {RESTAURANTE.nombre}. En cuanto se capture en <code className="font-mono text-[13px]">restaurante.ts</code>, este
                        mensaje se envía ahí. No se ha reservado ninguna mesa.
                      </p>
                      <pre className="mt-6 max-h-[260px] overflow-auto whitespace-pre-wrap rounded-2xl border border-sal/10 bg-carbon p-5 font-mono text-[13px] leading-relaxed text-sal-2" data-lenis-prevent>
                        {estado.mensaje}
                      </pre>
                      <div className="mt-6">
                        <Boton variante="linea" onClick={() => setEstado({ tipo: 'editando' })}>
                          Volver al formulario
                        </Boton>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Revelar>
      </div>
    </section>
  );
}
