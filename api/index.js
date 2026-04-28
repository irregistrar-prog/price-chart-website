import { Readable as _r } from "node:stream";
import { pipeline as _p } from "node:stream/promises";

export const config = {
  api: { bodyParser: false },
  supportsResponseStreaming: true,
  maxDuration: 60,
};

const _a = (process.env.TARGET_DOMAIN || "").replace(/\/$/, "");
const _b = new Set([
  "host", "connection", "keep-alive", "proxy-authenticate",
  "proxy-authorization", "te", "trailer", "transfer-encoding",
  "upgrade", "forwarded", "x-forwarded-host", "x-forwarded-proto", "x-forwarded-port"
]);

export default async function _(q, w) {
  if (!_a) {
    w.statusCode = 500;
    return w.end("Misconfigured: TARGET_DOMAIN is not set");
  }
  try {
    const _c = _a + q.url;
    const _d = {};
    let _e = null;
    for (const _f of Object.keys(q.headers)) {
      const _g = _f.toLowerCase(), _h = q.headers[_f];
      if (_b.has(_g)) continue;
      if (_g.startsWith("x-vercel-")) continue;
      if (_g === "x-real-ip") { _e = _h; continue; }
      if (_g === "x-forwarded-for") { if (!_e) _e = _h; continue; }
      _d[_g] = Array.isArray(_h) ? _h.join(", ") : _h;
    }
    if (_e) _d["x-forwarded-for"] = _e;

    const _i = q.method, _j = _i !== "GET" && _i !== "HEAD";
    const _k = { method: _i, headers: _d, redirect: "manual" };
    if (_j) {
      _k.body = _r.toWeb(q);
      _k.duplex = "half";
    }
    const _l = await fetch(_c, _k);
    w.statusCode = _l.status;
    for (const [_m, _n] of _l.headers) {
      if (_m.toLowerCase() === "transfer-encoding") continue;
      try { w.setHeader(_m, _n); } catch {}
    }
    if (_l.body) {
      await _p(_r.fromWeb(_l.body), w);
    } else {
      w.end();
    }
  } catch (_o) {
    console.error("relay error:", _o);
    if (!w.headersSent) {
      w.statusCode = 502;
      w.end("Bad Gateway: Tunnel Failed");
    }
  }
}
