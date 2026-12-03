# Orbit

A real-time community and collaboration platform. Create communities, chat in real time, talk over voice and video, share files, and manage projects and tasks together.

## Features

- Accounts, profiles and avatars
- Communities with text and voice channels, private channels, invite codes and join approval
- Roles (owner, admin, moderator, member) with moderation: kick, ban, join requests
- Real-time messaging: paginated history, edit and delete, reactions, mentions, file uploads, typing indicators, presence, unread badges
- Direct messages with message requests and blocking
- Voice channels with camera and screen sharing (WebRTC)
- In-app notifications
- Projects with a task board
- Message search

## Tech stack

- **Frontend:** React, TypeScript, Vite, Zustand, CSS Modules
- **Backend:** Node.js, Express, Socket.IO
- **Database:** MongoDB, Mongoose
- **Auth:** JWT, bcrypt
- **Storage:** Cloudinary
- **Voice and video:** WebRTC

## Project structure

```
Orbit/
├── frontend/   React app (src/components, pages, store, hooks, services, ...)
└── backend/    Express API and Socket.IO server (src/controllers, services, sockets, ...)
```

The two apps are fully separate: each has its own `package.json` and its own `.env`.

## Getting started

### Requirements

- Node.js 22 LTS (Vite needs 20.19 or newer)
- A free MongoDB Atlas cluster
- A free Cloudinary account

Use your own Atlas cluster and Cloudinary account for development. Never share credentials in chat or commit them.

### 1. Clone and install

```bash
git clone https://github.com/AnasBinAshraf/ORBIT.git
cd ORBIT
cd backend && npm install
cd ../frontend && npm install
```

### 2. Environment variables

Create `backend/.env`:

```
PORT=5000
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

Use a long random string for `JWT_SECRET`. Atlas must allow your current IP under Network Access.

### 3. Run

In two terminals:

```bash
cd backend && npm run dev
cd frontend && npm run dev
```

The API runs on http://localhost:5000 and the app on http://localhost:5173.

If you set up your database before teams were added, run `npm run sync-indexes` once from `backend/`. Without it, creating a team can fail with a duplicate-key error on the channel insert.

## Useful commands

| Where | Command | What it does |
| --- | --- | --- |
| frontend | `npx tsc -b` | Type-check |
| frontend | `npm run lint` | Lint |
| frontend | `npm run build` | Type-check and production build |
| backend | `npm run dev` | Start with auto-reload |
| backend | `npm start` | Start without auto-reload |
| backend | `npm run sync-indexes` | Bring the channel indexes in line with the schema |

## Deployment

Orbit runs as three separate services plus Cloudinary for file storage.

```
Browser
  │
  ├── Vercel     serves the React app (frontend/)
  │
  └── Render     Express API + Socket.IO (backend/)
        │
        ├── MongoDB Atlas   database
        └── Cloudinary      uploaded files
```

Live: https://orbit-seven-pearl.vercel.app

### Environment variables

**Backend (Render)**

| Variable | Notes |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Render sets this itself |
| `MONGODB_URI` | Must include the database name (see below) |
| `JWT_SECRET` | Generate a fresh one for production, never reuse the dev secret |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `CLIENT_URL` | The Vercel URL, no trailing slash |
| `CORS_ORIGINS` | Optional, comma-separated extra allowed origins |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From the Cloudinary dashboard |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push keys |

**Frontend (Vercel)**

| Variable | Notes |
| --- | --- |
| `VITE_API_URL` | Full Render URL ending in `/api`, e.g. `https://your-service.onrender.com/api` |

`backend/.env.example` lists every backend variable name without values.

### Deploy order

The services depend on each other, so the order matters.

1. **MongoDB Atlas**
   - Create a dedicated database user with `readWrite` on the production database only.
   - Under Network Access, allow `0.0.0.0/0`. Render's free tier has no fixed outbound IP, so you can't whitelist one.
   - Copy the connection string and put the database name before the `?`: `...mongodb.net/orbit-prod?retryWrites=true...`
2. **Render (backend)**
   - New Web Service from the repo, root directory `backend`.
   - Build command `npm install`, start command `npm start`.
   - Add the environment variables above. Leave `CLIENT_URL` empty for now.
3. **Vercel (frontend)**
   - Import the repo, root directory `frontend`, Vite preset.
   - Set `VITE_API_URL` to your Render URL plus `/api`, then deploy.
   - `frontend/vercel.json` rewrites every route to `index.html` so deep links and refreshes work.
4. **Back to Render**
   - Set `CLIENT_URL` to the Vercel URL (no trailing slash) and let it redeploy.
   - Without this, the browser's requests and the socket connection are blocked by CORS.

Check it worked: open `<render-url>/api/health`, then load the Vercel URL and register an account.

### Things that will bite you

- **No quotes in Render.** Enter each value exactly as it is. Render doesn't strip quotes the way `dotenv` does, so `"abc"` is stored with the quote characters.
- **The database name in `MONGODB_URI`.** If it's missing, Mongoose falls back to the default `test` database and Atlas rejects the queries with a "not allowed to do action [find] on [test.users]" error.
- **Behind a proxy.** The backend sets `trust proxy` so rate limiting sees real client IPs rather than Render's proxy.
- **Trailing slashes.** `CLIENT_URL` is compared against the request origin, so `https://app.vercel.app/` will not match.

### Free tier note

Render's free plan spins the service down after about 15 minutes without traffic. The first request after that takes 30 to 60 seconds while it wakes up. That's expected, not a bug. A paid plan or an uptime pinger hitting `/api/health` avoids it.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening your first branch.