# Gas Station Portal

Desktop app for gas station operators (shifts, cash management, stock/dip readings). Built with Electron + React 19 + TypeScript, bundled by electron-vite. Solo-developer project.

Reference material (specs, sketches, sample PDFs/spreadsheets) lives one level up in `../`. Read it when a task touches business rules.

## Commands

- `npm run dev` — run the app with HMR
- `npm run typecheck` — node + web projects; must pass before finishing a task
- `npm run lint` / `npm run format` — ESLint / Prettier
- `npm run build` — typecheck + production build

Always run `typecheck` and `lint` after changes. Don't claim a UI change works unless it was run in `npm run dev`.

## Structure

- `src/main` — Electron main process (windows, filesystem, DB, IPC handlers). Node APIs allowed.
- `src/preload` — the only bridge between main and renderer. Expose a minimal, typed API via `contextBridge`; update `index.d.ts` with it.
- `src/renderer/src` — React UI. No Node/Electron imports here; talk to main only through the preload API.

- `src/shared` — channel names and payload types used by main, preload and renderer (`ipc.ts`); import types only, no runtime code from the renderer.
- `src/main/db` — the on-device SQLite database (`better-sqlite3`, WAL, `synchronous = FULL`) in the user-data folder, with append-only migrations tracked by `user_version`. `src/main/outbox` holds the queue of writes waiting for the server and its IPC handlers (payloads validated with Zod). `src/main/sync` is the sync engine: `Connectivity` probes the API's liveness endpoint (not `navigator.onLine`), `SessionStore` keeps each user's tokens encrypted with the OS keychain (`safeStorage`) so queued writes go out after a restart and after sign-out (on a machine with no keychain, such as a bare Linux box or the CI runner, tokens stay in memory only: a queued write survives a restart but waits for the person to sign in again, and there is no offline sign-in; the E2E suite tests both cases), and `SyncEngine` sends the queue under the author's session with the outbox id as `Idempotency-Key`, renewing tokens through `/auth/refresh`. One shift's writes go in order (`shift-start`, records, `shift-close`); a close addresses the shift as `shifts/{shiftId}/close` and the engine fills in the server id. A 409 counts as sent only when its message says it was already saved. `src/main/shifts` keeps the shifts of this device (`local_shift`): `start`, `adopt` and `finish` each write the shift and everything to send about it in one SQLite transaction, so nothing waits for the server and a shift is never half saved. Screens call `finishShift(shift, writes)` (`features/shift/local.ts`); the main process stamps each write with the shift's client id and `recordedAt`, and every write names the shift by `shiftClientId`, never by a server id (which a shift started offline does not have yet). Only cashiers have shifts (`trackShift`), each entered on a till (`shifts.start(userId, { tillNumber })`). A cashier chooses nothing: signing in starts the shift (`features/shift/start.ts`) on the till of this computer (`window.api.device`, kept in SQLite by `src/main/device`). It works offline. The review screen (`supervisor-shift-step-one`, shared with the manager) shows a card for every shift a cashier has submitted on the business day, numbered in the order submitted. A supervisor or manager gives each one a till from the shop's tills (`GET /tills`, `PUT /shifts/:id/till`): one till per shift, any number of shifts per till. It starts empty (`assignedTill`, separate from `tillNumber`, the computer's till), and every submitted shift the server knows needs one before Next. Approved shifts are locked. The table below is independent of assigning: it covers every submitted shift, one column per shop till by the computer's till (`tillNumber`), two shown until "Add till", with a Total column. Separately, finishing approves each shift that has a till (`POST /shift-approvals` with `shiftId`). A manager or supervisor can sign in on a computer that is not a till, so the first time one signs in on a computer the home screen asks what it is (`features/device-setup`) and shows nothing else until they answer. "Till" (after a confirmation) has the server (`POST /tills`) give the next free number to the device id this computer made, kept for good; "not a till" marks it so cashiers cannot start a shift there. Neither can be changed afterwards (`DeviceSettings` refuses it). The API's `SHIFT_TILL_COUNT` says how many tills the shop has. With no till, no shift starts and the home screen says why. The supervisor's and manager's records belong to a business date instead: screens call `saveDayRecords(userId, writes)` (`features/shift/local.ts`, `shifts.saveDay`), which queues them with no shift and no close, each payload carrying its own `userId` and `businessDate` (the device's local date, like the scratch-ticket sheet), and their drafts are kept per day (`day:<date>`) rather than per shift. `src/main/auth` lets a person who signed in on this device sign in again with no server: after an online sign-in the password is hashed with scrypt (random salt) and sealed with the keychain; nothing is stored without a keychain. It allows 5 tries before a 15-minute lock and stops working 30 days after the last online sign-in. A user who can sign in offline keeps their session after sign-out, and the renderer renews an expired access token through the device (`session.renew`) before giving up on a 401. `src/main/cache` keeps the last server answer per read; `cachedRead` (`lib/cached-read.ts`) wraps the reads of the review and prefill steps, falls back to that copy only when the server cannot be reached (never over a server error), scopes it per user, and `StaleDataNotice` tells the person it is a saved copy. Today's shift list is cached under today's date so yesterday's is never shown as today's, and it is merged with the shifts this device holds (`shifts.today`, owner name and role saved at start), so a shift made or finished offline appears in the review; if the server cannot be reached the list shows only this device's shifts, with a notice. Totals for a shift this device holds are summed from its saved records in cents (`src/main/shifts/consolidate.ts`, matching the server's rounding); only shifts the device does not hold are asked of the server. The Sync status screen (`features/sync/issues-screen`, opened from the status pill, which becomes a link while changes wait and someone is signed in) has two lists. Changes still waiting to be sent are shown with the reason each has not gone yet (`features/sync/waiting.ts`: sending, waiting for a sign-in, for a connection, for an earlier change of the same shift, or a server problem that will be retried), and a Try now button. Changes the server refused (`needs_attention`) are listed under Need attention (`features/sync/issues-screen`, opened from the status pill), where each can be sent again (`outbox.retry`, same idempotency key, and the rest of a shift held behind a refused start follows) or all saved to a JSON file the person chooses (`outbox.exportEntries`, native save dialog in the main process). There is deliberately no way to delete one, so nothing entered can be lost from there. Wizard drafts (cashier, supervisor, manager entries, not the reviewed shifts) are saved per user and shift in localStorage by `features/daily-shift/drafts.ts` and brought back after a restart; `deactivateDrafts` clears them from memory on sign-out and `discardDrafts` removes them once a shift is saved. A development or e2e run can set `GSP_API_BASE_URL` and `GSP_SYNC_PROBE_MS` (ignored in a packaged app). Main-process tests run in the Vitest `main` project (plain Node), picked up by `npm run test:unit`.

Each computer belongs to a site (`DeviceSettings`, chosen by a manager under Configuration; unset means the first site). The main process adds its `siteId` to shift starts and to the fuel dip and delivery day records. Dispatch (`features/dispatch`) is online only. A supervisor or manager sees a banner (`features/dip-request`) when dispatch asks their site for a dip.

Admins also manage the drivers (`features/drivers`) and the trucks and trailers (`features/fleet`) dispatch plans with. Onboarding: an `ADMIN` account adds sites and their tanks (capacity, safe fill, buffer volume) under Sites (`features/site-onboarding`, online only). Admins cannot be registered; the API's `npm run seed:admin` creates the demo one.

Organize renderer code by feature, not by file type:

```
src/renderer/src/
  features/<feature>/<unit>/   # one screen or form per unit, e.g. features/auth/login/
    index.tsx                  # the component (named export)
    types.ts                   # props, hook and form types
    constants.ts               # constants used by this unit
    schema.ts                  # Zod schema
    hooks.ts                   # custom hooks
  components/                  # shared UI
    <name>/                    # shared component (e.g. text-field/)
      index.tsx                # the component (named export)
      types.ts                 # optional
      constants.ts             # optional
      hooks.ts                 # optional
    ui/                        # generated shadcn/ui
  hooks/                       # shared hooks
  lib/                         # pure utilities
```

- Folders are kebab-case. A unit's component lives in `index.tsx` and is imported by folder path (`@/features/auth/login`, `@/components/text-field`). Don't deep-import its other files.
- No feature-level barrel `index.ts`; import the unit directly.
- Feature units and shared component folders use the same file names: `index.tsx`, `types.ts`, `constants.ts`, `hooks.ts`, plus `schema.ts` where there's a form. Only add the files a folder needs.

## Environment

- electron-vite loads `.env.development` (`npm run dev`) and `.env.production` (`npm run build*`). Only `MAIN_VITE_*`, `PRELOAD_VITE_*` and `RENDERER_VITE_*` variables are exposed, and they are inlined into the bundle.
- All `.env*` files are gitignored except `.env.example`. Keep it in sync with the variable names (placeholders only, never real values).
- Type new variables in `src/main/env.d.ts` or `src/renderer/src/env.d.ts`.
- Database (Postgres) credentials are `MAIN_VITE_` only; never use a `RENDERER_VITE_` prefix for secrets. Production variables are public in the packaged app, so no secrets there either.

## Electron security (non-negotiable)

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` where possible.
- Never expose `ipcRenderer` or `require` wholesale. Expose one narrow function per operation.
- Validate and type every IPC payload in the main handler; never trust renderer input.
- No remote content in the app window; the CSP in `index.html` is strict. Its `connect-src` allows `'self'` and the origin of `RENDERER_VITE_API_BASE_URL`, filled in at build time by `build-tools/csp.ts` (never hard-code an address there). The main process's `MAIN_VITE_API_BASE_URL` (used by the background sync) is checked the same way, so a build with no address fails instead of producing an app that silently never syncs; CI sets both for the E2E job because `.env.production` is not in the repository. A production build fails unless that address is https, and warns while it is still the `api.example.com` stand-in, so set the real one in `.env.production` before shipping. Test builds against another address use `electron-vite build --mode development`.
- Secrets never go in the renderer or the repo.

## TypeScript

- `strict` stays on. No `any`; use `unknown` and narrow. No `@ts-ignore` (use `@ts-expect-error` with a reason).
- ESLint enforces `interface` for object shapes (`consistent-type-definitions`) and explicit return types on functions; use `type` for unions and intersections.
- Model states with discriminated unions rather than boolean flags.
- Interfaces and type aliases live in the relevant `types.ts` (or the API's `src/types/<feature>.types.ts`), never inline in a component, hook or service. This includes DB row shapes.
- Never hard-code a role code string (`'CASHIER'`, …). Use the `UserRole` enum (`features/auth/constants.ts` here, `src/constants/role.constants.ts` in the API). If a needed enum or constant group doesn't exist yet, create it in a constants file first.
- Share IPC channel names and payload types from one place so main, preload and renderer can't drift.
- Use `import type` for type-only imports.
- Put a unit's types in its `types.ts` and its constants in its `constants.ts`, not inline in the component or hook. Every component has its own pair; don't share one across components.

## React

- Function components and hooks only. React 19: no `forwardRef` (ref is a prop), use `use`, `useActionState`, `useOptimistic` where they fit.
- Keep components small and single-purpose; extract logic into custom hooks.
- Derive state instead of syncing it with `useEffect`. Effects are for synchronizing with external systems only, and need cleanup.
- Don't add `useMemo`/`useCallback` by default; add only for measured problems or stable-identity needs. (If React Compiler is adopted, remove existing manual memoization.)
- Lift state only as high as needed. Prefer local state, then context, then a store (e.g. Zustand) if it's truly shared.
- Server/async data: use a data-fetching layer (TanStack Query) rather than hand-rolled `useEffect` fetching, once IPC calls multiply.
- Role-based access: never compare roles in components. Add the module/action to `ACCESS` in `features/auth/permissions.ts` (roles come from the `UserRole` enum) and check it with `useCan(module, action)` or `<Can>`. The UI only hides things; the API must enforce the same rule.
- Stable `key`s from data ids, never array index for dynamic lists.
- Forms: one unit per form. `schema.ts` holds the Zod schema; `types.ts` infers the values type with `z.infer`; `hooks.ts` has a `use<Name>Form` hook that wires `useForm` + `zodResolver` and returns `{ form, handleSubmit }`; `index.tsx` calls the hook, wraps the markup in the shadcn `Form`, and renders fields. Reuse the same schema in main to validate before persisting.
- Form fields: use the shared `TextField` (`@/components/text-field`), a react-hook-form `Controller` wrapper that takes `name`, `label`, optional `description` and any input props. Add similar shared field components rather than wiring `FormField` by hand in each form.
- Accessibility: semantic elements, labels on every input, keyboard-operable controls, visible focus.

## Styling

- Tailwind CSS v4 (via `@tailwindcss/vite`) plus shadcn/ui (Radix, `new-york` style, lucide icons). Theme tokens are CSS variables in `src/renderer/assets/main.css`; change the theme there, not per component.
- Style with Tailwind utilities and merge conditional classes with `cn()` from `@/lib/utils`. No arbitrary values when a token exists. No inline styles except for dynamic values.
- Theme: light only (no dark mode, no toggle), inspired by oracle.com: warm grey page, white rounded cards, near-black ink, red primary, deep teal for banners/navigation. Tokens live in `:root` in `main.css`.
- Always use semantic colour classes (`bg-background`, `text-muted-foreground`, `border-border`, `bg-primary`). Never hard-code hex/`slate-500` colours.
- Status meaning has its own tokens: `success`, `warning`, `info`, `destructive` (each with `-foreground`). Use them only for meaning (e.g. low stock = warning, cash variance = destructive), never decoration.
- `sidebar-*` tokens are for the app navigation; `chart-1..5` for charts. Add new tokens in `:root` and register them in `@theme inline`.
- Import with the `@/` alias (maps to `src/renderer/src`).

## UI components (shadcn/ui)

- Add components with `npx shadcn@latest add <name>`. The CLI can't detect this Electron setup and may write to a literal `@/` folder; if so, move the files into `src/renderer/src/components/ui/`.
- `components/ui/` is generated code: excluded from ESLint and Prettier, so don't hand-edit it. Wrap or compose in `components/` or the feature folder instead; if a real change is needed, do it deliberately and say so.
- Forms use the shadcn `Form` primitives with React Hook Form + Zod.
- Tables use TanStack Table (`@tanstack/react-table`) rendered with the shadcn `Table` components. Define column definitions per feature, keep them typed, and keep row/sorting/filtering state in the table, not duplicated in React state.
- Use lucide-react for icons.

## Domain rules

- Money: store and compute in integer minor units (cents), never floats. Format only at the display edge with `Intl.NumberFormat`.
- Fuel volumes: keep units explicit in names (`litres`, `dipMm`); no bare numbers.
- Dates/times: store ISO 8601 UTC; convert to local at display. A shift's business date is not necessarily its calendar date.
- Records that affect cash or stock are append-only or audited; correct via adjustments, not silent edits.

## Code style

- Prettier and ESLint are the source of truth (`.prettierrc`, `eslint.config.mjs`); don't hand-format or debate style.
- Named exports; default export only where a tool requires it.
- File names: component files are `PascalCase.tsx`, except a unit's main component, which is `index.tsx`. Everything else is `camelCase.ts`, or the fixed unit names `types.ts`, `constants.ts`, `schema.ts`, `hooks.ts`.
- Comments explain _why_, not what. Delete dead code instead of commenting it out.
- Handle errors explicitly at boundaries (IPC, file I/O, parsing); surface user-friendly messages, log details.

## Testing

Three layers; pick the cheapest one that can catch the bug.

| Layer     | Tool                                               | Files                         | Command                  |
| --------- | -------------------------------------------------- | ----------------------------- | ------------------------ |
| Unit      | Vitest + React Testing Library (jsdom)             | `src/**/*.test.ts(x)`         | `npm run test:unit`      |
| Component | Vitest Browser Mode (real Chromium via Playwright) | `src/**/*.component.test.tsx` | `npm run test:component` |
| E2E       | Playwright driving the built Electron app          | `e2e/*.spec.ts`               | `npm run test:e2e`       |

- Tests live next to the code they cover (`Foo.tsx` / `Foo.test.tsx`); E2E lives in `e2e/`.
- Unit: pure logic (money, volume, date maths, schemas, hooks) and simple component behaviour. Highest priority is the money/volume/date calculations.
- Component: anything that needs real layout, focus, keyboard or CSS (dialogs, tables, forms). Use `vitest-browser-react` and role/label locators.
- E2E: a few critical user journeys through the real app including main/preload/IPC (e.g. open shift, record dip reading, close shift). `npm run test:e2e` builds first. Keep these few and stable.
- Query by role/label/text, never by class or implementation detail. Prefer `userEvent` / locator clicks over firing events.
- Don't mock what you own; mock only the IPC boundary (the preload API) in unit/component tests.
- `pre-push` runs typecheck, lint and unit tests. Run `npm test` (unit + component) before finishing a task; run `test:e2e` when touching main, preload or critical flows.
- Setup files: `src/renderer/src/test/setup.unit.ts` and `setup.component.ts`. Config: `vitest.config.mts`, `playwright.config.ts`.

## Git hooks and commits

Husky runs these automatically; never bypass with `--no-verify`. Fix the cause instead.

- `pre-commit` — `lint-staged` (ESLint `--fix` + Prettier on staged files), then `npm run typecheck`.
- `commit-msg` — commitlint enforces Conventional Commits.
- `pre-push` — `npm run typecheck`, `npm run lint` and `npm run test:unit`.

Commit format: `type(scope): subject`

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Scope optional, lowercase, names the feature (`shifts`, `stock`, `cash`, `main`, `preload`).
- Subject: imperative mood, lowercase start, no trailing period, header ≤ 120 chars.
- Body (optional, blank line after header): explain why, wrap at 100 chars.
- Breaking changes: `!` after type/scope and a `BREAKING CHANGE:` footer.
- One logical change per commit.

## CI (GitHub Actions)

`.github/workflows/ci.yml` runs on pull requests into `main`, from any branch (there is no `dev` branch).

Parallel jobs: typecheck, lint, prettier (`npm run format:check`), unit tests, component tests, E2E tests (under `xvfb`). All must pass to merge; mark them as required checks in branch protection for `main`.

- CI overrides the Electron mirrors from `.npmrc` with the official GitHub downloads.
- E2E runs with a fresh temp `--user-data-dir` (and `--no-sandbox` when `CI` is set); keep new E2E tests independent of persisted state.

## Working agreements for Claude

- Match existing patterns before introducing new ones; ask before adding dependencies or restructuring.
- Make the smallest change that solves the task; no drive-by refactors.
- Don't touch `out/`, `build/` or `node_modules/`.
- Commit only when asked.
