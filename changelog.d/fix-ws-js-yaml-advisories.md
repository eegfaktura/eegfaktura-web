### Security
- **`ws` 8.22.0 → 8.23.4 and `js-yaml` 3.15.2 → 3.15.3, 4.3.2 → 4.3.3** through the pnpm overrides (GHSA-25qv-j4h4-x525,
  GHSA-w7p6-25gg-jppr, GHSA-2xrw-5p2q-h55j; Dependabot could not create the update itself). `ws` and `js-yaml` 4 are
  development tools only; `js-yaml` 3 comes with `xmlbuilder2` (SEPA files), which uses it only to read and write YAML.
