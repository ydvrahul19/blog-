# Inkwell Blog

A responsive blog with a server-side login, a rich-text editor and photo upload.
Posts are saved in a **Postgres database** and photos in **Vercel Blob**, so nothing is lost
when you switch browsers or devices, and every visitor sees the same posts.

## Login
- Login ID: `Demo@123`
- Password: `Demo@123`

The login is checked on the server. The ID and password are stored in environment variables
(`ADMIN_USER`, `ADMIN_PASSWORD`), not in the browser code.

## How it works
```
Browser (index.html, assets/)  ──►  /api/* serverless functions on Vercel
                                       ├── Neon Postgres  → posts (title, content, status…)
                                       └── Vercel Blob    → uploaded photos (permanent URLs)
```

| Route | Method | Who | What |
|---|---|---|---|
| `/api/login` | POST | anyone | Sign in, sets a secure HttpOnly cookie (7 days) |
| `/api/logout` | POST | anyone | Sign out |
| `/api/me` | GET | anyone | Who is signed in |
| `/api/posts` | GET | anyone | Published posts (drafts too when signed in) |
| `/api/posts` | POST | signed in | Create a post |
| `/api/posts/:id` | GET / PUT / DELETE | GET anyone, others signed in | Read, update, delete |
| `/api/upload` | POST | signed in | Upload a photo, returns its URL |

The 2 sample posts are added to the database once, on first use.

## Deploy to Vercel (about 5 minutes)
1. **Push to GitHub.** Unzip, then create a GitHub repo and push the `inkwell-blog` folder.
2. **Import.** Go to https://vercel.com/new → import the repo → Framework Preset **Other** → Deploy.
   (The first visit will say the database isn't connected yet; that's expected.)
3. **Add the database.** In your Vercel project open **Storage → Create Database → Neon (Postgres)**,
   choose the free plan, and connect it to this project. This adds `DATABASE_URL` automatically.
4. **Add photo storage.** In **Storage → Create → Blob**, create a store and connect it to this project.
   This adds `BLOB_READ_WRITE_TOKEN` automatically.
5. **Add the secret.** In **Settings → Environment Variables** add:
   - `SESSION_SECRET` = any long random text (32+ characters)
   - optionally `ADMIN_USER` and `ADMIN_PASSWORD` to change the login (defaults: `Demo@123` / `Demo@123`)
6. **Redeploy.** In **Deployments**, open the menu on the latest one → **Redeploy**.

Done. Open your `*.vercel.app` link and sign in.

## Run locally
```
npm install
npm run dev          # http://localhost:3000
```
Without `DATABASE_URL`, posts are saved to `.data/posts.json` on your computer (local testing only).
To use your real Vercel database locally: `npx vercel link` then `npx vercel env pull .env.local`, then `npm run dev`.

## Project structure
```
inkwell-blog/
├── index.html               Page markup (login, home, post, editor)
├── assets/css/style.css     Styles (responsive, light/dark)
├── assets/js/app.js         Front-end logic (calls the API)
├── api/
│   ├── login.js  logout.js  me.js  upload.js
│   ├── posts/index.js       List / create
│   ├── posts/[id].js        Read / update / delete
│   └── _lib/                Shared code (not routes): db, auth, validation, seed posts
├── dev-server.mjs           Local server that runs the same API
├── vercel.json  package.json  .env.example
```

## Security notes
- Passwords are compared on the server in constant time; sessions are HMAC-signed HttpOnly cookies.
- All write routes require a valid session. Post HTML is sanitised in the browser before display.
- Change `ADMIN_PASSWORD` from the demo value before sharing the site publicly.
