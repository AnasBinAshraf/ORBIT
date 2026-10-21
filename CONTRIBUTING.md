# Contributing to Orbit

## Branches

```
main            stable, always deployable
└── development integration branch
    └── feature/*, fix/*, chore/*, docs/*, refactor/*
```

- Never commit directly to `main` or `development`.
- Start every branch from the latest `development`:

```bash
git checkout development
git pull
git checkout -b feature/short-description
```

- Keep one branch focused on one task. Prefer small pull requests.
- Branch prefixes: `feature/`, `fix/`, `chore/`, `docs/`, `refactor/`.

## Commits

Small, logical commits with a clear prefix:

```
feat: add community creation
fix: handle duplicate messages
refactor: separate message service
docs: update setup steps
chore: clean up .gitignore
```

Stage files by name instead of using `git add .`, and review before committing:

```bash
git status
git diff
git add path/to/file
git diff --cached --stat
```

Never commit `.env` files, API keys, JWT secrets or database credentials. Only `.env.example` files with empty values belong in the repo.

## Pull requests

1. Pull the latest `development`, and check `git log HEAD..origin/development` is empty before you push. If it isn't, merge or rebase first.
2. Run `npx tsc -b` and `npm run build` in `frontend`, and start the backend to check it boots.
3. Open the PR and **check the base branch dropdown says `development`**.
4. Fill in the description:
   - What
   - Why
   - Changes (files)
   - Socket events
   - Database changes
   - Testing
   - Known limitations
5. Wait for review. Do not merge your own PR without a review from the other developer.

## Merging

- Feature, fix, chore and docs PRs into `development` use **Squash and merge**. Delete the branch afterwards.
- Releases (`development` into `main`) use a **Merge commit**, never squash. Never delete `development`.

After a squash merge, clean up locally:

```bash
git checkout development
git pull
git branch -D feature/short-description
git fetch --prune
```

## Code style

- TypeScript on the frontend, ES modules on the backend.
- Keep controllers thin: put the logic in services.
- Keep HTTP routes, Socket.IO events, database access and client state clearly separated.
- Validate all input on the server (Zod), and check permissions on both REST routes and socket events.
- Component styles live in `frontend/src/styles/components/` as CSS Modules.
- Do not add dependencies without discussing them first.

## Before you touch shared files

If your task touches a file the other developer is likely editing (for example `CommunityPage.tsx`, `MessageItem`, `message.service.js`), say so before you start, to avoid merge conflicts.