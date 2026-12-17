// Data layer.
// Production (Vercel): Neon / Postgres via DATABASE_URL (or POSTGRES_URL).
// Local development without a database: a JSON file in ./.data (never used on Vercel).
import { neon } from '@neondatabase/serverless';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SAMPLES } from './seed.js';
import { HttpError } from './http.js';

const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const sql = DB_URL ? neon(DB_URL) : null;
const FIELDS = ['id', 'title', 'excerpt', 'category', 'author', 'cover', 'content', 'status', 'date', 'updated'];

let ready = null;
function init() {
  if (!ready) ready = (sql ? initPg() : initFile()).catch(e => { ready = null; throw e; });
  return ready;
}

/* ---------- Postgres ---------- */
async function initPg() {
  await sql`CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    excerpt TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'General',
    author TEXT NOT NULL DEFAULT '',
    cover TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    date TEXT NOT NULL,
    updated BIGINT NOT NULL
  )`;
  await sql`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`;
  // Seed the samples exactly once, so deleting them later doesn't bring them back.
  const first = await sql`INSERT INTO meta (k, v) VALUES ('seeded', '1') ON CONFLICT (k) DO NOTHING RETURNING k`;
  if (first.length) for (const p of SAMPLES) await upsertPg(p);
}
const row = r => r && { ...r, updated: Number(r.updated) };
async function upsertPg(p) {
  await sql`INSERT INTO posts (id, title, excerpt, category, author, cover, content, status, date, updated)
    VALUES (${p.id}, ${p.title}, ${p.excerpt}, ${p.category}, ${p.author}, ${p.cover}, ${p.content}, ${p.status}, ${p.date}, ${p.updated})
    ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, excerpt = EXCLUDED.excerpt, category = EXCLUDED.category,
      author = EXCLUDED.author, cover = EXCLUDED.cover, content = EXCLUDED.content, status = EXCLUDED.status,
      date = EXCLUDED.date, updated = EXCLUDED.updated`;
}

/* ---------- Local file fallback ---------- */
const FILE = path.join(process.cwd(), '.data', 'posts.json');
async function initFile() {
  if (process.env.VERCEL) throw new HttpError(503, 'Database not connected. In Vercel open Storage, add a Neon Postgres database to this project, then redeploy.');
  try { await fs.access(FILE); } catch { await writeFile(SAMPLES); }
}
const readFile = async () => JSON.parse(await fs.readFile(FILE, 'utf8'));
async function writeFile(list) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(list));
  await fs.rename(tmp, FILE);
}

/* ---------- Public API ---------- */
const order = (a, b) => b.date.localeCompare(a.date) || b.updated - a.updated;

export async function listPosts({ includeDrafts }) {
  await init();
  if (sql) {
    const r = includeDrafts
      ? await sql`SELECT * FROM posts ORDER BY date DESC, updated DESC`
      : await sql`SELECT * FROM posts WHERE status = 'published' ORDER BY date DESC, updated DESC`;
    return r.map(row);
  }
  return (await readFile()).filter(p => includeDrafts || p.status === 'published').sort(order);
}

export async function getPost(id) {
  await init();
  if (sql) return row((await sql`SELECT * FROM posts WHERE id = ${id}`)[0]) || null;
  return (await readFile()).find(p => p.id === id) || null;
}

export async function savePost(p) {
  await init();
  const rec = Object.fromEntries(FIELDS.map(k => [k, p[k]]));
  if (sql) { await upsertPg(rec); return rec; }
  const list = await readFile();
  const i = list.findIndex(x => x.id === rec.id);
  if (i >= 0) list[i] = rec; else list.unshift(rec);
  await writeFile(list);
  return rec;
}

export async function deletePost(id) {
  await init();
  if (sql) return (await sql`DELETE FROM posts WHERE id = ${id} RETURNING id`).length > 0;
  const list = await readFile();
  const next = list.filter(p => p.id !== id);
  await writeFile(next);
  return next.length !== list.length;
}
