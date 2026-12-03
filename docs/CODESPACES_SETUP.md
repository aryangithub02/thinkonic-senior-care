# GitHub Codespaces & Environment Setup Guide

Because Node.js is not installed on the local development machine, all backend installation, verification, and server execution take place inside **GitHub Codespaces**.

---

## 1. Push Code Safely to GitHub

Before pushing:

- Confirm `.env` and `backend/.env` are ignored (`.gitignore` at root and `backend/.gitignore` exclude all `.env` files).
- Run `git status` locally or in GitHub Desktop and verify `.env` does **not** appear in staged changes.

---

## 2. Configure Codespaces Secrets (Recommended)

In your GitHub repository → **Settings → Secrets and variables → Codespaces**, add:

| Secret Name | Value | Scope |
| --- | --- | --- |
| `SUPABASE_URL` | Your Supabase Project URL (`https://<ref>.supabase.co`) | Backend + Public |
| `SUPABASE_PUBLISHABLE_KEY` | Your Supabase Publishable (`sb_publishable_...`) or legacy Anon key | Public / Auth JWT check |
| `SUPABASE_SECRET_KEY` | Your Supabase Secret (`sb_secret_...`) or legacy Service Role key | Backend server-only |
| `OWNER_EMAIL` | Email address of your initial Owner account in Supabase Auth | Optional Phase 1 Owner bootstrap |

> Alternatively, inside Codespaces terminal only (never commit), copy `backend/.env.example` to `backend/.env` and fill values there.

---

## 3. Launch & Run Inside GitHub Codespaces

1. Open the repository on GitHub → **Code → Codespaces → Create codespace on main**.
   - `.devcontainer/devcontainer.json` provisions Node.js 20, configures port `3000`, and automatically runs `cd backend && npm install`.
2. In the Codespaces terminal:

```bash
cd backend
npm install
npm run inspect-db
npm run test:smoke
npm run dev
```

You should see output similar to:

```text
[SERVER] Ping Senior Care Backend listening on http://0.0.0.0:3000 (development)
[SUPABASE] connected=true status=connected tables=0 latency=...ms
```

---

## 4. Forwarding Port `3000` & Connecting Frontend

1. In Codespaces, open the **Ports** tab (`Ctrl+\`` → **Ports**).
2. Confirm port **3000** is forwarded and set **Port Visibility → Public** if you are testing from your local browser (`index.html` opened locally).
3. Copy the forwarded URL (e.g. `https://<codespace-name>-3000.app.github.dev`).
4. Verify health endpoint directly:

```bash
curl https://<codespace-name>-3000.app.github.dev/api/health
```

5. In the frontend (`index.html`), open **Operations → Settings**, enter `https://<codespace-name>-3000.app.github.dev/api` into the **Backend API & Supabase Health** field, and click **Test `/api/health`**.
