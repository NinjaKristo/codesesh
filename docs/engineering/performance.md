# Performance verification

Performance claims must be measured, never inferred from the language or a single file. CI has no gates for performance budgets, bundle size or growth rates. When a problem appears, measure it with the manual benchmarks before deciding whether to optimize.

## Measurement rules

- Every result must record the commit, toolchain, platform, CPU, sample size, cold or warm cache state and number of runs, and keep the raw samples. Real local history and cache copies are never committed (output goes to the untracked `artifacts/` by default).
- **Check equivalence first**: before comparing, confirm that response content, message counts, costs and incremental cursors match, so missed parsing is not mistaken for speed.
- **Do not mix metrics**: report SQLite file size, WAL and process RSS separately. Sampled peak RSS is not the OS high-water mark. Session head message counts are not the number of materialized messages. `coreReadyMs` covers only the core APIs of the home page, not React rendering or unmatched model statistics. One fixture's result does not represent the real history of every source.
- **Build requirements**: backend benchmarks must use a full Web build and a Rust release binary (a debug build with `CODESESH_SKIP_WEB_ASSETS=1` is not evidence of performance). Measure on the target platform before a release, not only after cross-compiling.

## Manual benchmarks

Each script's source is the authority on its parameters:

- **API hot spots and paired comparison**: `pnpm bench:api` (`scripts/bench/benchmark-api.mjs`). Copies `~/.codesesh/codesesh.db` read-only with the SQLite Backup API into a temporary isolated Hub process (no collection, no Worker), restarts every round and separates cold and warm aggregate cache hits. `--base=<before> --binary=<after>` alternates the order each round for a paired comparison, and any difference in business digests fails outright.
- **Native call stack sampling**: build a release binary with line symbols (`CARGO_PROFILE_RELEASE_DEBUG=line-tables-only CARGO_PROFILE_RELEASE_STRIP=false`) and sample separately from official timing. macOS native sampling counts call stacks and cannot be converted directly into function time.
- **Growth rate and browser benchmarks**: `pnpm perf:check` (`scripts/bench/perf-scale.mjs`) checks for order-of-magnitude degradation with scale; `pnpm bench:perf` (`scripts/bench/benchmark-performance.mjs`) observes first paint and detail rendering in the browser.
- **Historical baseline**: `pnpm prepare:reference` + `pnpm bench:rust` (`scripts/rust/benchmark.mjs`). The Node baseline from before the migration is in `docs/benchmarks/rust-migration-node-p0.json` (for reference only, not a capacity promise).
