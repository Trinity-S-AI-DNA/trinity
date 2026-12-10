# GitButler workflow (trinity)

> Worktrees are DEPRECATED for development in this repo.
> One working directory (`/Users/playra/trinity`) + GitButler virtual branches.
> Set up: GitButler 0.23.5 (`/Applications/GitButler.app`, CLI `but`).

## Rules

1. **No `git worktree add`.** One checkout. Parallel work = parallel virtual branches in the same dir.
2. **Do not use raw `git commit` while a GitButler workspace is active** — use `but commit` so changes land in the right virtual branch. `git log/diff/blame` are fine (GitButler is git-compatible).
3. **Never force-push.** Push via GitButler (`but push` / app) — it maps virtual branches to real remote branches.
4. Left hooks (lefthook) still run — commit subjects must be English ASCII.

## Daily flow

```bash
but status              # what's in the workspace: applied virtual branches + uncommitted changes
but commit -m "..."     # commit uncommitted changes into the current virtual branch
but branch list         # applied (in workspace) vs unapplied branches
but apply <branch>      # pull a branch INTO the workspace to work on it (parallel!)
but unapply <branch>    # park a branch back out of the workspace
but push                # push virtual branches to origin
but undo                # undo the last operation (oplog)
but clean               # drop empty branches
```

## Migration from worktrees (done 2026-12-10)

- 16 worktrees removed; every branch with WIP got its WIP committed locally (no push):
  - `feat/hud-navigation` — 479 files, RU glass landing (commit 18b02d185, `but apply feat/hud-navigation` to continue)
  - `feat/landing-hud` — 2 files (commit 052dfeadb)
  - plus: backup/trinity-20261209, rescue/course-chat-glass, chore/sync-corpus-fix already applied
- gitleaks: WIP files were clean (0 overlaps with corpus findings — corpus history leaks are a separate known issue).
- Two broken Codex worktrees in `~/Documents/Codex/2026-09-01/new-chat-2/work/` were NOT removable (broken .git) — delete those dirs manually if not needed; branches stay.

## Client environments (Hermes mini-app)

Per-user chat storage by `telegram_id` is live in hermes-web; full client isolation
(separate `goodtime-client` profile, limited tools, own gateway port) — pending owner GO.
