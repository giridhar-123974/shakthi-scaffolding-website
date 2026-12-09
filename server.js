const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.xml', '.txt', '.svg']);
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.webp', '.woff', '.woff2', '.ttf']);

const CLEAN_ROUTES = new Map([
  ['/', '/index.html'],
  ['/about', '/about.html'],
  ['/services', '/services.html'],
  ['/projects', '/projects.html'],
  ['/safety', '/safety.html'],
  ['/gallery', '/gallery.html'],
  ['/contact', '/contact.html']
]);

function resolveRequestPath(rawPath) {
  const normalized = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
  return CLEAN_ROUTES.get(normalized) || rawPath;
}

const server = http.createServer((req, res) => {
  const rawReqPath = (req.url || '/').split('?')[0];
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawReqPath);
  } catch (e) {
    decodedPath = rawReqPath;
  }

  const mappedPath = resolveRequestPath(decodedPath);
  const filePath = path.resolve(PUBLIC_DIR, `.${mappedPath}`);

  // Security check against path traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>404 Not Found | Shakthi Scaffolding</title></head><body style="font-family:sans-serif;padding:48px;text-align:center"><h1>404 - Page Not Found</h1><p><a href="index.html">Return to Shakthi Scaffolding Home</a></p></body></html>');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheControl = IMAGE_EXTS.has(ext)
      ? 'public, max-age=2592000'
      : 'public, max-age=0, must-revalidate';

    const headers = {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff'
    };

    const acceptEncoding = req.headers['accept-encoding'] || '';
    if (COMPRESSIBLE_EXTS.has(ext) && acceptEncoding.includes('gzip')) {
      headers['Content-Encoding'] = 'gzip';
      res.writeHead(200, headers);
      fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
      return;
    }

    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Shakthi Scaffolding website is running at http://localhost:${PORT}`);
});
