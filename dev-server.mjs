// Local development server: serves the site and runs the /api functions the same way Vercel does.
// Without DATABASE_URL it stores posts in ./.data/posts.json (local only).
// Usage: npm install && npm run dev   →   http://localhost:3000
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || 3000);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };

// Load .env.local if present (same file `vercel env pull` creates).
try {
  for (const line of (await fs.readFile(path.join(ROOT, '.env.local'), 'utf8')).split('\n')) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
} catch {}

async function findApi(p) {
  const parts = p.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const tries = [[path.join('api', ...parts) + '.js', {}], [path.join('api', ...parts, 'index.js'), {}]];
  if (parts.length) tries.push([path.join('api', ...parts.slice(0, -1), '[id].js'), { id: decodeURIComponent(parts.at(-1)) }]);
  for (const [f, q] of tries) { try { await fs.access(path.join(ROOT, f)); return [f, q]; } catch {} }
  return null;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      const hit = await findApi(url.pathname);
      if (!hit || hit[0].includes('_lib')) { res.statusCode = 404; return res.end('{"error":"Not found"}'); }
      const chunks = []; for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString();
      req.body = raw && (req.headers['content-type'] || '').includes('json') ? JSON.parse(raw) : {};
      req.query = { ...Object.fromEntries(url.searchParams), ...hit[1] };
      const mod = await import(pathToFileURL(path.join(ROOT, hit[0])).href);
      return await mod.default(req, res);
    }
    let file = path.normalize(path.join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT) || /[\\/](\.|api|node_modules)/.test(file.slice(ROOT.length))) { res.statusCode = 404; return res.end('Not found'); }
    const body = await fs.readFile(file).catch(() => fs.readFile(file + '.html')).catch(() => null);
    if (!body) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch (e) {
    console.error(e); res.statusCode = 500; res.end('{"error":"Server error"}');
  }
}).listen(PORT, () => console.log(`Inkwell running at http://localhost:${PORT}  (${process.env.DATABASE_URL ? 'Postgres' : 'local file storage'})`));
