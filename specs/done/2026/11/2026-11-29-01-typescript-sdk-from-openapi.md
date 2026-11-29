---
model: sonnet
effort: high
pr: batch
automerge: false
---

# Build the first TypeScript SDK, generated from SolidPing's OpenAPI spec, with a thin hand-written client on top

GitHub Issue: https://github.com/fclairamb/solidping-typescript/issues/4

## Source

Florent filed #4 as the TypeScript part of fclairamb/solidping#1117 (full cross-language
design). The issue is the authoritative target: its code samples must run unchanged, and its
rules are settled: one client object, one attribute per resource (`statusPages`,
`maintenanceWindows`, `runNow` in TypeScript), arguments as one typed object with the API field
names, results as plain objects typed by interfaces, `list` returning an async iterator that
hides pagination, one error hierarchy, default retries (2) and timeout (30 000 ms), the
`request()` escape hatch, forward compatibility, `User-Agent: solidping-typescript/<version>`,
`SOLIDPING_LOG=debug`, built-in `fetch` and no runtime dependency, server side only (Node 24+,
Deno, Bun). Decided scope: checks, incidents, status pages, maintenance windows, channels;
`request()` covers the rest. Read the issue body in full before starting: this spec maps it
onto the repository and onto what the Python SDK already settled, it does not restate every
rule.

## Problem

The repository is only a bootstrap (`git log`: `chore: bootstrap the repository`): `LICENSE`,
`README.md` (first quickstart only, "not published yet"), `AGENTS.md` (rules, no layout yet),
`release-please-config.json` (`release-type: node`, `initial-version: 0.1.0`, package
`solidping`), `.release-please-manifest.json` (`{}`), `.github/renovate.json` (custom regex
manager on `Makefile`'s `SOLIDPING_VERSION`, label `solidping-bump` on SolidPing bumps),
`.github/workflows/pr-title.yml` and `.github/workflows/release-please.yml` (its `npm` job runs
`npm ci`, `npm run build`, `npm publish --provenance --access public` on Node 24). There is no
`package.json`, no `Makefile`, no source, no tests and no CI workflow.

The Python SDK (fclairamb/solidping-python#4) is implemented on its branch
`wt/feat/todos-2026-11-29` (commits `dad0e4e`, `3927bc1`, `2a100ad`, not merged yet). It is the
reference for layout and behaviour, and it already settled facts this spec reuses:

- `Makefile`: `SOLIDPING_VERSION = v0.59.0` under the Renovate comment;
  `SOLIDPING_IMAGE = ghcr.io/fclairamb/solidping:$(patsubst v%,%,$(SOLIDPING_VERSION))` (the
  image tag has no leading `v`); `SPEC_URL` is the raw GitHub URL of
  `server/internal/app/openapi/openapi.yaml` at the tag, downloaded to `openapi/openapi.yaml`
  (committed). Targets `generate`, `lint`, `test`, `test-server`, `test-server-stop`.
- Test server: `docker run -p 4000:4000 -e SP_RUNMODE=test
  -e SP_SERVER_RATE_LIMITING_REQUESTS_PER_MINUTE=0 -e SP_SERVER_RATE_LIMITING_MAX_CONCURRENT=0`,
  health on `/api/mgmt/health`. Test mode seeds the org `test` and the user `test@test.com`
  (password `test`); the tests `POST /api/v1/auth/login` (`{org, email, password}` →
  `accessToken`) then `POST /api/v1/orgs/test/tokens` (`{name}` → `token`) to get a personal
  access token. `SOLIDPING_TEST_URL` (default `http://localhost:4000`); without a server the
  tests skip, unless `SOLIDPING_TEST_REQUIRED=1` (set in CI) makes them fail.
- Generation: an in-repo generator (`scripts/generate.py`) emitting the models and an
  operation table (`operationId` → method, path, path and query parameters, response model,
  list item model). Resources call operations by `operationId`, and a test checks every id used
  exists, so a spec bump that renames one fails loudly.
- Operation ids per resource: checks `listChecks`, `getCheck` (uid or slug), `createCheck`,
  `upsertCheck` (`PUT /checks/{slug}`, same template as `getCheck`'s `/checks/{checkUid}`),
  `updateCheck`, `deleteCheck`, `runCheckNow`; incidents `listIncidents`, `getIncident`,
  `acknowledgeIncident` (`POST .../incidents/{uid}/ack`), `unacknowledgeIncident`,
  `snoozeIncident`, `unsnoozeIncident`, `resolveIncident` (incidents have no create/update/delete).
- Pagination (`_pagination.py`): follow `pagination.cursor` verbatim and unwrap `data`. The API
  returns a cursor even on the last page, so iteration ends on an empty page, a page shorter
  than the requested `size`, no cursor (unpaginated lists) or a cursor that did not move.
- Error shape `Error` of the spec: `title`, `code`, `detail`, `fields` (for
  `VALIDATION_ERROR`); the `code` enum stays open, mapping is by HTTP status.
- CI layout: `ci.yml` (lint plus a "generated code is up to date" step skipped on
  `solidping-bump` PRs, a test matrix on the minimum and the latest runtime against
  `make test-server`, a packaging check) and `regenerate.yml` (on a `solidping-bump` PR:
  `make generate`, commit and push with `CI_PAT` when something changed).
- README samples are extracted and run unchanged (`tests/test_quickstart.py`); the explicit
  configuration sample (`https://solidping.acme.com`, org `acme`, token `...`) is redirected to
  the test server by the test harness, not by editing the sample.

## Why a spec

- New public API surface designed from scratch (the whole package).
- Far beyond ~4 files / ~150 lines: generator, client layer, five resources, CI, tests,
  packaging.
- Design decisions left to the implementer: the generator, the toolchain (build, lint, tests).

## Proposal

1. **Packaging.** `package.json`: `name: solidping`, `version: 0.1.0` (release-please bumps it),
   `type: module`, `engines.node: >=24`, `exports` (`.` → `./dist/index.js` with `types`
   `./dist/index.d.ts`), `files: ["dist"]`, `sideEffects: false`, no `dependencies`. Dev
   dependencies only (`typescript`, the lint tool, `yaml` for the generator, `@types/node`).
   Scripts: `build` (`tsc -p tsconfig.build.json` to `dist/`, ESM + `.d.ts`), `lint`,
   `typecheck`, `test`, `generate`. Commit `package-lock.json` (the release job runs `npm ci`).
   `tsconfig.json`: `strict`, `module`/`moduleResolution` `nodenext`, `target` `es2024`,
   `erasableSyntaxOnly` and `rewriteRelativeImportExtensions` so sources and tests run directly
   on Node 24's type stripping (`node --test`) and still build with `tsc`.
2. **Version in the `User-Agent`.** `src/version.ts` exports `VERSION = '0.1.0'` with an
   `// x-release-please-version` marker; add it to `release-please-config.json` as an
   `extra-files` entry (`{ "type": "generic", "path": "src/version.ts" }`) so each release bumps
   it. A test checks it equals `package.json`'s version.
3. **`Makefile`.** Copy the Python one (Renovate block unchanged so `.github/renovate.json`
   matches, `SOLIDPING_IMAGE`, `SPEC_URL`, `test-server`, `test-server-stop`, `TEST_PORT`), with
   `generate` running `node scripts/generate.ts openapi/openapi.yaml src/generated` then the
   formatter on `src/generated`, `lint` running the lint tool and `tsc --noEmit`, and `test`
   running `npm test`.
4. **Generation** (see open question 1), into `src/generated/` (committed, a `DO NOT EDIT`
   header naming the generator and `make generate`):
   - `models.ts`: one `export interface` per object schema of `components/schemas`, API field
     names unchanged, optional where not `required`, `nullable` as `| null`, plus an index
     signature (`[key: string]: unknown`) so unknown response fields are kept and typed. String
     enums become open unions (`'http' | 'tcp' | ... | (string & {})`) so `x-gopher` type-checks
     and completion still lists the known values. Request bodies get their own input interfaces
     from the request schemas.
   - `operations.ts`: `OPERATIONS`, `operationId` → `{ method, path, pathParams, queryParams }`,
     plus per-operation type aliases (query, body, response, list item) the resources use.
   - Handle the `/checks/{slug}` vs `/checks/{checkUid}` template clash by keying on
     `operationId`, never on the path.
5. **Hand-written layer** in `src/`:
   - `client.ts`: `export default class SolidPing`, `constructor(options?: { url?, org?, token?,
     timeout?, maxRetries? })`. Env fallback `SOLIDPING_URL` (default `https://solidping.io`),
     `SOLIDPING_ORG`, `SOLIDPING_TOKEN`, read through `globalThis.process?.env` (Node, Bun, and
     Deno 2's `process`), falling back to `Deno.env.get` when `process` is absent. Missing org or
     token throws `SolidPingError` with the variable to set. `timeout` 30 000 ms by default
     (`AbortSignal.timeout`), `maxRetries` 2. Headers `Authorization: Bearer <token>`,
     `User-Agent: solidping-typescript/<VERSION>`, `Accept: application/json`. `request<T =
     unknown>(method, path, body?, query?)` returns the decoded JSON (or `undefined` on 204) with
     the same auth, retries and errors. Resource attributes `checks`, `incidents`, `statusPages`,
     `maintenanceWindows`, `channels`. The org is injected into the paths, never an argument.
   - `retry.ts`: same policy as Python: exponential backoff with jitter on connection errors,
     timeouts, 429 and 5xx; 429 waits for `Retry-After` (seconds or HTTP date); `POST` is retried
     only on 429; `maxRetries: 0` disables.
   - `errors.ts`: `SolidPingError` (base, extends `Error`), `APIError` (`status`, `code`, `title`,
     `detail`, `fields`), `NotFoundError` (404), `AuthenticationError` (401),
     `PermissionDeniedError` (403), `ValidationError` (400, 422), `ConflictError` (409),
     `RateLimitError` (429), all subclasses of `APIError`; `APIConnectionError` and
     `APITimeoutError` (subclass of the connection error), subclasses of `SolidPingError`. Set
     `name` on each so logs read well. A non-JSON error body still maps by status.
   - `pagination.ts`: an async generator with the Python stop rules above. `list()` returns an
     `AsyncIterable` directly (not a promise), so `for await (const c of sp.checks.list(...))`
     works as in the issue.
   - `resources/`: one file per resource, methods `list(query?)`, `get(id, query?)`,
     `create(body)`, `update(id, body)`, `delete(id)` where the API has them, plus `checks.upsert`
     and `checks.runNow`, and the incident actions `acknowledge`, `unacknowledge`, `snooze`,
     `unsnooze`, `resolve`. Parameters are typed with the generated query/body types; results
     with the generated response types.
   - Debug: `SOLIDPING_LOG=debug` writes method, path, status and duration (and each retry) to
     stderr through `console.error`; the token and the `Authorization` header are never written.
   - `index.ts`: default export `SolidPing`, named exports of the error classes and the
     generated model types (`import SolidPing, { APIError, NotFoundError } from 'solidping'`).
6. **Tests** (`node:test`, `test/*.test.ts`, run with `node --test` on the sources):
   - `quickstart.test.ts`: extract the ```` ```ts ```` blocks of the README, check there are
     exactly the three samples of the issue, and run them unchanged (written to a temp `.ts`
     module importing `solidping` from the built package or a path alias): the first with
     `SOLIDPING_URL`/`SOLIDPING_ORG`/`SOLIDPING_TOKEN` pointing at the test server; the explicit
     configuration and `request()` samples with `globalThis.fetch` wrapped to rewrite
     `solidping.acme.com` → the test server, `/orgs/acme/` → `/orgs/test/` and `Bearer ...` →
     the real token. Clean up the created check.
   - `resources.test.ts`: a CRUD round trip per resource against the server, and `list` crossing
     at least two pages (small `size`) then stopping.
   - `errors.test.ts`: bad token → `AuthenticationError`; `checks.get('missing')` →
     `NotFoundError` with `code` and `title`; invalid body → `ValidationError` with `fields`.
   - `retry.test.ts` and `pagination.test.ts`, the only offline ones (a fake `fetch`, since a
     server cannot be made to fail on demand): 503 then 200 retried; `POST` on 503 not retried;
     429 with `Retry-After` waits; `maxRetries: 0` makes one call; network error →
     `APIConnectionError` after the retries; timeout → `APITimeoutError`; the pagination stop
     rules.
   - `models.test.ts`: an unknown response field is kept; an unknown enum value is accepted at
     compile time (`tsc --noEmit` over a fixture) and at run time.
   - `logging.test.ts`: `SOLIDPING_LOG=debug` logs requests and never the token.
   - `operations.test.ts`: every `operationId` used by `src/resources/` exists in `OPERATIONS`;
     `VERSION` equals `package.json`'s version.
7. **CI** (`.github/workflows/ci.yml`), copying the Python layout:
   - `lint`: `npm ci`, lint, `tsc --noEmit`, and "generated code is up to date" (`make generate`
     then `git diff --exit-code -- openapi src/generated`), skipped on `solidping-bump` PRs.
   - `test`: matrix Node `24` and `latest` (`actions/setup-node`), `make test-server`,
     `SOLIDPING_TEST_REQUIRED=1 make test`, server logs on failure.
   - `runtimes`: `npm run build`, then the README quickstart against `make test-server` on Deno
     (`denoland/setup-deno`, `deno run --allow-net --allow-env`) and on Bun (`oven-sh/setup-bun`),
     importing the built `dist/`.
   - `build`: `npm run build`, `npm pack`, install the tarball in a temp project and import it
     (`node -e "import('solidping').then(m => console.log(typeof m.default))"`).
   - Copy `regenerate.yml` from the Python repo, with `actions/setup-node` and `npm ci` instead of
     uv, committing `openapi` and `src/generated`.
8. **Docs.** README: install, the three samples of the issue verbatim, configuration (options
   and env vars, `timeout` in milliseconds), errors, retries, `request()`, `SOLIDPING_LOG`, the
   runtimes supported (and "not for browsers"). Keep "not published yet" until the first npm
   release. `AGENTS.md`: add the Layout and Commands sections as in the Python repo
   (`src/generated/` never edited by hand, `make generate`, `make test-server`, `make test`, the
   quickstart test that pins the README samples).
9. **Release.** `release-please.yml` needs no change (it already runs `npm ci` and
   `npm run build`). The first release PR will be `chore(release): v0.1.0`. npm trusted
   publishing needs an existing package: say in the PR that Florent publishes `0.1.0` by hand,
   then adds the trusted publisher (`fclairamb/solidping-typescript`, `release-please.yml`,
   environment `npm`).

## To verify

- That the Python facts above still hold at the `SOLIDPING_VERSION` in use (seeded user,
  `SP_RUNMODE`, image tag, health path, token creation endpoint).
- That the npm name `solidping` is still free (`npm view solidping` returned 404 on
  2026-11-29): if someone took it since, stop and report it in the PR rather than renaming the
  package. Until Florent's first manual publish, the name is not reserved.
- That Node 24's type stripping runs the sources and tests as written (no enums, no parameter
  properties, no namespaces in hand-written code; the generated code obeys the same rule).
- How `getCheck` treats a slug (`sp.checks.get('missing')` must give a 404, not a 400).

## Open questions

1. **Which generator?** Recommended: a small in-repo generator, `scripts/generate.ts` (run by
   Node 24 directly, `yaml` as a dev dependency), mirroring `scripts/generate.py`: it emits
   interfaces with index signatures, open enum unions and the operation table, so the output is
   exactly what the SDK exposes and the two SDKs keep the same structure. Trade-off: more code
   to own than `openapi-typescript`, whose types are closed (strict enum unions, no index
   signatures) and which emits no runtime operation table, so it would still need a second
   generator step and type wrappers to meet the forward-compatibility rule.
2. **Which toolchain?** Recommended: `tsc` for the build, `node:test` for the tests (no test
   framework to install, runs on the sources through type stripping), and Biome for lint and
   format (one dev dependency instead of ESLint plus Prettier). Trade-off: `node:test` has a
   thinner mocking and reporting story than Vitest, which the offline tests barely need (a fake
   `fetch` is a plain function).

## Resolved open questions

1. **Generator:** write a small in-repo generator, `scripts/generate.ts` (run by Node 24 directly, `yaml` as a dev dependency), mirroring `scripts/generate.py` of the Python SDK: interfaces with index signatures, open enum unions and the operation table. Do not use `openapi-typescript`. (autopilot: recommended answer)
2. **Toolchain:** use `tsc` for the build, `node:test` for the tests, and Biome for lint and format. (autopilot: recommended answer)

## Closing the issue

This spec closes #4. The implementing PR body **must** carry a `Closes #4` line so the
squash-merge closes it. When the spec is archived to `specs/done/`, verify the issue is closed
and, if the merge did not close it, close it by hand:

    gh issue close 4 --comment "Implemented by <PR or commit>; spec: <archived spec path>"
