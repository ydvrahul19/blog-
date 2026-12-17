import { route, send, HttpError } from '../_lib/http.js';
import { currentUser, requireUser } from '../_lib/auth.js';
import { getPost, savePost, deletePost } from '../_lib/db.js';
import { validatePost } from '../_lib/validate.js';

const idOf = req => {
  const id = String(req.query?.id || '');
  if (!/^[\w-]{1,64}$/.test(id)) throw new HttpError(400, 'Invalid post id.');
  return id;
};

export default route({
  GET: async (req, res) => {
    const post = await getPost(idOf(req));
    if (!post || (post.status !== 'published' && !currentUser(req))) throw new HttpError(404, 'Post not found.');
    send(res, 200, { post });
  },
  PUT: async (req, res) => {
    const user = requireUser(req);
    const id = idOf(req);
    if (!(await getPost(id))) throw new HttpError(404, 'Post not found.');
    const post = await savePost(validatePost(req.body, { id, user }));
    send(res, 200, { post });
  },
  DELETE: async (req, res) => {
    requireUser(req);
    if (!(await deletePost(idOf(req)))) throw new HttpError(404, 'Post not found.');
    send(res, 200, { ok: true });
  },
});
