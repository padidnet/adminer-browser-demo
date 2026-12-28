<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Adminer Browser Demo logo">
</p>

<h1 align="center">Adminer Browser Demo</h1>

<p align="center">
  Official unmodified Adminer running entirely in the browser on static GitHub Pages.
</p>

<p align="center">
  <a href="https://padidnet.github.io/adminer-browser-demo/"><strong>Open the live demo →</strong></a>
</p>

<p align="center">
  <img src="assets/loading.png" alt="Loading screen showing parallel per-asset download and verification progress" width="640">
</p>

## About this repo

This is a **lean example** built with
[`php-wasm-static-template`](https://github.com/padidnet/php-wasm-static-template).
All runtime, loader, Service Worker, build, validation, serving, publishing, and
setup documentation live in the template repository:

- **Template:** <https://github.com/padidnet/php-wasm-static-template>
- **Step-by-step guide:** [docs/guide.md](https://github.com/padidnet/php-wasm-static-template/blob/main/docs/guide.md)
- **Configuration reference:** [docs/config.md](https://github.com/padidnet/php-wasm-static-template/blob/main/docs/config.md)
- **Limitations:** [docs/limitations.md](https://github.com/padidnet/php-wasm-static-template/blob/main/docs/limitations.md)
- **Architecture:** [docs/architecture.md](https://github.com/padidnet/php-wasm-static-template/blob/main/docs/architecture.md)

This repo only contains the Adminer-specific pieces:

```text
php-wasm.config.mjs        Adminer extensions, preloads, seed, routes, publisher
site.config.json           loader title, tagline, and repository link
assets/logo.svg            inline Adminer-browser logo / favicon
assets/loading.png         README preview image
scripts/fetch-adminer.mjs  fetches latest official Adminer + verifies SHA-256
demo/schema.sql            sample rows (INSERT statements)
demo/static/schema.sqlite.sql  SQLite schema
demo/static/files/index.php    no-auth SQLite wrapper around adminer.php
.github/workflows/ci.yml   delegates build/publish to the template workflow
```

## How it runs

The template downloads the latest official Adminer release with verified
SHA-256, installs `php-cgi-wasm`, `php-wasm-sqlite`, and `php-wasm-zlib`,
builds `dist-static-demo/`, validates every content hash, and deploys stable
`v*` release tags (plus GitHub pre-releases promoted to releases, or manual
dispatch) to GitHub Pages with the Actions pages artifact workflow (no
`gh-pages` branch); `main` and pull-request runs only test:

- **Real PHP 8.4 + SQLite** in a browser Service Worker — no server, no auth,
  DB state persisted locally in IndexedDB.
- **Official Adminer release**, unmodified and unthemed.
- **Shared runtime runtime cache**: this app references the canonical runtime
  manifest published by the template repo; apps on `padidnet.github.io` share
  the verified runtime through origin-wide Cache Storage, so visiting another
  app on the same origin does not download PHP-WASM or extensions again.
- **Curated loader** with inline logo/repo link, incremental content-hash
  cache, parallel downloads (max 5), per-asset progress, SHA-256 verification,
  and runtime startup state.
- **Deep links** handled through `404.html` and the Service Worker.

## Run locally

```sh
npm install
npm run build
npm run validate
npm run serve
```

Open <http://127.0.0.1:8080/>.

## Related

- Themed r3panel showcase: <https://padidnet.github.io/adminer-r3panel-theme/> ([source](https://github.com/padidnet/adminer-r3panel-theme))
- Plain PHP + SQLite example: [`examples/sqlite`](https://github.com/padidnet/php-wasm-static-template/tree/main/examples/sqlite)

## License

Template/config scripts are MIT. Adminer is downloaded unmodified from its
official releases (Apache-2.0 or GPL-2.0). PHP-WASM and extension packages
retain their own licenses, copied into the deployed `vendor/` directories.
