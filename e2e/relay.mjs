// Relais de test : reproduit la même origine qu'en production pour les tests e2e.
//   /api/*, /uploads/*  → API AdonisJS (API_URL) ; /uploads : logos et couvertures
//   le reste → serveur du build de production (WEB_URL)
// Usage : API_URL=http://127.0.0.1:3333 WEB_URL=http://127.0.0.1:3000 RELAY_PORT=8080 node e2e/relay.mjs
// Outil de test uniquement : ce n'est pas la configuration du serveur de production.
import http from "node:http";

const API_URL = new URL(process.env.API_URL ?? "http://127.0.0.1:3333");
const WEB_URL = new URL(process.env.WEB_URL ?? "http://127.0.0.1:3000");
const PORT = Number(process.env.RELAY_PORT ?? 8080);

const server = http.createServer((req, res) => {
  const toApi = req.url?.startsWith("/api/") || req.url?.startsWith("/uploads/");
  const target = toApi ? API_URL : WEB_URL;
  const upstream = http.request(
    {
      hostname: target.hostname,
      port: target.port,
      path: req.url,
      method: req.method,
      // Host et Origin d'origine conservés (contrôle d'origine de l'API), adresse du visiteur
      // transmise comme le ferait le relais de production.
      headers: {
        ...req.headers,
        "x-forwarded-for": req.socket.remoteAddress ?? "",
        "x-forwarded-proto": "http",
        "x-forwarded-host": req.headers.host ?? "",
      },
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    },
  );
  upstream.on("error", (error) => {
    console.error(`relais ${req.method} ${req.url} : ${error.message}`);
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `Relais e2e sur http://127.0.0.1:${PORT} (api → ${API_URL.origin}, site → ${WEB_URL.origin})`,
  );
});
