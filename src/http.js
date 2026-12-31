'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const C = require('./core');

const MAX_BODY = 40 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const CSP =
  "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; " +
  "font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; " +
  "base-uri 'self'; frame-ancestors 'none'; form-action 'self'";

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
}

class Router {
  constructor() {
    this.routes = [];
  }
  add(method, pattern, handler, opts = {}) {
    const keys = [];
    const regex = new RegExp(
      '^' +
        pattern
          .split('/')
          .map((seg) => {
            if (seg.startsWith(':')) {
              keys.push(seg.slice(1));
              return '([^/]+)';
            }
            return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          })
          .join('/') +
        '$'
    );
    this.routes.push({ method: method.toUpperCase(), regex, keys, handler, opts, pattern });
    return this;
  }
  get(p, h, o) {
    return this.add('GET', p, h, o);
  }
  post(p, h, o) {
    return this.add('POST', p, h, o);
  }
  put(p, h, o) {
    return this.add('PUT', p, h, o);
  }
  patch(p, h, o) {
    return this.add('PATCH', p, h, o);
  }
  delete(p, h, o) {
    return this.add('DELETE', p, h, o);
  }
  match(method, pathname) {
    let pathMatched = false;
    for (const r of this.routes) {
      const m = r.regex.exec(pathname);
      if (!m) continue;
      pathMatched = true;
      if (r.method !== method) continue;
      const params = {};
      r.keys.forEach((k, i) => {
        try {
          params[k] = decodeURIComponent(m[i + 1]);
        } catch {
          params[k] = m[i + 1];
        }
      });
      return { route: r, params };
    }
    return { route: null, methodMismatch: pathMatched };
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_BODY) {
        aborted = true;
        reject(new C.ApiError(413, 'PAYLOAD_TOO_LARGE', '请求数据过大'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!aborted) resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

async function parseJsonBody(req) {
  const buf = await readBody(req);
  if (!buf || buf.length === 0) return undefined;
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (!ct.includes('application/json')) {
    throw new C.ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', '请求格式不正确，仅支持 application/json');
  }
  let data;
  try {
    data = JSON.parse(buf.toString('utf8'));
  } catch {
    throw C.badRequest('请求数据格式错误');
  }
  if (data !== null && typeof data === 'object') {
    if (C.containsDangerousKeys(data)) throw C.badRequest('请求数据包含非法字段');
  }
  return data;
}

function sendBuffer(req, res, status, buf, headers) {
  const h = { ...headers };
  let out = buf;
  const ae = String(req.headers['accept-encoding'] || '');
  if (buf.length > 1024 && ae.includes('gzip')) {
    out = zlib.gzipSync(buf, { level: 6 });
    h['Content-Encoding'] = 'gzip';
    h['Vary'] = 'Accept-Encoding';
  }
  h['Content-Length'] = out.length;
  res.writeHead(status, h);
  if (req.method === 'HEAD') res.end();
  else res.end(out);
}

function sendJson(req, res, status, obj) {
  const buf = Buffer.from(JSON.stringify(obj), 'utf8');
  sendBuffer(req, res, status, buf, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
}

function sendText(req, res, status, text, contentType, extra) {
  const buf = Buffer.from(text, 'utf8');
  sendBuffer(req, res, status, buf, {
    'Content-Type': contentType || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extra || {}),
  });
}

function sendError(req, res, err) {
  const status = err instanceof C.ApiError ? err.status : 500;
  const code = err instanceof C.ApiError ? err.code : 'INTERNAL_ERROR';
  const message = err instanceof C.ApiError ? err.message : '服务器内部错误，请稍后重试';
  const httpText = C.HTTP_TEXT[status] || 'Error';
  const detailsObj = { message: message, error: httpText, statusCode: status };
  if (err instanceof C.ApiError && err.extraDetails !== undefined) detailsObj.message = err.extraDetails;
  const payload = {
    error: {
      code,
      message,
      details: JSON.stringify(detailsObj),
      timestamp: Date.now(),
    },
  };
  if (res.headersSent) {
    try {
      res.end();
    } catch {}
    return;
  }
  sendJson(req, res, status, payload);
}

function isUnhashedHelper(rel) {
  return ['/assets/basename.js', '/assets/hy-session.js', '/assets/hy-enhance.js', '/assets/sw.js'].includes(rel);
}

function serveStatic(req, res, pathname, publicDir) {
  // 仅允许 GET/HEAD
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  if (rel.includes('\0')) return false;
  if (rel === '/' || rel === '') rel = '/index.html';
  const normalized = path.posix.normalize(rel);
  if (normalized.includes('..')) return false;
  let filePath = path.join(publicDir, normalized);
  if (!filePath.startsWith(publicDir)) return false;

  let stat = null;
  try {
    stat = fs.statSync(filePath);
  } catch {}
  if (stat && stat.isDirectory()) {
    filePath = path.join(filePath, 'index.html');
    try {
      stat = fs.statSync(filePath);
    } catch {
      stat = null;
    }
  }
  if (!stat || !stat.isFile()) {
    // SPA 兜底：无扩展名的页面路由回退到 index.html
    const isSpaRoute = normalized === '/login' || normalized === '/register' || normalized === '/index.html' || normalized.startsWith('/admin/') || normalized.startsWith('/member/');
    if (isSpaRoute) {
      filePath = path.join(publicDir, 'index.html');
      try {
        stat = fs.statSync(filePath);
      } catch {
        return false;
      }
    } else {
      return false;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const isHtml = ext === '.html';
  const headers = {
    'Content-Type': type,
    'Cache-Control': isHtml || isUnhashedHelper(normalized) || ext === '.js' || ext === '.css' || ext === '.json' ? 'no-store' : 'public, max-age=86400',
  };
  if (isHtml) headers['Content-Security-Policy'] = CSP;
  let buf;
  try {
    buf = fs.readFileSync(filePath);
  } catch {
    return false;
  }
  sendBuffer(req, res, 200, buf, headers);
  return true;
}

module.exports = {
  MAX_BODY, MIME, CSP, Router, readBody, parseJsonBody,
  setSecurityHeaders, sendBuffer, sendJson, sendText, sendError, serveStatic,
};
