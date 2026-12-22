import localFont from "next/font/local";

/** Archivo en su ancho expandido (títulos) y Geist (texto): las tipografías de VANTIA. */
export const titulo = localFont({
  src: "../fuentes/archivo-expandida.woff2",
  weight: "400 700",
  variable: "--fuente-titulo",
  display: "swap",
  adjustFontFallback: "Arial",
});
export const texto = localFont({
  src: "../fuentes/geist.woff2",
  weight: "100 900",
  variable: "--fuente-texto",
  display: "swap",
  adjustFontFallback: "Arial",
});
