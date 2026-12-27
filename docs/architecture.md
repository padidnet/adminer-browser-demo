# Architecture

This repository publishes a static GitHub Pages branch that behaves like a
tiny local web server in the browser.

## Request flow

```text
Browser
  │
  ├─ / (root navigation)
  │    └─ Service Worker serveCachedDemoFile()
  │         ├─ Cache Storage: index.html?h=<hash>
  │         └─ inline loader: asset manifest, parallel downloads, SHA-256 verify
  │              └─ navigates to /app/index.php
  │
  ├─ /app/index.php?...
  │    └─ Service Worker php.handleFetchEvent()
  │         └─ PHP 8.4 WebAssembly + SQLite runtime
  │              └─ preloaded index.php wrapper → adminer.php
  │
  ├─ /app/index.php?file=default.css&version=...
  │    └─ Cache Storage: adminer-demo static cache
  │         └─ first miss: PHP-WASM response cached with versioned URL
  │
  └─ /app/index.php?sqlite=...&select=orders  (deep link in fresh browser)
       └─ GitHub Pages 404.html → inline loader → SW register → replay URL locally
```

## Build output (`dist-static-demo/`)

| Path | Purpose |
| --- | --- |
| `index.html` | Curated loading page with inline logo, repo link, asset progress |
| `404.html` | GitHub Pages deep-link fallback with the same loader |
| `sw.mjs` | Service Worker; injected with the content-hash map |
| `static/manifest.json` | Content-addressed manifest with labels, byte sizes, hashes |
| `static/files/index.php.txt` | PHP wrapper, preloaded as `/preload/www/index.php` |
| `static/files/adminer.php.txt` | Official Adminer release, preloaded |
| `static/files/demo-shim.js` | Form POST/result snapshot shim |
| `static/files/demo.sqlite` | Seed SQLite database |
| `vendor/php-cgi-wasm/*` | PHP 8.4 WebAssembly runtime and module imports |
| `vendor/php-wasm-sqlite/*` | SQLite PHP extension and libsqlite3 |
| `vendor/php-wasm-zlib/*` | zlib extension and libz |

The build computes a SHA-256 prefix for every manifest asset, puts it in the
asset URL (`?h=<hash>`), and injects the same map into `sw.mjs`. Changing one
file changes only that file's URL and the manifest hash.

## Cache Storage namespaces

| Cache | Contents |
| --- | --- |
| `php-wasm-demo-assets` | Every manifest file keyed by content-hash URL, plus the hashed manifest |
| `php-wasm-demo-static` | Cached Adminer `index.php?file=...` static responses |
| `php-wasm-demo-results` | Cached HTML snapshots for non-POST navigation after form submissions |
| `static-v1` | Internal php-cgi-wasm cache (unused when `staticCacheTime` is 0) |

The loader always checks the current hash URLs. Cached files skip the network
and show `Cached`; missing/changed files are downloaded in parallel (max 5),
streamed to per-file progress bars, verified with Web Crypto SHA-256, and only
then written to the cache. Stale asset-cache entries are pruned after a
successful refresh.

## Persistence and seed versioning

The SQLite seed is copied to `/persist/demo.sqlite` on first run. The marker at
`/config/demo-seed-version` stores the `demo.sqlite` content hash, so changing
the seed resets persisted data, while application/theme/loader changes keep it.
Read-only GET/HEAD requests skip the IndexedDB sync for speed; mutations
(POST/PUT/PATCH/DELETE) flush `/persist` and `/config` through `syncfs(false)`.

## Adminer wrapper

`demo/static/files/index.php` is intentionally thin:

- no-auth SQLite session initialization;
- `credentials()`, `login()` and `databases()` for the demo database;
- `serviceWorker()` disabled so Adminer cannot replace the demo worker;
- `verifyVersion()` disabled to avoid external version requests;
- `head()` calls the upstream `parent::head()` (so stock Adminer CSS/JS
  behavior is preserved) and adds `demo-shim.js`.

No Adminer theme CSS or JS is loaded. Adminer's own bundled static files are
cached after their first request under their versioned URLs.

## Updating after a deployment

1. The loader revalidates `sw.mjs` in the background at most every five
   minutes; it does not block navigation.
2. A new `sw.mjs` is activated immediately (`skipWaiting` + `clients.claim`).
3. The new worker's hash map points at unchanged dependency URLs that remain
   in `php-wasm-demo-assets`, so PHP-WASM/SQLite files stay cached.
4. Changed files are fetched once and cached under new hashes; the next loader
   run prunes old entries.
