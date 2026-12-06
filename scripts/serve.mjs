import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT || 4173);
const basePath = new URL(process.env.SITE_URL || 'https://card.nonick.it').pathname.replace(/\/$/, '');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.vcf': 'text/vcard; charset=utf-8', '.pkpass': 'application/vnd.apple.pkpass' };
const server = http.createServer(async (req, res) => {
  try {
    let url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (basePath && (url === basePath || url.startsWith(`${basePath}/`))) url = url.slice(basePath.length) || '/';
    const target = path.resolve(root, '.' + url);
    if (target !== path.resolve(root) && !target.startsWith(path.resolve(root) + path.sep)) { res.writeHead(403).end(); return; }
    const info = await stat(target);
    if (info.isDirectory() && !url.endsWith('/')) { res.writeHead(301, { Location: new URL(req.url, 'http://localhost').pathname + '/' }).end(); return; }
    const filename = info.isDirectory() ? path.join(target, 'index.html') : target;
    const bytes = await readFile(filename);
    res.writeHead(200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(bytes);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found'); }
});
server.listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}${basePath}/bigoz/`));
