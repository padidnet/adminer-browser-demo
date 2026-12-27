<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Adminer Browser Demo logo">
</p>

<h1 align="center">Adminer Browser Demo</h1>

<p align="center">
  Real PHP 8.4, SQLite, and the official unmodified Adminer release running entirely in the browser on static GitHub Pages.
</p>

<p align="center">
  <a href="https://padidnet.github.io/adminer-browser-demo/"><strong>Open the live demo →</strong></a>
</p>

<p align="center">
  <img src="assets/loading.png" alt="Loading screen showing parallel per-asset download and verification progress" width="640">
</p>

## What is this?

A zero-server way to run Adminer:

- **Official Adminer release** downloaded from upstream GitHub releases, with
  the release asset SHA-256 digest verified during every build. No Adminer
  theming or patching.
- **Real PHP 8.4 WebAssembly + SQLite** in a Service Worker through
  [`php-cgi-wasm`](https://github.com/seanmorris/php-wasm) and
  [`php-wasm-sqlite`](https://github.com/seanmorris/php-wasm) — no PHP server,
  no database server, no backend.
- **No-auth SQLite demo** with a small sample database seeded from
  `demo/schema.sql` + `demo/static/schema.sqlite.sql`. Changes persist locally
  in IndexedDB.
- **Curated loading screen** with an inline logo, repository link, parallel
  downloads (max 5), per-asset progress bars, SHA-256 verification states, and
  a visible PHP runtime startup state.
- **Incremental updates** using per-file content hashes. Theme/app updates only
  download changed files; unchanged PHP-WASM/SQLite dependencies stay cached.
- **Deep links and offline reloads** via a `404.html` Service Worker bootstrap.
- **No remote assets** in the loader; the logo and icon are inline SVG.

## Related

- The themed, r3panel-integrated showcase: [padidnet.github.io/adminer-r3panel-theme](https://padidnet.github.io/adminer-r3panel-theme/) ([source](https://github.com/padidnet/adminer-r3panel-theme)).
- This repository is the unthemed, upstream-first sibling.

## Quick start

Requirements: Node 22+, Python 3 (for the SQLite seed build), and a browser.

```sh
node scripts/fetch-adminer.mjs demo/adminer.php
npm install --no-save --no-package-lock --ignore-scripts \
  php-cgi-wasm@latest php-wasm-sqlite@latest php-wasm-zlib@latest
node scripts/build-static-demo.mjs
PORT=8080 node scripts/serve-demo.mjs
```

Open `http://127.0.0.1:8080/`.

The GitHub Actions workflow (`.github/workflows/ci.yml`) repeats the same steps
on every push to `main`, then publishes the static build to the `gh-pages`
branch with `scripts/publish-demo-branch.sh`. Enable GitHub Pages for the
`gh-pages` branch root in repository settings, and allow workflows read/write
permission so CI can publish.

## Repository layout

```text
runtime/
  loader/bootstrap.js   shared loading-page logic (parallel downloads + SHA-256)
  loader/loader.css     loading-page styles
  pages/index.html      root loader template
  pages/404.html        deep-link fallback template
  sw.mjs                PHP-WASM Service Worker template (hash map injected)
scripts/
  fetch-adminer.mjs     latest official Adminer + SHA-256 verification
  build-static-demo.mjs build dist-static-demo/ with content-addressed manifest
  serve-demo.mjs        local static server with 404 fallback and MIME types
  validate.mjs          verifies manifest hashes, loader markers, SW syntax
  publish-demo-branch.sh history-preserving gh-pages publisher
demo/
  schema.sql            sample data / INSERT statements
  static/schema.sqlite.sql  SQLite DDL
  static/files/         Adminer wrapper, form shim
assets/logo.svg         inline logo / favicon source
site.config.json        loader title, tagline, and repository link
docs/guide.md           use this repo as a template for another PHP project
docs/limitations.md     what browser PHP/SQLite can and cannot do
docs/architecture.md    request flow, caches, and update model
```

## Use it for another PHP project

Yes — this is designed as a reusable browser-PHP-on-GitHub-Pages template.
See the step-by-step guide in [docs/guide.md](docs/guide.md), including:

- replacing the PHP entry point and wrapper;
- adding preloaded files, extensions, and a SQLite seed;
- adapting the form shim and Service Worker routes;
- branding the loader via `site.config.json`, `assets/logo.svg`, and
  `runtime/loader/loader.css`;
- GitHub Actions and Pages setup;
- troubleshooting and deployment updates.

Read [docs/limitations.md](docs/limitations.md) first: this approach is for
small single-user/browser-local PHP + SQLite tools, not general PHP hosting.

## How it works

The loader downloads `static/manifest.json`, reuses cached content-addressed
files, downloads missing/changed files up to 5 at a time, verifies each with
SHA-256, and caches them. The Service Worker runs a PHP 8.4 WebAssembly CGI
runtime, serves `/app/*` requests locally through PHP + SQLite, caches
Adminer's own versioned `index.php?file=...` assets, and keeps the persisted
SQLite database in IndexedDB. See [docs/architecture.md](docs/architecture.md).

## License and credits

- Template, loader, docs, and scripts: MIT (see `LICENSE`).
- [Adminer](https://www.adminer.org/) is downloaded unmodified from official
  releases and is licensed under Apache-2.0 or GPL-2.0.
- [`php-cgi-wasm` / `php-wasm-sqlite` / `php-wasm-zlib`](https://github.com/seanmorris/php-wasm)
  retain their own licenses; their license files are copied into the deployed
  `vendor/` directories.
