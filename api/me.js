import { route, send } from './_lib/http.js';
import { currentUser } from './_lib/auth.js';

export default route({
  GET: async (req, res) => send(res, 200, { user: currentUser(req) }),
});
