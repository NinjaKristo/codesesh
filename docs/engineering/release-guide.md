# Release guide

Merging code, producing candidate artifacts and publishing a release are different actions. A finished build or smoke test does not mean anything was released. `.github/workflows/release.yml` listens only for `v*` tags, and an official release needs explicit authorization. For packaging and platform boundaries, see [rust-packaging.md](./rust-packaging.md).

## Version sync and preflight

The workspace version in the root `Cargo.toml` is the only source of the version number (the CLI reads it at compile time; the source has no other constant). After changing `Cargo.toml`, run `pnpm sync:version` to sync `packages/contract/package.json`, `apps/web/package.json`, `apps/www/package.json` and `Cargo.lock`, then run `node scripts/release-preflight.mjs vX.Y.Z` to check consistency.

Version policy: `x.y.Z` is for bug fixes, small improvements and version text updates; `x.Y.0` is for new features, new Agents or clear behavior/API changes.

## Before a release

1. **Technical changelog**: update `CHANGELOG.md` (use the tag's date as `YYYY-MM-DD`).
2. **Product changelog**: add an entry for the version at the top of `apps/www/src/data/changelog.ts`, and verify that `pnpm --filter @codesesh/www build` produces the changelog page and `/sitemap.xml`:
   - Name `title` after the result users notice, not an internal module.
   - Start `summary` with the real effect on speed, reliability, security, workflow or supported scope.
   - Pick 2–4 core changes for `highlights` (include a pure refactor only when it has a noticeable result).
   - `direction` explains a long-term judgment and does not present uncommitted features as a roadmap. Do not stack keywords and do not invent numbers that cannot be proven.
3. **README and landing page (as needed)**: sync `README.md`, `crates/codesesh-cli/README.md` and `apps/www/src` only when user-visible capabilities, the Agent list or CLI behavior change.

## npm publishing and failure recovery

`scripts/rust/publish.mjs` is called only by the Release workflow. It verifies and skips versions already in the registry with matching digests, publishes missing platform packages in turn, polls every 10 seconds (platform packages share a 5-minute limit) until all metadata and tarball integrity checks pass, then publishes the main package `codesesh` (with its own 5-minute limit).

- Temporary network errors / 404 / 429 / 5xx keep polling; permission or integrity errors fail immediately.
- A timeout does not withdraw published packages. Once npm can be queried, rerun the Release workflow; it skips matching published versions, overwrites nothing and does not blindly retry a publish whose result is unclear.

## curl / Homebrew / Scoop distribution

All three channels reuse the native archives from the GitHub Release. The install script is `apps/www/public/install.sh` (curl supports macOS and Linux x64 with glibc 2.35+). Homebrew supports only macOS, and Scoop supports Windows x64.

- `scripts/rust/distribution.mjs` recalculates the SHA-256 of the four archives from `release-set.json` and generates `SHA256SUMS`, `codesesh.rb` and `codesesh.json`. Never fill in hashes by hand or replace a published binary.
- `.github/workflows/distribution.yml` syncs to `xingkaixin/homebrew-tap` and `xingkaixin/scoop-bucket` with a `DISTRIBUTION_TOKEN` that grants only Contents read/write on the target repositories. The workflow allows only the latest stable tag, so rerunning an old version cannot downgrade the channels, and it does not commit when files are unchanged.
- A failed sync does not affect the published npm package or GitHub Release. After fixing it, rerun "Sync installation channels" by hand. The script's unit tests run with `node --test scripts/rust/install.test.mjs`. Homebrew / Scoop updates still need checking on real macOS / Windows machines.
