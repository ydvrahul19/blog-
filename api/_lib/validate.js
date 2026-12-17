import { HttpError } from './http.js';

const str = (v, max, name) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length > max) throw new HttpError(413, `${name} is too long.`);
  return s;
};

function today() {
  // Date in India time by default; set TZ_OFFSET_MINUTES to change.
  const off = Number(process.env.TZ_OFFSET_MINUTES ?? 330);
  return new Date(Date.now() + off * 60000).toISOString().slice(0, 10);
}

// Builds a clean post record from the request body.
// The browser sanitizes HTML before display, and only signed-in users can write.
export function validatePost(b, { id, user }) {
  const status = b.status === 'published' ? 'published' : 'draft';
  const title = str(b.title, 200, 'Title');
  const content = str(b.content, 3_000_000, 'Post body');
  if (status === 'published' && !title) throw new HttpError(400, 'Add a title before publishing.');
  const cover = str(b.cover, 3_000_000, 'Cover image');
  if (cover && !/^(https:\/\/|data:image\/)/i.test(cover)) throw new HttpError(400, 'Invalid cover image.');
  return {
    id,
    title: title || 'Untitled draft',
    excerpt: str(b.excerpt, 400, 'Summary'),
    category: str(b.category, 40, 'Category') || 'General',
    author: str(b.author, 80, 'Author') || user,
    cover,
    content,
    status,
    date: today(),
    updated: Date.now(),
  };
}
