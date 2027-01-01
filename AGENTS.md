# Repository Agent Guide

`CLAUDE.md` is a symlink to this file.

`@jdxcode/docs-releases` is an npm package that adds a releases page to VitePress docs. It is used by [mise](https://github.com/jdx/mise) and meant for the other jdx projects.

## Layout

- `src/Releases.vue` — the page component (takes `:data`, published as source)
- `src/data.mjs` — the VitePress data loader, `defineReleasesData()`
- `src/vitepress.mjs` — the Vite plugin that writes and serves per-release notes
- `src/changelog.mjs`, `src/notes.mjs`, `src/render.mjs`, `src/issues.mjs`, `src/sync.mjs` — changelog parsing, release notes, rendering, issue counts, and the `docs-releases sync` implementation
- `bin/docs-releases.mjs` — the CLI
- `test/` — `node --test`, run with `mise run test`

Options live under `"docs-releases"` in the consuming project's `package.json` (see `src/options.mjs`). Keep anything specific to one project out of the code and in those options.

## Commits and releases (REQUIRED)

Releases are driven by commit messages. Use conventional commits: `<type>[optional scope][optional !]: <description>`, with a lowercase, imperative description.

- `feat:` — new behavior (bumps the minor version)
- `fix:` — bug fixes (bumps the patch version)
- `perf:`, `revert:`, `security:` — a patch in a release started by hand, but no scheduled release on their own
- `docs:`, `refactor:`, `test:`, `chore:`, `ci:` — no release on their own

PR titles are squash-merged into the commit message, so they follow the same format.

Never tag, publish or change the version in `package.json` by hand:

- `start-release.yml` cuts `release/<version>` from the newest commit on `main` that passed its checks, daily if a release is due (`communique.toml`) or by hand. `scripts/release-version.mjs` works out the version, because communique's own rule would make a `feat` a patch before 1.0.0.
- It starts `release.yml` on `main`. That tests exactly this commit, writes the notes, has the changes reviewed, waits for the maintainer in the environment `release`, makes the tag and the GitHub release, and merges the release back with a merge commit.
- Then it starts `publish.yml` for the new tag, which publishes to npm through trusted publishing. Keep its name: npm trusts exactly this file. If it fails, repeat the run.
- Never squash or rebase a release pull request, never force-push its branch, and never merge it by hand: the tag has to stay in `main`'s history.
- If a check of the release fails, fix it on `main` and start the release again once the checks have passed there, with `replace` if the checks of its pull request had passed. If the version changes by that, close the old release pull request first. If publishing stops halfway, repeat the failed jobs of that run.

The token that pushes the release branch and merges it back comes from [octroi](https://github.com/jdx/octroi) (`OCTROI_URL`), so that CI runs for both. Publishing uses the built-in token. The repository variables `ANTHROPIC_FEDERATION_RULE_ID` and `ANTHROPIC_ORGANIZATION_ID` sign communique in to Claude through GitHub OIDC.

## Testing

- `mise run test` — unit tests
- Changing the Vue component or the Vite plugin: pack the package (`npm pack`), unpack it into a VitePress site's `node_modules/@jdxcode/docs-releases`, and build that site. A symlink does not work, since the package resolves `vitepress` from its own location.

## Replies about fixes

When you reply to someone about a fix for a problem they reported, end the reply with this text, above any AI disclosure: "If this works for you, a 👍 is all we need. No need to write up what you tested or how the fix works. If something's still broken or you need something else, say so in the first line, and put any supporting detail in a `<details>` block." Don't list what you haven't tested unless the maintainer needs that person to check it.
