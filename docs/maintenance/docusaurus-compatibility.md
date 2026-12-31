# Docusaurus compatibility and upgrades

This policy complements [site operations](site-operations.md) and the
[authoring/component rules](../../AGENTS.md). It describes the repository's
maintenance obligations, not a guarantee of compatibility with future releases.

## Baseline and sources of truth

At this policy's introduction, the host targets Docusaurus 3.10.2, React 19,
and Node 26. `.nvmrc` selects the Docker build stage's Node release, while
CI/Pages select major 26. Consult
[package.json](../../package.json), [package-lock.json](../../package-lock.json),
[.nvmrc](../../.nvmrc), and the workflow files for the actual current versions.

`future.v4: true` in [docusaurus.config.ts](../../docusaurus.config.ts) enables
v4 preparation behavior available in the installed v3 release. It does not
install v4, certify third-party plugins, or prove a future migration complete.
Review individual future/experimental settings when upgrading, including the
deliberately disabled VCS fallback for authored modification dates.
See the [official future configuration reference](https://docusaurus.io/docs/api/docusaurus-config#future).

## Integration boundaries

Prefer theme configuration, standard i18n files, scoped CSS, and public plugin
APIs before swizzling. If customization is necessary, wrap the smallest useful
component with `@theme-original`; preserve upstream state and interaction logic.
Do not eject the theme or copy event handlers just to add a UI library.

Wrapping is lower maintenance, not an upgrade guarantee. Check the target
version's swizzle safety classification and original component props/exports.
Unsafe components can break in minor releases, even if the site still compiles.
See [Docusaurus's swizzling guidance](https://docusaurus.io/docs/swizzling).

### Compatibility inventory

The [versioned design-system gate](design-system.md) also covers pinned
Prettier/config, template/block schemas, staged-index hook execution and public
build preflight. Upgrades must preserve MDX, Obsidian callouts/links, authored
dates, assets and canonical routes, not just produce a successful compilation.

| Surface | Review on upgrade |
| --- | --- |
| `src/theme/` wrappers | Original component names, aliases, props, metadata providers, breadcrumb structured data, dropdown/sidebar behavior, and layout hooks |
| Breadcrumb placement and scrolling (UX-001/UX-002) | `BreadcrumbFrame` + `ScrollTrail` decorate the original list, sticky Home geometry, one-row ellipsis/scroll/focus/drag, MDX placement context, BlogPostPage metadata, DocItem/Layout duplicate guard, native reading widths, Infima tokens and screenshot/coordinate/pixel/wrap regression gate. See [UX lint](ux-lint.md). |
| Content synchronization and visibility | Front matter, locale mirrors, Git-derived dates, exclusions, generated indexes, and canonical metadata without source/body leakage |
| Content templates | Remark/MDX transforms, YAML validation, localized labels, and static rendering |
| Content network, document graph, global tags, redirects, and llms-txt plugins | Public plugin lifecycle/data shape, canonical permalinks, local/global graphs, and excluded content |
| Locale/color preference plugins | HTML injection, cookie/base-path scope, query/hash preservation, and Docusaurus-owned theme state |
| `@easyops-cn/docusaurus-search-local` | Declared peer compatibility, both-locale indexing, public-content filtering, and search UI in static output |
| Selective shadcn/Tailwind integration | Public PostCSS hook, `tw:` prefix, no Preflight/global reset, Infima tokens, dark-mode inheritance, and SSR |
| Vue Labs federation | Browser-only loading, optional v1 navigation, update/unmount cleanup, locale/theme synchronization, timeout/retry, and full-width layout |
| About access boundary | Authored MDX, shared ordinary-link section navigation, safe legacy routes, no private data imports, and public-output/CI artifact checks |

Use the [UI integration guide](../../src/components/ui/README.md),
[document graph guide](../../plugins/document-graph/README.md),
[wiki maintenance guide](wiki-content.md), and
[Labs contract](../../src/components/FederatedLabs/INTEGRATION.md) for details.
Review any newly added integration against this inventory rather than assuming
it is covered by tests for an older component set.

### Explicit internal-API exception

[publication-blog-routes.mjs](../../scripts/publication-blog-routes.mjs) imports
`parseBlogFileName` from the blog plugin's `lib/blogUtils.js` to reproduce filename
slug fallback in publication verification. This is a verifier-only dependency,
not a supported public API. For every Docusaurus upgrade, inspect the target
implementation and verify filename/date/slug resolution and excluded-blog routes.
Prefer a public replacement if one becomes available. Do not silently skip these
checks if the internal export changes.

Do not add new `theme-common/internal` or direct theme `lib` imports as a shortcut.
Any unavoidable exception needs a documented reason, owner surface, removal path,
and regression test before approval.

## Dependency policy

The version-update configuration is [`.github/dependabot.yaml`](../../.github/dependabot.yaml),
not a second `.yml` file. It checks root npm dependencies, GitHub Actions and
Dockerfile base images every
Monday at 09:00 Asia/Seoul and uses `🤖 ci(deps)` / `🤖 ci(deps-dev)` bot prefixes.
Official Docusaurus packages, React and Tailwind each have a coordinated group;
other minor/patch changes are split by production/development dependency type.
Other majors remain separate PRs. Framework major groups are proposals, not
approved migrations: the same-version and full compatibility gates below still
apply. Grouping does not guarantee every unchanged official package is included.

Security updates remain separate from the weekly version-update schedule and
grouping. There are no blanket ignores, auto-merge rules, or alternate target
branches. GitHub's repository security-update setting must also be enabled;
this YAML alone does not enable it. Review the existing overrides and the local
braces guard whenever Dependabot proposes related updates. `npm run test:security`
checks the YAML naming, ecosystems, schedules, bot format and grouping policy.

- Upgrade direct official `@docusaurus/*` packages together to one target release.
  Keep core, preset, faster, redirects, types, tsconfig, and module aliases aligned,
  and verify resolved versions in the lockfile. Use exact target versions when
  making that coordinated upgrade, rather than leaving official packages free to
  drift independently. This follows the [official same-version requirement](https://docusaurus.io/docs/installation#updating-your-docusaurus-version).
- Commit manifest and lockfile together. Regenerate with the approved Node/npm
  environment, review the diff, then prove a clean `npm ci` install. Do not use
  an incidental `npm update` as a framework migration.
- Check engines and peer dependencies for Node, React/React DOM, MDX, TypeScript,
  search, and build plugins. Match the target release's requirements, not a
  guessed v4 requirement. Record the Node/npm versions used in local and CI checks.
  Node changes must reconcile `.nvmrc`, engines, CI, and Pages configurations.
- Do not use `--force`, `--legacy-peer-deps`, or a forced audit fix to hide conflicts.
  Upgrade, replace, or defer the incompatible integration with explicit review.
- Keep framework upgrades separate from feature changes and unrelated dependency
  churn. Security fixes take priority, but still require compatible installation
  and verification. Automated dependency PRs do not imply automatic merge approval.
- shadcn components are owned source: updating a package does not update their
  generated code. Review upstream changes, styles, and licenses explicitly.
  Vue Labs dependencies can evolve independently; do not share React/Vue runtimes
  merely for styling, and retain the versioned host contract.

### Security overrides

The current scoped overrides are security compatibility constraints, not permanent
version policies. Keep this inventory synchronized whenever an override changes.

| Override | Current reason and removal gate |
| --- | --- |
| `@docusaurus/core` -> `tinypool` 2.1.2 | Fix GHSA-5gmw-xhrv-c9v3 and GHSA-85c8-ppgw-ccpr. This crosses core's declared 1.x range, so the worker contract test and a real two-worker bilingual SSG build are required. Remove when aligned official Docusaurus packages resolve a patched worker pool without this override. |
| `postcss-selector-parser` -> 7.1.8 | Fix GHSA-rj75-hqrm-r3gf and GHSA-67xj-gfww-g738, including cssnano's remaining 6.x paths. Verify CSS modules, minification and static output. Remove when all upstream paths resolve patched versions. |
| `@module-federation/dts-plugin` -> `adm-zip` 0.6.1 | Existing advisory mitigation described in the Labs integration guide. Remove only when the parent resolves a patched version without the override and federation tests/builds pass. |
| `@module-federation/dts-plugin` -> `undici` 7.30.1 | Fix the 7.29.1 advisory set tracked in #66 without downgrading federation. Same-major patch, Node 26 compatible. Remove when the parent pins a patched release and clean install, federation and bilingual build checks pass without the override. |
| `copy-webpack-plugin` and `css-minimizer-webpack-plugin` -> `serialize-javascript` 7.1.3 | Fix GHSA-m5mm-p8h7-m29v. Crosses both callers' declared 6.x ranges; retain CJS/callable-function and escaping tests plus real CSS/minification and bilingual build checks. Remove when both parents resolve patched supported versions without the overrides. |
| `@docusaurus/bundler` and `html-webpack-plugin` -> local CommonJS adapter for `html-minifier` 5.7.0 | Replaces the affected `html-minifier-terser` distribution for [#129](https://github.com/jyje/profile-2/issues/129). Both build-time consumers load `minify` via CommonJS and accept its Promise. Docusaurus processes checked-in content rendered through React, while Webpack processes generated HTML templates. Static hosting serves the resulting HTML without invoking either compiler. Keep the two-consumer regression tests, bilingual browser and public output checks. Remove the adapter and overrides once both upstream consumers resolve an audited replacement. |
| `sockjs` -> `uuid` 11.1.1 | Existing transitive security pin in development transport. Confirm the advisory and API compatibility; remove only after upstream resolution and dev/HMR verification. |
| `cross-spawn` 7.1.2, `terser` 5.51.4, `http-proxy-middleware` 2.0.12 | Same-major security updates for build subprocesses, minification and development proxying. Remove the pins after all callers resolve fixed versions and their existing verification passes. |
| `semver` 6.3.2 and 7.8.6, `ws` 7.5.16 and 8.23.4 | Keep each installed major line while resolving its security advisory. Remove each pin when all callers in that major resolve a fixed release. |
| `css-what` 8.1.0 and `parse5` 8.1.1 | Security updates across declared ranges in selector consumers, SVG processing, local search indexing and HTML processing. Verify both locales, content transforms, SVGs, search results and browser captures on Node 26. Remove when the parent packages resolve fixed versions. |
| `websocket-driver` 0.8.3 | Security update across SockJS's declared 0.7 range. Verify the development WebSocket transport and HMR. Remove when the parents resolve a fixed version. |

Build-time `domutils` advisories (tracked in #114) remain un-overridden because no
patched `2.x`/`3.x` release exists and `domutils@4.1.2` removes `isTag` from the
module namespace, breaking `cheerio-select@2.1.0` and `css-select@5.2.2`. Revisit
when upstream consumers adopt `domutils >= 4.1.0` or publish backported fixes.

For an override addition or revision, record the advisory URL/ID, affected dependency
path, runtime/build-only exposure, compatibility evidence, and removal condition
in the upgrade PR. The legacy pins above do not substitute for a fresh advisory
review and are not proof that the complete dependency tree is vulnerability-free.

### Local dependency hardening

The legacy serve-handler dependency still pins minimatch 3.1.5. Its local
resource guard verifies the original source hash, retains the 3.x
API and caps patterns at 8192 characters, 128 path components and 16 globstars.
Patterns may contain at most 32 opening braces. Brace expansion requests one
result beyond the 256-result budget so overflow is rejected rather than silently
truncated, and rejects results above 65536 total characters. The upstream parser's
existing rewrite/depth and 4 MB allocation ceilings remain active. Expanded
globparts are checked before allocation against an 8192
part budget. Oversized configuration patterns throw a controlled error; ordinary
shallow serving patterns keep upstream behavior. These intentionally narrower
development/preview limits are not a proof that arbitrary user-supplied globs are
safe. GitHub narrowed GHSA-g3hv-75wg-m249 to `>=7.0.0 <11.0.1`, excluding the
installed 3.x tree. Keep the resource guard until it can be reviewed with a
maintained serving dependency and the static-serving checks pass.

Dependency entrypoints apply/check all local mitigations through
`scripts/patch-dependencies.cjs`. The deepmerge 4.3.1 guard verifies SHA-256 for
its source, CommonJS and UMD entrypoints
before replacing destination assignments with own data properties. This prevents
prototype setters from changing the returned object's prototype, while retaining
symbols, cloning, custom merge and array options. Tests cover unexpected source,
missing patch, unknown version, prototype behavior and normal SVG optimization.
GitHub withdrew GHSA-gcqx-w48m-w2h4. Keep the guard as defense in depth until
its removal is reviewed with install, security, SVG and visual verification.

GitHub withdrew GHSA-vfj7-8cjw-p6xm. The local depth guard remains in use.
`scripts/patch-braces.cjs` adds a 100-level parser stack bound and iterative AST
validation to installed braces 3.0.3. It verifies the original SHA-256 of each
modified file, checks every installed lockfile path, and rejects unknown sources
or versions rather than guessing a new patch. The `postinstall` lifecycle applies
it; build and development entrypoints refuse missing or changed patches.
Always run `npm ci` with lifecycle scripts enabled. Raw Docusaurus CLI invocation
is not a substitute for the guarded repository entrypoints.

`npm run test:security` verifies the patch, ordinary glob semantics, hostile
nesting/direct ASTs, worker compatibility, and all locked fixed-version pins.
CI and Pages both run this gate. Review the depth guard with any change to the
installed parser and verify depth bounds, file watching, content selection and
bilingual builds.
See [dependency security review](dependency-security.md) for evidence and scope.

## Upgrade workflow

| Change | Required review |
| --- | --- |
| Patch | Release notes, clean install, all automated verification gates, and core-page smoke checks |
| Minor | Patch gates plus the full compatibility inventory, original wrappers/internal exports, and the manual interaction matrix |
| Major, including v4 | Separate migration branch/PR, official migration guide, explicit third-party support, config/build/SSR/style review, and every gate before promotion |
| Canary or prerelease | Isolated evaluation branch only; no default production deployment or implied stable support |

1. Start from the current main branch in an isolated or free worktree. Record the
   starting commit, deployed baseline, current versions, and existing test failures.
2. Read official release notes and any migration guide for the exact target.
   Check each community integration's declared support and changelog. A permissive
   peer range alone is not proof of working SSR or browser behavior.
3. Update the coordinated dependencies and only necessary compatibility changes.
   Inspect lockfile resolution, peer warnings, experimental flags, and overrides.
4. Run the gates below. Report failures and untested cases; do not equate successful
   compilation with compatible navigation, search, publication, or print output.
5. Submit a focused English PR with before/after versions, risk inventory, necessary
   exceptions, command results, manual evidence, known limitations, and rollback
   baseline. Do not auto-merge. Publish only after review and authorization.

## Verification gates

Run the [site operations verification sequence](site-operations.md#verification-and-career-exports)
against a clean install and a public bilingual `/profile-2/` build. It covers
typecheck, UI/content tests, publication verification, built-site browser/PDF
checks, wiki behavior, and breadcrumbs. Also verify a root-base-path build when
changing routing/base-path handling or performing a major upgrade.

The [CI workflow](../../.github/workflows/ci.yaml) runs the static suite, but not
every manual check or the separately configured Labs fixture suite. Record these
additional results in the PR:

- Both locales at 390, 864, and 1222px in light/dark mode: navbar dropdowns,
  sidebar access, long breadcrumbs/titles, focus visibility, keyboard activation,
  touch input, and no horizontal overflow. Respect reduced-motion preferences.
- Direct entry and slash/slashless requests, old redirects, language switching
  with query/hash, cookie-free language detection, and JavaScript-free HTTP
  behavior. Test that public HTML/assets/search/graphs/tags/indexes omit development
  content, while the all-locale development view includes its warning callouts.
- Blog list/grid, actual search results, global tags and cross-links, graph
  hover/drag, and document-level graph rendering. Preserve canonical destinations.
- `npm run test:labs-breadcrumbs` against the configured development host:
  old/new v1 remotes, nested fixture navigation, translated labels, stale callbacks,
  errors/retries, and unmount cleanup. Inspect the actual Vue remote too; fixtures
  do not certify production remote deployment or API services.
- Check localized About navigation and LinkedIn access instructions. Legacy
  document routes must not render private payloads; public tags must not recreate
  CV anchors. Private PDF rendering is maintained separately and is not a public
  build or CI dependency. Preserve its existing page-quality requirements when
  changing private exports, without uploading them to public CI.

Use [Docusaurus release notes](https://github.com/facebook/docusaurus/releases)
and [official migration guidance](https://docusaurus.io/docs/migration) as upstream
references. This checklist is the repository's acceptance policy, not an upstream
promise that every extension will keep working.

## Deployment verification and rollback

After an authorized merge, follow the Pages workflow for the exact merged commit
through successful deployment. A green PR build or successful upload is not by
itself deployment evidence. Check the deployed base path in both languages,
representative wiki/blog/About pages, search, styles/assets, and Labs' expected
configured state. Confirm exclusion of development-only routes and assets.

If a regression is found, record the failing URL/behavior and deployment SHA.
Revert the focused upgrade through a reviewed PR, including its manifest,
lockfile, and necessary config/adapter changes; do not reset unrelated work or
rewrite main history. Rebuild and redeploy the last known-good dependency state
through the normal workflow, then repeat smoke checks. If a security fix is
rolled back, explicitly document the renewed exposure and mitigation rather than
silently accepting it. Keep the follow-up issue open until the regression is
resolved and verified on the deployed site.
