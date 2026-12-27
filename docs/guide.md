# Reuse this template for another PHP project

This repository is both a live Adminer demo and a starting point for publishing
a small PHP + SQLite app as a static GitHub Pages site. The same architecture
works for any PHP entry point that can run with the bundled WebAssembly
extensions and stores its data in SQLite (or files under `/persist`).

Read [limitations.md](limitations.md) before choosing this approach.

## 1. Create the repository

1. Copy or fork this repository and keep the `main` branch as the source.
2. Edit `site.config.json` with your project title, tagline, repository URL,
   and repository label.
3. Replace `assets/logo.svg` with your logo. The build injects it both inline
   on the loading pages and as the favicon.
4. Adjust the colors/layout in `runtime/loader/loader.css` if desired.

Keep the loading pages' element IDs (`status`, `detail`, `progress`,
`progress-bar`, `progress-label`, `asset-list`) so the shared loader script
continues to work.

## 2. Put your PHP application in `demo/`

The example application is the official Adminer release:

- `scripts/fetch-adminer.mjs` downloads the latest official Adminer release
  from GitHub, verifies the release asset's SHA-256 digest, and writes
  `demo/adminer.php`. That file is ignored by git; CI downloads it again.
- `demo/static/files/index.php` is the PHP wrapper. It pins the SQLite
  database and credentials and loads `adminer.php`.
- `demo/static/files/demo-shim.js` handles browser-only concerns such as POST
  form submissions.
- `demo/schema.sql` and `demo/static/schema.sqlite.sql` build the seed SQLite
  database.

For another app, replace those pieces:

1. **Fetch or vendor the app.** Prefer an upstream release with a checksum
   check where one exists. Never edit third-party code if a wrapper can inject
   behavior instead.
2. **Write a wrapper entry point** at `demo/static/files/index.php` (or change
   the preload name in `runtime/sw.mjs`). Useful patterns from the demo wrapper:
   - no-auth SQLite session setup;
   - disable an upstream `serviceWorker()` hook so it cannot replace this
     demo's worker;
   - disable upstream version/network checks (`verifyVersion()`);
   - inject your browser shim with `\Adminer\script_src()` equivalent or your
     framework's nonce-safe script helper;
   - keep all URLs relative so the app works under any GitHub Pages project
     base path.
3. **Update `demo/static/files/demo-shim.js`** if your app relies on top-level
   POST form navigations. The bundled shim fetches POST forms, caches HTML
   results under `/app/result-*`, and reloads same-origin URLs. Adjust the
   intercepted form/method rules for your app; keep the `resultPattern` route
   in `runtime/sw.mjs` in sync.
4. **Prepare persisted state.** The demo copies a seed SQLite database from
   `/preload/seed/demo.sqlite` to `/persist/demo.sqlite` and checks a hash in
   `/config/demo-seed-version`. Replace the table definitions in
   `demo/static/schema.sqlite.sql` and the `INSERT` statements in
   `demo/schema.sql`; the build creates `static/files/demo.sqlite` with
   Python's `sqlite3`.

## 3. Update the Service Worker configuration

Open `runtime/sw.mjs` and update the pieces that are app-specific:

- `files`: preloaded files and where they live inside the virtual filesystem.
- `_waitForPreloads()`: the exact paths required before the first request.
- `sharedLibs`: add other php-wasm extension packages if needed, then include
  their `.so` files in `scripts/build-static-demo.mjs` and the manifest.
- `appAssetRoutes`: direct static files under `/app/` that can bypass PHP
  (the Adminer demo maps `demo-shim.js`).
- `serveAdminerStaticFile`: caches `index.php?file=...` responses. Keep it if
  your app generates static CSS/JS assets from PHP with stable versioned URLs;
  remove or adapt it for other frameworks.
- `resultPattern`: keep the `/app/result-*` cache route if you use `demo-shim.js`.
- `seedVersion` and `_beforeRequest`/`_afterRequest`: keep the SQLite seed
  persistence if your app uses SQLite; read-only GET/HEAD requests skip the
  IndexedDB sync for speed, while mutations are flushed immediately.

## 4. Update the build manifest

In `scripts/build-static-demo.mjs`:

- Update the source files copied into `dist-static-demo/` and their labels.
- Update `manifestAssets` and `assetLabels` to match every file the loader
  should download and every preloaded file the Service Worker uses.
- Keep content hashes and `?h=<hash>` URLs — this is what makes updates
  incremental and enables checksum verification.
- If you use a different PHP/WASM builder, update the vendor copy section in
  the same script.

The loader uses `static/manifest.json` and always runs assets in parallel
(max 5), verifies each downloaded file with SHA-256, shows per-file progress,
and marks cached entries as `Cached`. No loader changes are needed when files
change; only rebuild the manifest.

## 5. Build and test locally

```sh
node scripts/fetch-adminer.mjs demo/adminer.php
npm install --no-save --no-package-lock --ignore-scripts \
  php-cgi-wasm@latest php-wasm-sqlite@latest php-wasm-zlib@latest
node scripts/build-static-demo.mjs
PORT=8080 node scripts/serve-demo.mjs
```

Open `http://127.0.0.1:8080/`. The loading page shows each asset with download
and checksum-verification states, then opens `/app/index.php`.

Useful checks:

```sh
node scripts/validate.mjs          # manifest hashes, inline loader, SW syntax
node scripts/build-static-demo.mjs # rebuild after any source change
PORT=8080 BASE_PATH=/my-project/ node scripts/serve-demo.mjs
```

Test deep links, normal reloads, offline reloads, language switching, and a
mutation that should persist across a full browser restart. Remember that
`Ctrl+Shift+R` deliberately bypasses the Service Worker for the document
request; one document request to the host is expected.

## 6. Publish with GitHub Actions and Pages

1. Commit the source on `main`. Do **not** commit `demo/adminer.php` or
   `node_modules/`.
2. In **Settings → Actions → General → Workflow permissions**, allow
   **Read and write permissions** so the workflow can push the `gh-pages`
   branch.
3. Push to `main` (or run the **ci** workflow manually). It:
   - downloads the latest official Adminer release and verifies its SHA-256;
   - installs the latest `php-cgi-wasm`, `php-wasm-sqlite`, and
     `php-wasm-zlib` packages;
   - builds `dist-static-demo/`;
   - validates every manifest hash and the Service Worker;
   - publishes the result to `gh-pages` with
     `scripts/publish-demo-branch.sh`, preserving branch history and only
     adding changed files.
4. In **Settings → Pages**, choose **Deploy from a branch**, branch `gh-pages`,
   folder `/`. The site URL for a project page is
   `https://<owner>.github.io/<repo>/`.
5. Open the live URL, then test a deep link in a fresh browser profile. The
   first request to an unknown path hits `404.html`, which installs the Service
   Worker and replays the URL locally.

The `site.config.json` repository link in the loader can point at your fork;
update it before publishing so the loading page links to the right source.

## 7. Updating the app later

- Committed source changes go through the same CI workflow. Content-addressed
  file URLs mean unchanged PHP-WASM/SQLite dependencies stay cached in visitors'
  browsers; only changed files are downloaded.
- The `demo.sqlite` seed URL is itself content-addressed. If the seed changes,
  the seed marker resets `/persist/demo.sqlite` on the next load. If it does
  not change, user edits survive theme/app updates.
- To test a manual publish locally:

```sh
bash scripts/publish-demo-branch.sh dist-static-demo gh-pages "Update browser demo"
```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Blank page or loader never completes | Browser console; Service Worker scope must be the repo base path, and `.wasm`, `.mjs`, `.so` must have correct MIME types |
| Deep link 404s in a fresh browser | `404.html` must be in the deployed root; it must derive the base path from `/app/` |
| `ErrnoError` / missing preload | Every file added to `files` in `runtime/sw.mjs` must exist in the built manifest/static folder and match a manifest asset |
| `Checksum mismatch` on one asset | A CDN/browser served stale content for a new hash URL; reload once or confirm Pages finished deploying |
| Language/state resets too often | `_afterRequest` skips sync for GET/HEAD only; mutations must use POST/PUT/PATCH/DELETE so they are persisted |
| Old version keeps loading | Service Worker `update()` runs in the background; reload after a deployment and check `sw.mjs` is not cached by a middlebox |
| Data disappeared | Browser storage was cleared or origin/port changed; both Cache Storage and IndexedDB are per origin |

## Credits and licenses

- [Adminer](https://www.adminer.org/) is downloaded unmodified from its
  official GitHub releases. Adminer is licensed under Apache-2.0 or GPL-2.0;
  keep its notice when redistributing.
- [php-cgi-wasm / php-wasm](https://github.com/seanmorris/php-wasm) and its
  runtime packages retain their own licenses; the build copies their LICENSE
  and NOTICE files into the deployed vendor directories.
- The template, loader, documentation, and build scripts in this repository are
  MIT licensed.
