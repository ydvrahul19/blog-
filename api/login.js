import { route, send, HttpError } from './_lib/http.js';
import { checkLogin, issueSession } from './_lib/auth.js';

export default route({
  POST: async (req, res) => {
    const { username = '', password = '' } = req.body;
    if (!username || !password) throw new HttpError(400, 'Please enter your login ID and password.');
    if (!checkLogin(String(username).trim(), String(password))) {
      await new Promise(r => setTimeout(r, 400)); // slow down guessing
      throw new HttpError(401, 'Incorrect login ID or password.');
    }
    issueSession(res, String(username).trim());
    send(res, 200, { user: String(username).trim() });
  },
});
