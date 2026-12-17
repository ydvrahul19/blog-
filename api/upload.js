// Photo upload. The browser resizes the photo first, then sends it here as base64.
// Stored in Vercel Blob (permanent public URL). Locally without Blob, the image is kept inline.
import crypto from 'node:crypto';
import { put } from '@vercel/blob';
import { route, send, HttpError } from './_lib/http.js';
import { requireUser } from './_lib/auth.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

export default route({
  POST: async (req, res) => {
    requireUser(req);
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.data || ''));
    if (!m) throw new HttpError(400, 'Please upload a JPG, PNG, WebP or GIF image.');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 4 * 1024 * 1024) throw new HttpError(413, 'Image is too large after resizing (max 4 MB).');

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      if (process.env.VERCEL) throw new HttpError(503, 'Photo storage not connected. In Vercel open Storage, add a Blob store to this project, then redeploy.');
      return send(res, 200, { url: req.body.data });
    }
    const name = `inkwell/${new Date().toISOString().slice(0, 7)}/${crypto.randomBytes(8).toString('hex')}.${TYPES[m[1]]}`;
    const blob = await put(name, buf, { access: 'public', contentType: m[1] });
    send(res, 200, { url: blob.url });
  },
});
