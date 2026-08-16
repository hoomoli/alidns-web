# Contributing to Alibaba Cloud DNS Admin

Keep changes focused, reviewable, and consistent with the project's zero-runtime-dependency
architecture.

## Before You Start

- Search existing issues and pull requests before proposing duplicate work.
- Open an issue before a large feature, authentication change, API change, or security-boundary
  change.
- Report security problems through [SECURITY.md](SECURITY.md), not through a public issue.

## Development Setup

Use Node.js 22 or later. The recommended major version is recorded in <code>.nvmrc</code>. No
<code>npm install</code> step is required because the project has no third-party npm dependencies.

Enable the repository hooks after cloning:

~~~bash
git config core.hooksPath .githooks
~~~

Never commit environment files, credentials, private domains or DNS data, generated output,
editor state, screenshots, or local maintenance notes.

## Making a Change

- Add or update tests when behavior changes.
- Keep public governance documentation, configuration, scripts, source comments, and commit
  messages in English.
- Keep <code>README.md</code> and the explicitly supported Chinese
  <code>README.zh-CN.md</code> synchronized.
- Chinese user-facing product copy is allowed in source files; comments must still explain
  non-obvious constraints in English.
- Update relevant documentation when commands, configuration, API behavior, or security
  boundaries change.
- Do not add compatibility paths, dependencies, or abstractions without a current use case.

## Verification

Run the checks relevant to the change. The complete baseline is:

~~~bash
npm run check
npm test
npm run policy:test
npm run policy
npm run secrets:staged
npm run policy:history
npm run secrets:history
git diff --check
~~~

Docker is required for the pinned Gitleaks scans. Pull requests must list the commands and manual
checks that were actually run and must keep unrelated cleanup separate.
