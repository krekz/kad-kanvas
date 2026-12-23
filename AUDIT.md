# kad-kanvas repository audit

Date: 2026-12-18. Scope: full repo (`src/`, `tests/`, Docker, config).
Method: manual code review plus a read-only Knip cross-check.
Baseline: `tsc` clean, 10/10 tests, build green.

Findings are ordered high to low. Each finding has evidence, impact, and a
fix. Only high findings were fixed in the accompanying commit. Medium and low
findings stay as backlog.

---

## High priority. Fix now

### H1. First-run race: two admins can register at the same time

Evidence: `src/lib/auth.server.ts`. The sign-up gate counts users in a
`before` hook, then Better Auth inserts the row. No lock protects the gap.
Two concurrent `POST /sign-up/email` requests on an empty database both see
zero users and both create accounts.

Impact: the single-admin rule breaks. A second account gets full editor and
data access.

Fix: serialize sign-up with an in-process lock around the check and insert.
One Bun process makes a mutex sufficient. Hold the lock from the `before`
hook until the `after` hook so the insert finishes inside the lock. A
single-row database guard is the long-term option.

### H2. SVG uploads serve inline with no sandbox header, so stored XSS is possible

Evidence: `src/routes/api/images/index.ts` stores SVG files unchanged.
`src/routes/api/files/$name.ts` serves them as `image/svg+xml` with a public
immutable cache header and no `Content-Security-Policy: sandbox`. An SVG
with a script element runs in the kad-kanvas origin when a victim opens
`/api/files/<id>.svg` directly.

Impact: stored XSS can steal the admin session. Uploads require auth, which
limits who can reach it, but guests and the admin both open these URLs.

Fix: serve SVGs with `Content-Security-Policy: default-src 'none'; sandbox`
and `X-Content-Type-Options: nosniff` on all file types. Stripping script
elements at upload is optional extra work.

### H3. No security headers anywhere

Evidence: no `Content-Security-Policy`, `X-Frame-Options`,
`X-Content-Type-Options`, or `Strict-Transport-Security` exists in `src/`.
HTML responses from TanStack Start carry no hardening headers.

Impact: the editor can be framed for clickjacking. User content can be
MIME-sniffed. No HSTS guidance reaches browsers.

Fix: set `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`,
and `Referrer-Policy: strict-origin-when-cross-origin`. Keep CSP limited to
`frame-ancestors 'self'` until inline scripts and embeds are inventoried.
Do not ship a strict CSP blind.

### H4. RSVP receipt cookie has no Secure flag

Evidence: `receiptCookie()` in `src/lib/server/rsvp-receipt.server.ts` sets
`HttpOnly; SameSite=Lax` and no `Secure`. On HTTPS deployments the browser
also sends the edit-token cookie over plain HTTP.

Impact: a network attacker can intercept guest RSVP edit tokens.

Fix: append `; Secure` when the configured public URL uses HTTPS.

### H5. Rate limiter trusts spoofable forwarded headers and never evicts buckets

Evidence: `clientIp()` in `src/lib/server/rate-limit.server.ts` takes the
first `x-forwarded-for` value verbatim. The buckets map never deletes expired
entries.

Impact: an attacker rotates a fake forwarded header per request and bypasses
the RSVP limit of 6 requests per minute per IP. The map also grows without
bound on a long-running server.

Fix: trust forwarded headers only when `TRUST_PROXY=1`. Sweep expired
buckets once the map passes 1000 entries.

### H6. Canvas autosave accepts an unbounded request body

Evidence: `PUT /api/cards/$id/canvas` parses JSON with `request.json()`
before any size check. `parseCanvasData` caps objects at 500, but the full
body is already in memory by then.

Impact: an authenticated attacker can consume memory with a huge body. Risk
is low with one admin. Risk grows if multi-user support ever ships.

Fix: reject `Content-Length` over 2 MB at the route before parsing. Legit
saves stay far below that limit.

---

## Medium priority. Backlog

### M1. Duplicate slug errors surface as raw 500s

`formatSlug(title)` on card creation can collide with an existing slug. The
database unique violation becomes a 500. Append `-2`, `-3`, and so on, or
return 409 with a clear message.

### M2. Two endpoints write overlapping card fields

`PATCH /api/cards/$id` and `PATCH /api/cards/$id/fields` overlap. The fields
route is a subset. Drift is a matter of time. Keep one route. GiftQrEdit uses
`/fields`. Editor settings use `/$id`.

### M3. Editor tab navigation can race the query cache

Editor tab navigation (`?tab=`) uses `startTransition` plus router navigate.
Rapid toggling relies on React 19 batching. It works today. Deriving tab
state from search params alone would be sturdier. Most of that work is done.

### M4. Client bundle has two large chunks

`.output/public` totals 1.7 MB. The largest JavaScript chunks are editor
related, and Fabric.js dominates. Options: lazy-load the editor canvas,
set `manualChunks` for Fabric, or accept the size for a self-hosted
audience.

### M5. Server errors are not logged

`src/lib` and `src/routes` contain zero `console.error` calls. Empty catch
blocks in image transcoding and music code swallow failures. Add structured
`console.error` calls with route context in handlers.

### M6. Upload transcoding buffers the whole file before the size check

`src/routes/api/images/index.ts` reads `file.arrayBuffer()` in full, then
checks the 5 MB limit. A 500 MB upload is fully buffered first. Check
`file.size` before reading.

### M7. Test coverage is one smoke file

Tests cover canvas parsing, countdown, navbar config, and the RSVP schema.
Routes, auth, and uploads have no tests. Add API integration tests for the
auth gate, the RSVP receipt flow, and file serving headers. The H2 and H4
fixes deserve regression tests.

### M8. SSR absolute URLs depend on env at module scope

`src/lib/api/queries.ts` builds absolute URLs from env at module scope. The
browser path returns relative paths, which is correct. SSR needs correct
env. Document this, or derive the base from the request Host.

### M9. Docker volume permissions were not re-verified

`docker-compose.yml` was not re-verified in this pass. The build was blocked
by registry access earlier. Re-verify volume permissions and the non-root
user before release.

---

## Low priority. Polish

### L1. Schema relation exports are unused

`userRelations`, `sessionRelations`, and the other relation exports in
`src/db/schema.ts` have no callers. Knip confirmed this. They are harmless.
Remove them for cleanliness.

### L2. CSV formula injection guard is partial

`escapeCsv` guards a leading `=`, `+`, `-`, `@`, tab, or carriage return. It
does not guard leading whitespace before those characters, such as `" =cmd"`.
Impact is minor because exports are admin only.

### L3. Four outbound links miss rel attributes

`target="_blank"` links in `RsvpTable.tsx`, `ContactView.tsx`,
`CalendarDrawerContent.tsx`, and `FeatureContent.tsx` lack
`rel="noopener noreferrer"`. LocationView already sets it correctly.

### L4. No CI pipeline

`.github/workflows/` does not exist. A push-triggered typecheck, test, and
build job would catch regressions.

### L5. Prettier is not wired as a script

The `prettier` binary exists in `node_modules/.bin`, but `package.json` has
no format script. Nine files failed `--check` during the audit. Add a
`bun run format` script and format the repo.

### L6. Knip flags unused shadcn exports

Thirty-one exports in `src/components/ui/` look unused. They are the
component library API surface. Keep them.

### L7. Knip flags used type exports

`Db`, `ObjectProps`, `SaveStatus`, and `EditorClipboard` have external
callers. Knip output was wrong here. No action.

---

## Verified not issues

Auth gating holds. Every `/api/cards*` and `/api/images*` handler checks
`getSessionUser` and returns 401 without a session. Guest RSVP POST is
public by design. Receipt-gated PATCH and DELETE verify the HMAC token with
`timingSafeEqual`. CSV export requires auth.

IDOR risk is low. One admin owns every card, so card IDs are the only
tenant boundary.

Path traversal protection holds. `/api/files/$name` strips characters
outside `[A-Za-z0-9._-]`, rejects `..`, and joins under `uploadDir()`.

CSRF protection rests on the Better Auth session cookie, TanStack server
functions, and `SameSite=Lax` on the receipt cookie. No explicit CSRF token
exists. Cross-site form POSTs stay ineffective under these settings. Revisit
this if cookies ever become `SameSite=None`.

SQL injection surface is clean. Drizzle parameterized queries run
throughout. No string-concatenated SQL exists.

Canvas validation enforces a 500-object cap, dimension caps, and a group
depth limit.

Secrets handling is clean. `.env` is gitignored. Only `.env.example` is
tracked. Secret loaders fail fast when a required value is missing. No
secrets exist in code.
