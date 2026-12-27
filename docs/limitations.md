# Known limitations

This project runs a real PHP 8.4 interpreter and SQLite inside the browser with
WebAssembly and a Service Worker. That is enough for a convincing Adminer demo
and for small self-contained PHP tools, but it is not a replacement for a PHP
web server. The important limits are below.

## Runtime and platform

- **Service Workers are required.** The demo needs a secure context:
  `https://` or `http://localhost`. It will not work from `file://`, and some
  private/restricted browser modes block Service Workers or Cache Storage.
- **First visit is a large download.** PHP 8.4 WebAssembly, SQLite, zlib, the
  preloaded application, and the demo database total roughly 16 MiB. Later
  visits reuse the content-addressed cache and only download changed files.
- **Cold start needs to initialize PHP-WASM.** After the browser or Service
  Worker has been stopped, the first request compiles the WebAssembly runtime
  and hydrates IndexedDB. The loading screen shows a `Starting PHP runtime…`
  state while this happens. Warm reloads are much faster.
- **Hard reloads bypass the Service Worker for the document request.** On a
  GitHub Pages project site, `Ctrl+Shift+R` on `/app/index.php?...` requests
  that URL from GitHub Pages, which returns the custom `404.html`; the 404
  page boots the Service Worker and replays the URL locally. Everything after
  that first document request is local.
- **PHP runs on the browser main-thread budget.** All requests are serialized
  through one PHP-WASM instance. CPU-heavy PHP code blocks other PHP requests
  in that browser profile. Mobile devices have tighter memory and CPU limits.
- **No native PHP extensions or external servers.** The bundled runtime has
  SQLite and zlib only. MySQL/MariaDB, PostgreSQL, cURL/network sockets, mail,
  `exec`/shell tools, image libraries, and arbitrary Composer binaries are not
  available unless you add compatible WebAssembly extensions and rebuild.
- **No outbound server-side network.** PHP code cannot open real TCP/UDP
  connections or send email. Browser `fetch()` APIs are still available to
  client-side JavaScript, subject to CORS and normal browser rules.
- **No background jobs.** There is no cron, queue worker, or process that runs
  after the page is closed. PHP only runs while a request is being handled in
  the browser.
- **Single-user, browser-local state.** SQLite/files live in IndexedDB for that
  browser profile and origin. Clearing site data, using another browser/device,
  or opening a different hostname resets the state. Multiple tabs share the
  same profile; concurrent writes are serialized per browser but are not a
  multi-user database.
- **Memory limits apply to uploads/downloads.** Large files, huge query
  results, and long-running imports can exhaust browser memory or storage
  quota. The demo database is intentionally small.
- **GitHub Pages is static hosting.** It cannot run PHP server-side, set custom
  response headers, or redirect `/app/*` to another file. The custom `404.html`
  handles deep links. GitHub Pages also applies its own cache/CDN timing after
  a deployment, so a new deployment can take a little while to appear
  everywhere.
- **No secrets.** Everything in the deployed `gh-pages` branch is public:
  JavaScript, PHP source, seed data, and WebAssembly. Authentication in this
  demo is intentionally disabled for a zero-friction local SQLite session; do
  not put private credentials or data in a static build.
- **Adminer remains stock Adminer.** This repository intentionally does not add
  a theme or hide upstream Adminer controls. Some Adminer features (creating
  databases, server administration, remote drivers) do not apply to the SQLite
  browser runtime or are disabled by the wrapper.

## When this template is a good fit

- Browser-only demos of small PHP apps and admin tools.
- Reproducible SQLite-backed playgrounds with a read-mostly or single-user
  workflow.
- Documentation and portfolio demos where zero server setup matters.

For multi-user apps, remote databases, incoming webhooks, background jobs, or
secrets, use a real PHP host instead (for example the themed Adminer demo's
[r3panel](https://github.com/padidnet/r3panel) integration).
