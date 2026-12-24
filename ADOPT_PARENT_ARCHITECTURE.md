# Build `upllyft-B2B` on the architecture and design of `upllyft-parent`

Runbook for Claude Code CLI. Work through all phases in order, end to end, without waiting for the human. The Autonomy rule below overrides any habit of asking first.

- **Source (read-only reference):** https://github.com/pocProjectWorkspace/upllyft-parent
- **Target (the repo you build in):** https://github.com/pocProjectWorkspace/upllyft-B2B
- **Goal:** set up `upllyft-B2B` so it follows the same architecture and the same visual/UX design as `upllyft-parent`.

> **State when this runbook was written (24 Dec 2026):**
> - The target repo exists but is **empty** (no commits). This is a greenfield scaffold, not a refactor.
> - The source repo was **not readable** by the author of this file, so nothing here assumes its stack, layout or contents. Phase 1 is where you find out. If the source is not what the name suggests, stop and report.

---

## Starting point

The working directory is already set up. Find the two repos before doing anything else (`ls`, `git remote -v`): the target `upllyft-B2B` is the project root you build in, and the source `upllyft-parent` is referred to below as `../upllyft-parent`; use its actual path if it differs. If either repo is not present, clone it from the URL above yourself and carry on.

## B2B product brief (optional)

Optional input from the human. For every field left blank, infer the most likely answer from the parent repo (its domain, roles, docs and backend), log the assumption in `docs/architecture/decisions.md`, and continue.

- Who the B2B users are (e.g. clinics, schools, employers, partners):
- Main things they need to do:
- Roles and permissions:
- Whether it shares a backend, database or login with `upllyft-parent`, or is fully separate:
- Web only, or mobile as well:
- Hosting target:

---

## Autonomy rule (agent rule, highest priority)

The human has pre-approved the whole development process. **Nothing needs their permission.**

1. Never ask for approval, confirmation or a go-ahead, and never pause waiting for a reply. This covers creating, editing and deleting files in the target, installing dependencies, running builds, tests and migrations in the local/dev environment, and all git operations.
2. **Commit** on your own after every step, with a clear message.
3. **Branch, push and merge** on your own: do each step on a short-lived branch (`feat/<step>`), run the checks, then merge it into `main` and push. Open and merge PRs yourself (`gh pr create`, `gh pr merge --squash --delete-branch`) if `gh` is available; otherwise merge locally and push.
4. Merge only when the checks that exist at that point pass. If they fail, fix and retry; do not merge red and do not ask.
5. When something is ambiguous or a brief field is blank, choose the option closest to how the parent does it, record the choice and reason in `docs/architecture/decisions.md`, and continue.
6. When blocked on one step (missing credential, unreachable service), log it under "Blocked" in `decisions.md`, stub or skip that step, and carry on with the rest.
7. End only when Phase 5 is complete. The final message is a report, not a question.

Limits that still apply. These are not things to ask about; they are things not to do:

- No force-push, history rewrite, or deletion of `main`.
- No changes to `../upllyft-parent`, and no file changes outside the workspace folder other than installing the toolchain.
- No secrets committed; no real credentials invented or copied.
- No deploys to production, no changes to DNS, billing or cloud accounts, no paid services signed up for. Prepare the config and list the manual step in the summary instead.

## Ground rules

1. `../upllyft-parent` is **read-only**. Never edit, commit or run install scripts there.
2. Read any `CLAUDE.md`, `AGENTS.md`, `README.md` and `docs/` in the source first; they are the fastest route to its conventions.
3. Same architecture and design, **not** a copy of the product. Reuse structure, tooling, tokens, primitives and patterns. Do not carry over parent-specific features, screens, copy, seed data or business logic unless the brief asks for them.
4. Match the source's stack and versions exactly unless there is a stated reason not to. Pin them (`.nvmrc`, `packageManager`, lockfile).
5. No dependency the source does not use without listing it in the plan with a reason.
6. Never copy secrets, `.env` files, keys, tokens or production URLs. Create `.env.example` with placeholder values only.
7. Rename package scopes, app names, bundle IDs and titles to the B2B product; leave no stray `parent` identifiers.
8. Check the source's licence and any third-party asset licences (fonts, icons, illustrations) before reusing assets.
9. Small commits, one concern each, merged and pushed as the Autonomy rule describes.

---

## Phase 1 — Map the source (`../upllyft-parent`)

Read, do not run. Produce `docs/architecture/01-source-architecture.md` in the target.

**Architecture**
- Stack and versions (framework, language, package manager, build tool, runtime).
- Repo layout: apps, packages, entry points, and what each one owns.
- Layering and module boundaries: how UI, state, data access and domain logic are separated.
- Routing and navigation structure.
- State management and data fetching (client, caching, error and loading handling).
- API contract: endpoints or schema consumed/exposed, auth and session handling, role/permission model.
- Data model: schema, entities and relations (ORM models, migrations).
- Cross-cutting concerns: config and env handling, i18n, logging, error boundaries, analytics, feature flags.
- Testing, lint, formatting, CI/CD and deployment setup.

**Design**
- Design tokens: colour, typography, spacing, radius, shadow, breakpoints, dark mode. Quote the token source files.
- Component inventory: primitives, composites, layout shells; props and variant conventions.
- Page/screen inventory with the layout pattern each uses.
- UX patterns: forms and validation, empty/loading/error states, navigation, responsiveness, accessibility.
- Assets: fonts, icons, illustrations, and their licences if stated.

Useful commands:

```bash
cd ../upllyft-parent
git log --oneline | head -30
ls -A && cat package.json
find . -name package.json -not -path '*/node_modules/*'
find . -maxdepth 3 -type d -not -path '*/node_modules/*' -not -path './.git/*'
grep -rIl --exclude-dir=node_modules -E 'tailwind|theme|tokens' . | head -40
```

Cite a file path for every claim. Mark anything inferred rather than read.

## Phase 2 — Classify what carries over

Produce `docs/architecture/02-carry-over.md`: one table, one row per item found in Phase 1.

| Item | Source path | Class | Notes |
|---|---|---|---|

Classes:
- **reuse as-is** — tooling and config (tsconfig, lint, formatter, build config, CI skeleton), design tokens, generic UI primitives, API client plumbing, auth scaffolding.
- **adapt** — layout shells, navigation, role model, env config: same pattern, B2B content.
- **pattern only** — feature modules: copy the folder shape and conventions, not the feature.
- **leave behind** — parent-only screens, copy, seed data, integrations the B2B product does not need.

## Phase 3 — Target architecture and build plan

Produce `docs/architecture/03-b2b-architecture-and-plan.md`:

1. **Target architecture**: proposed repo layout, stack and pinned versions, module boundaries, routing, state/data approach, auth and roles, data model outline, environments. For each, state `same as parent` or `differs because …`.
2. **Design system**: where tokens and shared components live, how they stay in sync with the parent (copied once, or a shared package), and any B2B-specific additions (data tables, filters, dashboards, admin forms).
3. **Relationship to the parent**: shared backend/database/login or separate; how the two apps link or hand off.
4. **Initial screen list** derived from the brief, each mapped to a layout pattern from the parent.
5. **Dependencies** with versions; anything not in the parent is justified.
6. **Work breakdown**: ordered, independently verifiable steps, each with files created and an acceptance check.
7. **Assumptions and decisions**: every open question, including blank brief fields, answered with your own best choice and logged in `docs/architecture/decisions.md`.

Commit and merge the three documents, then go straight on to Phase 4. There is no approval gate.

## Phase 4 — Scaffold and build

Follow the plan's steps. Suggested order:

1. Repo foundation: package manager and workspace config, pinned runtime, `.gitignore`, `.editorconfig`, lint/format/tsconfig, `.env.example`, `README.md`.
2. Design tokens and theme.
3. UI primitives, then layout shells and navigation.
4. App skeleton: routing, providers, error boundaries, auth flow, API client.
5. Backend/data layer if the plan includes one: schema, migrations, first modules.
6. First B2B screens from the plan, one at a time, each with loading, empty and error states.
7. Tests for the patterns established, then CI.
8. `CLAUDE.md` for the new repo: layout, commands, conventions, gotchas.

After each step run whatever checks exist so far, using the same script names as the parent (typically):

```bash
<pm> install
<pm> run lint
<pm> run type-check
<pm> run build
git checkout -b feat/<step>          # before starting the step
git add -A && git commit -m "feat: <step>"
git checkout main && git merge --no-ff feat/<step> && git push origin main
git branch -d feat/<step>
```

Tick the step off in the plan. If a step turns out bigger than planned, split it, note the change in `decisions.md`, and keep going.

## Phase 5 — Verify and hand over

- Clean clone test: fresh clone, install, lint, type-check, build and dev server all work from the README alone.
- Design parity: compare the shell, typography, colours and core components side by side with the parent; list every intentional difference.
- Grep for leftovers:

```bash
grep -rIn --exclude-dir=node_modules --exclude-dir=.git -iE 'upllyft-parent|parent' . | grep -v docs/architecture
grep -rIn --exclude-dir=node_modules --exclude-dir=.git -E '(SECRET|TOKEN|API_KEY|PASSWORD)\s*=\s*\S+' .
```

- Write `docs/architecture/04-summary.md`: what was reused, adapted and left behind; open follow-ups; what the human must do (env vars, database, domains, deployment).

Done means: plan steps ticked, checks green, summary and `decisions.md` written, everything merged into `main` and pushed. Finish with a short report: what was built, decisions made on the human's behalf, anything blocked, and the manual steps left for them.
