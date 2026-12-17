import crypto from 'node:crypto';
import { route, send } from '../_lib/http.js';
import { currentUser, requireUser } from '../_lib/auth.js';
import { listPosts, savePost } from '../_lib/db.js';
import { validatePost } from '../_lib/validate.js';

export default route({
  // Anyone can read published posts; signed-in users also get drafts.
  GET: async (req, res) => {
    const posts = await listPosts({ includeDrafts: !!currentUser(req) });
    send(res, 200, { posts });
  },
  POST: async (req, res) => {
    const user = requireUser(req);
    const id = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    const post = await savePost(validatePost(req.body, { id, user }));
    send(res, 201, { post });
  },
});
