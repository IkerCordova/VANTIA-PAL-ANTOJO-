import { describe, expect, it } from "vitest";
import { aCsv, celda } from "@/lib/csv";
import { normalizarUrl, urlCorta } from "@/lib/enlaces";
import { aInternacional, legible } from "@/lib/telefono";
import { fechaRelativa } from "@/lib/fechas";
import { PAISES } from "@/contenido/paises";

describe("WhatsApp", () => {
  it.each([
    ["MX", "311 139 0156", "523111390156"],
    ["MX", "(311) 139-0156", "523111390156"],
    ["MX", "+52 1 311 139 0156", "523111390156"],
    ["MX", "5213111390156", "523111390156"],
    ["MX", "044 311 139 0156", "523111390156"],
    ["US", "(619) 555-0134", "16195550134"],
    ["MX", "+1 619 555 0134", "16195550134"],
    ["AR", "11 2345 6789", "5491123456789"],
    ["ES", "612 34 56 78", "34612345678"],
    ["CO", "0057 300 123 4567", "573001234567"],
  ])("%s %s → %s", (pais, texto, esperado) => expect(aInternacional(pais, texto)).toBe(esperado));

  it.each([["MX", "311 139 015"], ["MX", "+52 311"], ["MX", "abc"], ["US", "12345"], ["XX", "3111390156"]])(
    "rechaza %s %s",
    (pais, texto) => expect(aInternacional(pais, texto)).toBeNull(),
  );

  it("se lee bien", () => expect(legible("523111390156")).toBe("+52 311 139 0156"));
  it("cada país tiene lada", () => expect(PAISES.every((p) => /^\d{1,3}$/.test(p.lada))).toBe(true));
});

describe("ligas", () => {
  it.each([
    ["apple.com", "https://apple.com/"],
    [" www.vantia.mx/inicio ", "https://www.vantia.mx/inicio"],
    ["http://ejemplo.com:8080/a?b=1", "http://ejemplo.com:8080/a?b=1"],
  ])("%s", (a, b) => expect(normalizarUrl(a)).toBe(b));

  it.each(["", "hola", "no es una liga", "javascript:alert(1)", "data:text/html,x", "https://usuario:clave@sitio.com", "ftp://sitio.com"])(
    "rechaza %s",
    (a) => expect(normalizarUrl(a)).toBeNull(),
  );
  it("se acorta para mostrarse", () => expect(urlCorta("https://www.apple.com/")).toBe("apple.com"));
});

describe("CSV", () => {
  it("escapa comillas, comas y saltos", () => expect(celda('Dijo "hola", y\nse fue')).toBe('"Dijo ""hola"", y\nse fue"'));
  it("neutraliza fórmulas", () => {
    expect(celda('=HYPERLINK("http://malo.com")')).toMatch(/^"'=/);
    expect(celda("+52 311")).toBe("'+52 311");
    expect(celda("@usuario")).toBe("'@usuario");
  });
  it("abre con acentos en Excel", () => expect(aCsv([["a", "ñ"]])).toBe("\uFEFFa,ñ\r\n"));
});

it("las fechas se cuentan en la zona horaria de VANTIA", () => {
  const ahora = new Date("2026-12-22T06:30:00Z"); // 23:30 del 21 en Tepic
  expect(fechaRelativa("2026-12-21T20:00:00Z", ahora)).toMatch(/^Hoy/);
  expect(fechaRelativa("2026-12-21T02:00:00Z", ahora)).toMatch(/^Ayer/);
});
