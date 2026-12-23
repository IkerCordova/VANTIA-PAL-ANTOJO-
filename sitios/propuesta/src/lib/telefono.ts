import { paisDe } from "@/contenido/paises";

/**
 * Convierte lo que escribió el prospecto en un número internacional sin signos,
 * que es lo que necesita wa.me. Devuelve null si no parece un número completo.
 * Acepta el número local ("311 123 4567") o con código de país ("+52 1 311…").
 */
export function aInternacional(codigoPais: string, texto: string): string | null {
  const conPrefijo = /^\s*(\+|00)/.test(texto);
  let n = texto.replace(/\D/g, "");
  if (conPrefijo) n = n.replace(/^00/, "");
  const lada = paisDe(codigoPais)?.lada;
  if (!lada) return null;

  if (!conPrefijo) {
    if (codigoPais === "MX") {
      n = n.replace(/^0(?:1|44|45)(?=\d{10}$)/, "");
      if (n.length === 10) n = `52${n}`;
      else if (!/^521?\d{10}$/.test(n)) return null;
    } else if (lada === "1") {
      if (n.length === 10) n = `1${n}`;
      else if (!/^1\d{10}$/.test(n)) return null;
    } else {
      n = n.replace(/^0+/, "");
      if (n.length < 6 || n.length > 12) return null;
      // WhatsApp pide un 9 entre el código de Argentina y el celular.
      n = codigoPais === "AR" && n.length === 10 ? `549${n}` : `${lada}${n}`;
    }
  }
  // El "1" para celulares de México dejó de usarse y WhatsApp ya no lo reconoce.
  n = n.replace(/^521(?=\d{10}$)/, "52");
  if (/^52/.test(n) && n.length !== 12) return null;
  return /^[1-9]\d{6,14}$/.test(n) ? n : null;
}

/** 523111390156 → +52 311 139 0156 */
export function legible(numero: string): string {
  const mx = /^52(\d{3})(\d{3})(\d{4})$/.exec(numero);
  if (mx) return `+52 ${mx[1]} ${mx[2]} ${mx[3]}`;
  const us = /^1(\d{3})(\d{3})(\d{4})$/.exec(numero);
  if (us) return `+1 ${us[1]} ${us[2]} ${us[3]}`;
  return `+${numero}`;
}

export const enlaceWhatsApp = (numero: string, mensaje?: string) =>
  `https://wa.me/${numero}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ""}`;
