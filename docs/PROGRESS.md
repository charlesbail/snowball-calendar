# Progress log

Read this first when starting a new session. Update it at the end of every session.

## Workflow
- `main` holds only finished, reviewed work.
- One branch per step: `feat/<nn>-<short-name>` (or `fix/…`, `chore/…`), created from `main`.
- Spec: [PRD.md](PRD.md). FigCraft comments in the `avent` file are the design to-do list.

## Status

| # | Step | Branch | Status |
|---|------|--------|--------|
| 0 | Planning, PRD, .gitignore | `main` | ✅ done |
| 1 | Project setup (Vite, React, R3F, Leva) | `feat/01-project-setup` | ⏳ next |
| 2 | Download Noël gifts and props | `feat/02-assets` | ☐ |
| 3 | Snowball sphere and lighting | `feat/03-sphere` | ☐ |
| 4 | Treadmill rotation, drag and snap | `feat/04-rotation` | ☐ |
| 5 | Gifts and props per day, gift reveal | `feat/05-content` | ☐ |
| 6 | Look: background, snow, post-fx | `feat/06-look` | ☐ |
| 7 | Day number and micro-interactions | `feat/07-ui` | ☐ |
| 8 | Full debug panel and presets | `feat/08-debug` | ☐ |
| — | Game layer (mechanic to be chosen) | — | 💤 deferred |

Round 1 for the user to review = steps 1–5 (sphere rolling with props). Look and effects come next, in rounds.

## Session notes

### 2026-12-09: planning
- Reviewed `.refs`, the FigCraft `avent` file (9 open comments on frame 16) and the Noël collection (99 models, **only 6 gifts**).
- All decisions are recorded in PRD.md.
- Wrote `.gitignore` (excludes `.refs/`, `*.figcraft`, `public/models/*.glb`, builds, env files).
- Next: step 1 on `feat/01-project-setup`.

## Open questions
- Game layer mechanic: to decide after v1.
