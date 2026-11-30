# Deploy: GitHub → Vercel

## 1. Push to GitHub

The repo is already initialised locally (`git init`, branch `main`). Create an empty
repository on GitHub (no README), then:

```bash
git remote add origin https://github.com/<org>/<repo>.git
git push -u origin main
```

## 2. Import in Vercel

1. vercel.com → **Add New… → Project** → import the GitHub repo.
2. Framework preset: **Next.js** (detected). Build command `npm run build`, output default.
3. Node.js version: 22.x (Project Settings → General) — matches `.nvmrc`.
4. Environment variables: none needed for mock mode. For real data add the variables from
   `.env.example` (Production and Preview), plus server-only secrets without the `NEXT_PUBLIC_` prefix.
5. Deploy. Every push to `main` deploys production; every PR gets a preview URL.

## 3. Before each push

```bash
npm run typecheck && npm run lint && npm run build
```

## Notes

- Saved dashboards are in each viewer's browser until the dashboard API is connected, so a
  dashboard built on one laptop does not appear on another or on the Vercel URL.
- The dashboard is for internal management use. Protect the deployment (Vercel
  Deployment Protection or your SSO) before putting real numbers behind it.
