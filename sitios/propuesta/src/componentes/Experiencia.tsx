"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import { ETAPAS, dosDigitos } from "@/contenido/etapas";
import { MARCA } from "@/contenido/marca";
import { borrarBorrador, leerBorrador, type Borrador } from "@/lib/borrador";
import { VALORES_INICIALES } from "@/lib/esquema";
import { legible } from "@/lib/telefono";
import { Confirmacion } from "./Confirmacion";
import { Intro } from "./entrada/Intro";
import { Portada } from "./entrada/Portada";
import { Cortina, useCortina } from "./formulario/Cortina";
import type { Enviada } from "./formulario/Formulario";

// El formulario se descarga aparte, mientras se ve la portada.
const cargar = () => import("./formulario/Formulario");
const Formulario = dynamic(cargar, { ssr: false });

type Fase = { en: "portada" } | { en: "formulario"; paso: string } | { en: "final"; enviada: Enviada };

export function Experiencia() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Cortina><Escena /></Cortina>
      </MotionConfig>
    </LazyMotion>
  );
}

function Escena() {
  const cruzar = useCortina();
  const comenzando = useRef(false);
  const [introLista, setIntroLista] = useState(false);
  const [fase, setFase] = useState<Fase>({ en: "portada" });
  const [borrador, setBorrador] = useState<Borrador | null>(null);

  const alTerminarIntro = useCallback(() => {
    setBorrador(leerBorrador());
    setIntroLista(true);
    void cargar();
  }, []);

  const comenzar = (desde: Borrador | null) => {
    if (comenzando.current) return;
    comenzando.current = true;
    const paso = desde?.paso || "nombre";
    const etapa = Math.min(desde?.etapa ?? 0, ETAPAS.length - 1);
    void cargar();
    void cruzar({ numero: dosDigitos(etapa + 1), titulo: ETAPAS[etapa]!.titulo }, () => {
      comenzando.current = false;
      window.history.pushState({ vantiaPaso: paso }, "");
      window.scrollTo({ top: 0, behavior: "instant" });
      setFase({ en: "formulario", paso });
    });
  };

  const alSalir = useCallback(() => {
    setBorrador(leerBorrador());
    window.scrollTo({ top: 0, behavior: "instant" });
    setFase({ en: "portada" });
  }, []);

  const alEnviar = useCallback(
    (enviada: Enviada) => {
      setBorrador(null);
      void cruzar(null, () => {
        window.scrollTo({ top: 0, behavior: "instant" });
        setFase({ en: "final", enviada });
      });
    },
    [cruzar],
  );

  // Con la solicitud enviada, "atrás" lleva al inicio y no a un formulario vacío.
  useEffect(() => {
    if (fase.en !== "final") return;
    window.addEventListener("popstate", alSalir);
    return () => window.removeEventListener("popstate", alSalir);
  }, [fase.en, alSalir]);

  if (fase.en === "formulario") {
    return <Formulario iniciales={borrador?.respuestas ?? VALORES_INICIALES} pasoInicial={fase.paso} alSalir={alSalir} alEnviar={alEnviar} />;
  }
  if (fase.en === "final") return <Confirmacion enviada={fase.enviada} alTerminar={alSalir} />;
  return (
    <>
      <Portada
        visible={introLista}
        hayBorrador={!!borrador}
        alComenzar={() => comenzar(borrador)}
        alReiniciar={() => {
          borrarBorrador();
          setBorrador(null);
          comenzar(null);
        }}
      />
      {!introLista && <Intro alTerminar={alTerminarIntro} />}
      <noscript>
        <style>{`[data-intro]{display:none!important}main *{opacity:1!important;transform:none!important}`}</style>
        <p style={{ position: "fixed", insetInline: 0, bottom: 0, zIndex: 60, padding: 20, background: "#000", color: "#fff" }}>
          Activa JavaScript para llenar el formulario, o escríbenos por WhatsApp al {legible(MARCA.whatsapp)}.
        </p>
      </noscript>
    </>
  );
}
