# Test trade-offs and platform boundaries

## What to keep and what not to keep

Keep only two kinds of test:
1. **Tests that prove a product or logic assumption**: rules that would distort the product or corrupt data if broken (parsing and usage from real formats, incremental refresh without loss or duplication, migrations that keep data, costs that are not counted twice).
2. **Tests that protect packaging, installation and release**: native artifact format, embedded assets, the launcher and the process lifecycle.

Do not keep tests that only verify how something is implemented: component wiring, mock call counts, render counts, copy, CSS class names, DOM structure, formatting helpers, snapshot-style characterization tests, performance budgets or self-tests of test tools. Verify each assumption once, at the layer closest to real data or user behavior. Do not add cases to raise coverage, and set no coverage threshold.

## Platform and CI boundaries

`.github/workflows/ci.yml` is the authority on the full CI matrix. These are the reasons behind the cross-platform design:

- **Skip heavy jobs for docs-only changes**: the filter is on the `changes` job instead of `paths-ignore` (a skipped workflow never reports its required checks, which would block the PR). Only the summary job `CI OK` is configured as required.
- **Native platform subset (`pnpm test:rust:platform`)**: the full Linux suite verifies pure logic. macOS arm64 and Windows x64 run only the tests affected by OS differences (file metadata, watching, permissions, locks, atomic replacement, SQLite, child processes and Hub/Worker recovery), and only when Rust or build configuration changes. The code has no CPU architecture branches, so macOS x64 does not repeat Clippy or the platform unit tests. When renaming or adding a platform-related module, update the filter in `package.json`.
- **macOS in CI and Release**: everyday CI keeps a single `macos-latest` runner for `rust-platform` to avoid queue timeouts. CI covers native packaging and Node 22 install acceptance on Linux and Windows; packaging and install acceptance for both macOS architectures and the four-target `verify-set` run in the Release workflow.
- **LTO**: CI artifacts are not released, so LTO is off for speed. The Release workflow builds thin LTO binaries and runs install and backend contract acceptance on all four targets.
