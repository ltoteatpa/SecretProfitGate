// server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import os from "os";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// === ENV ===
dotenv.config({ path: path.resolve(__dirname, ".env") });
const PORT = Number(process.env.PORT || 3046);
const HOST = process.env.HOST || "0.0.0.0";

// Upstreams
const RELAYER_UPSTREAM = process.env.RELAYER_UPSTREAM || "https://relayer.testnet.zama.org";
const GATEWAY_UPSTREAM = process.env.GATEWAY_UPSTREAM || "https://gateway.testnet.zama.org";

// === PATHS ===
const publicDir = path.join(__dirname, "frontend", "public");
const indexHtmlPath = path.join(publicDir, "index.html");
if (!fs.existsSync(indexHtmlPath)) {
  throw new Error(`index.html not found at ${indexHtmlPath}`);
}
console.log("[DEBUG] index.html found at:", indexHtmlPath);

// === APP ===
const app = express();

app.use(cors());

// COOP/COEP нужны для Relayer SDK (SharedArrayBuffer)
app.use((req, res, next) => {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  next();
});

app.use(express.raw({ type: "*/*", limit: "10mb" }));

function getLANAddresses() {
  const ifaces = os.networkInterfaces();
  const addrs = [];
  for (const name of Object.keys(ifaces)) {
    for (const info of ifaces[name] || []) {
      if (info.family === "IPv4" && !info.internal) {
        addrs.push(info.address);
      }
    }
  }
  return addrs;
}

function buildUpstreamUrl(prefix, upstreamBase, originalUrl) {
  // originalUrl includes prefix, e.g. /relayer/v1/keyurl -> /v1/keyurl
  const rest = originalUrl.startsWith(prefix) ? originalUrl.slice(prefix.length) : originalUrl;
  return upstreamBase.replace(/\/+$/, "") + rest;
}

function sanitizeRequestHeaders(req) {
  const headers = { ...req.headers };

  delete headers.host;
  delete headers.connection;
  delete headers["content-length"];

  headers["accept-encoding"] = "identity";

  return headers;
}

function sanitizeResponseHeaders(upHeaders) {
  const headers = {};
  for (const [k, v] of upHeaders.entries()) {
    const key = k.toLowerCase();

    if (key === "content-encoding") continue;
    if (key === "content-length") continue;
    if (key === "transfer-encoding") continue;

    headers[k] = v;
  }
  return headers;
}

async function proxyHandler(prefix, upstreamBase, req, res) {
  try {
    const upstreamUrl = buildUpstreamUrl(prefix, upstreamBase, req.originalUrl);

    const method = req.method.toUpperCase();
    const headers = sanitizeRequestHeaders(req);

    const hasBody = !["GET", "HEAD"].includes(method);
    const body = hasBody ? req.body : undefined;

    const upstreamResp = await fetch(upstreamUrl, {
      method,
      headers,
      body: hasBody ? body : undefined,
      redirect: "follow",
    });

    const outHeaders = sanitizeResponseHeaders(upstreamResp.headers);
    res.status(upstreamResp.status);

    for (const [k, v] of Object.entries(outHeaders)) {
      res.setHeader(k, v);
    }

    res.removeHeader("content-encoding");
    res.removeHeader("Content-Encoding");

    const buf = Buffer.from(await upstreamResp.arrayBuffer());
    res.send(buf);
  } catch (e) {
    console.error("[proxy error]", prefix, e);
    res.status(502).json({ error: "proxy_failed", message: String(e?.message || e) });
  }
}

// --- PROXY ROUTES (ВАЖНО: до static и до SPA fallback) ---
// --- PROXY ROUTES (ВАЖНО: до static и до SPA fallback) ---
app.all(/^\/relayer(\/.*)?$/, (req, res) => proxyHandler("/relayer", RELAYER_UPSTREAM, req, res));
app.all(/^\/gateway(\/.*)?$/, (req, res) => proxyHandler("/gateway", GATEWAY_UPSTREAM, req, res));

// --- STATIC ---
app.use(express.static(publicDir));

// --- SPA FALLBACK (ПОСЛЕДНИМ!) ---
app.use((req, res) => {
  res.sendFile(indexHtmlPath);
});

// START
app.listen(PORT, HOST, () => {
  const lan = getLANAddresses();
  console.log("🚀 Server is up:");
  console.log(`   Local:   http://localhost:${PORT}/`);
  for (const a of lan) console.log(`   LAN:     http://${a}:${PORT}/`);
  console.log(`   Relayer: ${RELAYER_UPSTREAM}`);
  console.log(`   Gateway: ${GATEWAY_UPSTREAM}`);
  console.log(`   Host:    ${HOST}`);
});
