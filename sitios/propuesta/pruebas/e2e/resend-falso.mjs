/** Sustituto local de Resend para las pruebas: guarda en memoria lo que se "envía". */
import { createServer } from "node:http";

let correos = [];
let fallar = false;
createServer(async (req, res) => {
  let cuerpo = "";
  for await (const parte of req) cuerpo += parte;
  const responder = (n, x) => res.writeHead(n, { "Content-Type": "application/json" }).end(JSON.stringify(x));
  if (req.method === "POST" && req.url === "/emails") {
    if (fallar) return responder(403, { message: "El dominio no está verificado" });
    correos.push({ ...JSON.parse(cuerpo), clave: req.headers["idempotency-key"], autorizacion: req.headers.authorization });
    return responder(200, { id: `falso-${correos.length}` });
  }
  if (req.url === "/recibidos") return responder(200, correos);
  if (req.url === "/fallar") return (fallar = true), responder(200, {});
  if (req.url === "/reiniciar") return (correos = []), (fallar = false), responder(200, {});
  responder(200, { ok: true });
}).listen(4010, "127.0.0.1");
