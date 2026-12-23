import type { Metadata, Viewport } from "next";
import { PORTADA } from "@/contenido/marca";
import { SITIO } from "@/servidor/entorno";
import { texto, titulo } from "./fuentes";
import "./globals.css";

const descripcion = "Cuéntanos sobre tu negocio y recibe una propuesta web diseñada para ti. Toma de 3 a 5 minutos.";

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: "Solicita tu propuesta web | VANTIA", template: "%s | VANTIA" },
  description: descripcion,
  openGraph: { title: PORTADA.titulo, description: descripcion, siteName: "VANTIA", locale: "es_MX", type: "website", images: [{ url: "/og.png", width: 1200, height: 630, alt: "VANTIA. Construyamos algo extraordinario." }] },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${titulo.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
