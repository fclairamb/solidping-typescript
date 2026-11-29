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
- Releases publish to npm by trusted publishing (`release-please.yml`, environment `npm`), with
  provenance: no token anywhere.
