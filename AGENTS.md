# AGENTS.md

Agent instructions for every coding agent. `CLAUDE.md` is a one-line `@AGENTS.md` stub: edit this file.

Official TypeScript SDK for SolidPing (`../solidping`), published to npm as `solidping`.
The design is fixed by fclairamb/solidping#1117 and by the issue of this repo that implements it:
read them before changing the public surface. `../solidping-python` went first: reuse its
generation pipeline, Makefile and CI layout where the language allows it.

## Rules

- Types and operations are generated from SolidPing's `openapi.yaml`, downloaded at the tag in
  `Makefile` (`SOLIDPING_VERSION`, bumped by Renovate). The client, resource attributes,
  pagination, retries and errors are a thin hand-written layer on top. Generated code is
  committed and never edited by hand: change the generator or its config, then regenerate.
- Node 24 minimum, also runs on Deno and Bun. Server side only (a token does not belong in a browser).
- No runtime dependency: built-in `fetch`, promises, `for await` for lists. ESM, with types.
- Tests run against a real SolidPing server in test mode (the server image of `SOLIDPING_VERSION`),
  not a mock. The README quickstart runs unchanged in CI.
- Own semver, own changelog, release-please (`release-type: node`). PR titles are conventional
  commits (the squash commit subject).
- A SolidPing bump releases the SDK only when the generated code changes: release-please ignores
  commits that touch only `Makefile` and `openapi/` (`exclude-paths`). Never put the server version
  in a generated file.
- Releases publish to npm by trusted publishing (`release-please.yml`, environment `npm`), with
  provenance: no token anywhere.

## Layout

- `src/generated/`: types (`models.ts`) and the operation table plus per-operation type aliases
  (`operations.ts`), produced by `scripts/generate.ts` from `openapi/openapi.yaml`. Never edited
  by hand. The generator makes every `uid` of a response model required, so that
  `sp.incidents.acknowledge(incident.uid)` type-checks.
- `src/client.ts`, `retry.ts`, `pagination.ts`, `errors.ts`, `version.ts`, `index.ts`: the
  hand-written client. `src/resources/`: one file per resource, calling operations by `operationId`
  (a test checks that every id exists in the table).
- `test/`: `node:test` on the sources (Node's type stripping: no enums, no parameter properties, no
  namespaces, in hand-written and generated code alike). `test/quickstart.test.ts` extracts the
  three `ts` samples of `README.md` and runs them unchanged, so a README edit that breaks them
  fails the tests. `scripts/smoke.ts` runs the first sample on Deno and Bun against `dist/`.
- `src/version.ts` is bumped by release-please (`extra-files`) and must equal `package.json`.

## Commands

- `make generate`: download the spec at `SOLIDPING_VERSION` and regenerate `src/generated/`.
- `make lint`: Biome and `tsc --noEmit`. `npm run build` builds `dist/`.
- `make test-server`: start the server image of `SOLIDPING_VERSION` in test mode on
  `localhost:4000` (`make test-server-stop` removes it).
- `make test`: run the tests against it. Without a server the tests that need one are skipped,
  unless `SOLIDPING_TEST_REQUIRED=1` (CI) makes them fail.
