import type { Metadata } from "next";
import { Experiencia } from "@/componentes/Experiencia";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Inicio() {
  return <Experiencia />;
}
