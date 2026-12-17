// Login check and signed session cookie. Credentials live in environment variables,
// never in the browser code. Defaults are the demo account for local development.
import crypto from 'node:crypto';
import { HttpError } from './http.js';

const COOKIE = 'ink_session';
const MAX_AGE = 7 * 24 * 60 * 60; // 7 days, in seconds
const USER = process.env.ADMIN_USER || 'Demo@123';
const PASS = process.env.ADMIN_PASSWORD || 'Demo@123';

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.VERCEL) throw new HttpError(500, 'SESSION_SECRET is missing. Add it in Vercel → Settings → Environment Variables (any random 32+ character text), then redeploy.');
  return 'local-dev-secret-not-for-production';
}

const sign = v => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

function same(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export function checkLogin(username, password) {
  return same(username, USER) && same(password, PASS);
}

export function issueSession(res, username) {
  const payload = `${Buffer.from(username).toString('base64url')}.${Date.now() + MAX_AGE * 1000}`;
  setCookie(res, `${payload}.${sign(payload)}`, MAX_AGE);
}

export function clearSession(res) { setCookie(res, '', 0); }

function setCookie(res, value, maxAge) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
}

export function currentUser(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)ink_session=([^;]+)/);
  if (!m) return null;
  const token = m[1], i = token.lastIndexOf('.');
  if (i < 0) return null;
  const payload = token.slice(0, i), sig = token.slice(i + 1);
  if (!same(sig, sign(payload))) return null;
  const [user, exp] = payload.split('.');
  if (!exp || Date.now() > Number(exp)) return null;
  return Buffer.from(user, 'base64url').toString();
}

export function requireUser(req) {
  const u = currentUser(req);
  if (!u) throw new HttpError(401, 'Please sign in again.');
  return u;
}
