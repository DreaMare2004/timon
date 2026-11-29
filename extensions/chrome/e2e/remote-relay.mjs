// The app's public face for remote-server.mjs: an HTTPS server that carries `/api/chrome-extension/*` through the app's REAL relay
// (app/src/lib/chrome-extension/relay.ts) to the witness daemon, the way a Next app behind `tailscale serve` does. Everything else is
// a 404: the app's own pages are not what is under test. Needs `--import tsx` (the relay is TypeScript).
// Env: ORCHESTRATOR_URL (the daemon), TLS_KEY and TLS_CERT (files). Prints one JSON line { port } and serves until killed.
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { Readable } from "node:stream";

const { relayChromeExtension } = await import("../../../app/src/lib/chrome-extension/relay.ts");

const server = createServer({ key: readFileSync(process.env.TLS_KEY), cert: readFileSync(process.env.TLS_CERT) }, async (req, res) => {
  const abort = new AbortController();
  res.on("close", () => abort.abort());
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const request = new Request(`https://${req.headers.host}${req.url}`, {
    method: req.method, headers: req.headers, signal: abort.signal,
    ...(hasBody ? { body: Readable.toWeb(req), duplex: "half" } : {}),
  });
  const answer = await relayChromeExtension(request).catch(() => new Response("relay failed", { status: 500 }));
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  if (!answer.body) { res.end(); return; }
  try { for await (const chunk of answer.body) res.write(chunk); } catch { /* the client left */ }
  res.end();
});
server.listen(0, "127.0.0.1", () => console.log(JSON.stringify({ port: server.address().port })));
