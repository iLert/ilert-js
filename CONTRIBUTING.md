# Contributing to ilert-js

Thank you for helping improve ilert-js. This guide explains how to report problems, propose changes and get a pull request merged.

Everyone taking part is expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Questions and support

For questions about your ilert account or the ilert platform, contact [ilert support](https://docs.ilert.com/knowledge-base/contact). GitHub issues are for bugs and feature requests in this repository.

## Reporting bugs and requesting features

[Open an issue](https://github.com/iLert/ilert-js/issues/new/choose) and pick the bug report or feature request template. A good bug report names the ilert-js and Node.js versions and includes a minimal code snippet and the error output, with keys removed.

Do not report security vulnerabilities in issues. Follow the [security policy](SECURITY.md) instead.

## Development

### Prerequisites

- Node.js 22, 24 or 26 (CI tests all three)

### Test

```sh
npm ci
npm test            # offline tests against a local HTTP server
npm run test:types  # type-checks index.d.ts
```

### Live tests

The live tests in `test/live.test.js` call the real ilert API and create, accept and resolve alerts, so run them against a test account only. They are skipped unless `ILERT_LIVE_TEST=1` is set:

```sh
ILERT_LIVE_TEST=1 \
ILERT_API_KEY=... \
ILERT_INTEGRATION_KEY=... \
ILERT_HEARTBEAT_KEY=... \
node --test test/live.test.js
```

- `ILERT_API_KEY`: an API key of a user in the test account.
- `ILERT_INTEGRATION_KEY`: the key of an API alert source that uses **Default grouping** (one alert per alert key); with time-based grouping the test events are merged into one alert.
- `ILERT_HEARTBEAT_KEY` (optional): the key of a legacy heartbeat alert source; its test is skipped without it.
- `ILERT_BASE_URL` (optional): another API base URL.

### Project layout

| Path | Contents |
| --- | --- |
| `lib/ILert.js` | The client: configuration and requests |
| `lib/apiHelper.js` | The values of the `Authorization` and `x-ilert-client` headers |
| `lib/*.js` | The resources: events and users, and for alerts, incidents and heartbeats a collection module and one for a single item (`*Item.js`); `Heartbeat.js` has no methods of its own |
| `index.d.ts` | TypeScript definitions |
| `test/` | Offline tests, live tests and the TypeScript usage check |

## Pull requests

1. Fork the repository and create a branch from `master`.
2. Keep each pull request to one topic. Add or update tests for behavior changes, keep `index.d.ts` in sync with the runtime, and add an entry to `CHANGELOG.md` for user-visible changes.
3. Write commit subjects in the imperative mood with a [Conventional Commits](https://www.conventionalcommits.org) type, for example `fix: reject network errors with the axios error`.
4. Make sure `npm test` and `npm run test:types` pass, then open the pull request and fill in the template.

A maintainer reviews every pull request and merges it only after CI has passed.

## Releases

Maintainers set the new version in `package.json`, add the `CHANGELOG.md` entry with the release date, merge to `master` and push the tag `v<version>`, for example `v4.0.1`, on the merged commit, one tag per push (GitHub starts no workflow for tags when more than three are pushed at once). Releases are made from `master` only, so a fix for an older version line on a branch of its own cannot be released. Of the earlier releases, only 4.0.0 has a tag, without the `v`.

The release workflow checks that the tag matches `package.json` and is on `master`, runs CI, publishes the package to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers/) (with provenance) and creates the GitHub release. A prerelease version, such as `4.1.0-rc.1`, is published under the npm dist-tag `next` and marked as a prerelease on GitHub. A release below the highest one, such as `4.0.2` after `4.1.0`, is published under the dist-tag `latest-4.0` and not marked as the latest GitHub release, so `latest` stays on the highest version.

Releases publish one at a time, and each decides on npm's `latest` and GitHub's latest release right before it publishes, from the tags that exist then. A tag counts whether or not its release succeeded: delete the tag of a release that failed and will not be retried, or lower releases after it are published under `latest-X.Y` instead of `latest`. `next` and `latest-X.Y` always move to the release being published, so publish prereleases, and releases below the highest one, in version order, each after the previous one has published; `npm dist-tag add ilert@<version> <dist-tag>` moves a dist-tag back. To stop a release, cancel its run before you delete the tag: a run whose tag was deleted still publishes.

If the package was published but creating the GitHub release failed, use **Re-run failed jobs**, which does not run the publish job again. A re-run of the publish job fails, because npm does not accept a version twice. GitHub allows re-runs for 30 days after the run; after that, create the GitHub release with `gh release create v<version> --verify-tag --generate-notes --title v<version>`, adding `--prerelease` for a prerelease and `--latest=false` for a release below the highest one.

## License

ilert-js is dual-licensed under the [MIT License](LICENSE-MIT) and the [Apache License 2.0](LICENSE-APACHE). Contributions are licensed under the same terms.
