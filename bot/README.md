# Bot de WhatsApp · Pal Antojo

Asistente con IA (Claude) que contesta por WhatsApp 24/7: menú, precios, promos, sucursales, toma pedidos para recoger y cotiza eventos. Avisa al dueño por WhatsApp de cada pedido/evento y se calla cuando pasa al cliente con una persona.

Sin dependencias: solo Node 20+.

## Probar sin WhatsApp
```
cd bot
ANTHROPIC_API_KEY=sk-ant-... node chat.js
```

## Poner en línea
1. **Meta for Developers** → crea una app tipo Business → agrega *WhatsApp*. Anota `WA_PHONE_ID`, crea un token permanente (usuario del sistema) y copia el *App Secret*.
2. Copia `.env.example` a `.env`, llénalo y arranca: `node --env-file=.env server.js`
3. Despliega en un servidor con HTTPS público (Render, Railway, Fly.io, VPS…).
4. En Meta → WhatsApp → Configuración → Webhook: URL `https://TU-DOMINIO/webhook`, el mismo `WA_VERIFY_TOKEN`, y suscríbete al campo **messages**.
5. Manda un mensaje al número y listo.

## Cómo opera
- **Cambiar precios/promos/horarios:** edita `negocio.js` (los horarios de Gobernadores y La Cantera están "por confirmar"; al llenarlos el bot ya los usa).
- **Pedidos y eventos:** llegan al `DUENO_TEL` con todos los datos.
- **Pasar a persona:** el bot deja de contestar a ese cliente 2 horas (`TTL_HUMANO` en `server.js`). Atiendes desde la app de WhatsApp Business/Meta.
- **Seguridad:** valida la firma de Meta, ignora reintentos duplicados y limita 8 mensajes/min por cliente.
- **Límites conocidos:** la memoria de conversaciones vive en RAM (se pierde al reiniciar); solo lee texto; el bot no inventa precios de eventos ni envíos a domicilio, los escala a una persona.
- **Pruebas:** `node --test`
