# Verifying native Rust artifacts

The workspace version in the root `Cargo.toml` is the only version source. The four supported native targets and the `@codesesh/cli-*` platform packages are defined in `crates/codesesh-cli/npm/targets.json` (packaging scripts are in `scripts/rust/`).

## Supported platforms

- Targets: `aarch64-apple-darwin`, `x86_64-apple-darwin`, `x86_64-unknown-linux-gnu`, `x86_64-pc-windows-msvc`.
- **Linux requires glibc 2.35 or later**: CI and Release build on native Ubuntu 22.04 runners and check `getconf GNU_LIBC_VERSION`. Older glibc, musl and Linux arm64 are not supported. The `libc` metadata in the npm platform package does not replace acceptance on a real runner.
- **Cross-compiling does not replace running**: all four targets must consume the same prebuilt static Web assets, and each must be built and accepted on its own platform.

## Packaging and acceptance constraints

- **No install scripts, no fallback**: the main npm package template is in `crates/codesesh-cli/npm/`, and every `optionalDependencies` entry is pinned to the exact workspace version. The launcher only locates the platform package, checks the version and forwards arguments/environment/stdio/signals/exit codes. It has no postinstall, network download, compiler dependency or fallback to an old backend.
- **Architecture and hash checks**: `scripts/rust/pack.mjs` checks the ELF/Mach-O/PE architecture before packing, then unpacks the npm and native archives and confirms the SHA-256 matches the input binary. `scripts/rust/packaging.test.mjs` covers wrong architectures and truncated files.
- **Real installation outside the repository**: `scripts/rust/smoke.mjs` (with `--contracts`) installs offline with `--ignore-scripts` in a temporary directory outside the repository whose path contains spaces and non-ASCII characters. It checks the version, help and missing-package errors of both the direct binary and the npm launcher, the backend process contract (scan/HTTP/SSE/persistence/exit) and the embedded Web assets. An install-only smoke test does not replace `--contracts`.
- **Checking the release set**: after gathering the artifacts of all four targets, run `scripts/rust/verify-set.mjs` to check that all targets are present, versions match, the four main packages are byte-identical and each platform's real `smoke-report.json` is complete. It produces `release-set.json`.
