# CodeSesh Oxlint & anti-slop policy

Enable a rule because of the maintenance problem it prevents, not because of past violation counts. Every enabled rule is an `error`, tests included. There is no historical baseline, test directory exemption or warning period. The root `.oxlintrc.json` is the authority on which rules are enabled.

## Rules deliberately disabled, and why

### anti-slop (6)

| Rule | Why it is off |
| --- | --- |
| `no-array-filter-map` | One extra linear pass is not a maintenance defect. Forcing a merge hides intent and changes callback order and sparse array semantics; the accumulator copy rule already covers the real performance risk. |
| `no-conditional-empty-object-spread` | Conditional omission is clear in API payloads, options and JSX props. A blanket rule cannot tell intentional structure from an accidental empty spread. |
| `no-shape-in-symbol-names` | Banning words such as `Map`/`Set` does not make domain names more accurate. |
| `no-unknown-parameters` | JSON, SQLite, worker messages and error boundaries need honest `unknown` input. An AST rule cannot separate boundary input from erased internal contracts. |
| `no-unknown-returns` | Boundary readers and recursive tool payload pass-through legitimately return `unknown`; wrapping them only adds meaningless concepts. |
| `no-runtime-typeof` | Untrusted history files, network payloads and browser capabilities need runtime checks, and the rule cannot identify the validation boundary. |

### `@shadcn/lint` (4)

`apps/web/src` enables only `shadcn/no-raw-colors` and `shadcn/no-unknown-classes` (exceptions are added to `allow` by exact class name, never by wildcard). The Astro product site is out of scope. `no-restyle`, `no-arbitrary-values`, `no-inline-styles` and `require-static-classes` are **not enabled**, because charts and virtual lists need dynamic sizes.

## Exceptions and upgrades

- Write exceptions at the smallest scope: `oxlint-disable-next-line anti-slop/<rule> -- <specific reason>`. An unsafe type assertion also needs a nearby `SAFETY:` note explaining the invariant; "legacy" alone is not acceptable. `reportUnusedDisableDirectives: "error"` rejects stale exemptions automatically.
- When upgrading `@oxlint/plugins` or the vendored anti-slop, compare with the upstream revision recorded in `UPSTREAM.md`, keep the local decisions above, review each new diagnostic, and do not introduce a baseline.
