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

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening your first branch.