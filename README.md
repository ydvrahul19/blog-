# Inkwell Blog

A responsive static blog: demo login, home feed with search and categories, article reader, and a rich-text editor with cover and inline photo upload. Comes with 2 sample posts.

## Login
- Login ID: `Demo@123`
- Password: `Demo@123`

## Project structure
```
inkwell-blog/
├── index.html            # Page markup (login, home, post, editor)
├── assets/css/style.css  # All styles (responsive, light/dark)
├── assets/js/app.js      # App logic: auth, posts, editor, image upload
├── favicon.svg
├── vercel.json           # Vercel config (clean URLs, security headers)
└── package.json          # Helper scripts (optional)
```

## Run locally
Open `index.html` in a browser, or run:
```
npx serve .
```

## Deploy to Vercel
**Option A: Dashboard (no install)**
1. Push this folder to a GitHub repo (or unzip it locally).
2. Go to https://vercel.com/new and import the repo.
3. Framework preset: **Other**. Build command: none. Output directory: `.` (root).
4. Click **Deploy**.

**Option B: CLI**
```
npm i -g vercel
cd inkwell-blog
vercel          # first time: log in and link project
vercel --prod   # production deploy
```

## Important notes
- This is a front-end demo. The login check runs in the browser, so the credentials are visible in `app.js`. It is **not** real security.
- Posts and photos are saved in the visitor's browser (localStorage). Each visitor sees the 2 sample posts plus their own posts only.
- For real multi-user publishing, add a backend (e.g. Supabase, Firebase, or a Next.js API with a database and image storage such as Vercel Blob).
