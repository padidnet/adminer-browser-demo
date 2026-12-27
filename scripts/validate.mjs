import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { Script } from "node:vm";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, "dist-static-demo");
const HASH_LENGTH = 16;
const fail = (message) => {
  console.error(`static demo validation failed: ${message}`);
  process.exit(1);
};

const requiredFiles = [
  "index.html",
  "404.html",
  "sw.mjs",
  "static/manifest.json",
  "static/files/index.php.txt",
  "static/files/adminer.php.txt",
  "static/files/demo-shim.js",
  "static/files/demo.sqlite",
];
for (const file of requiredFiles) {
  if (!existsSync(join(outDir, file))) fail(`missing dist file ${file}`);
}

const manifestPath = join(outDir, "static", "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const files = Array.isArray(manifest.files) ? manifest.files : [];
const expectedKeys = [
  "static/files/demo.sqlite",
  "static/files/index.php.txt",
  "static/files/adminer.php.txt",
  "static/files/demo-shim.js",
  "index.html",
  "404.html",
];
for (const key of expectedKeys) {
  if (!files.some((file) => new URL(`http://x/${file.url}`).pathname === `/${key}`)) {
    fail(`manifest missing ${key}`);
  }
}
for (const file of files) {
  if (!file.url || !file.hash || !file.label || !Number.isFinite(file.bytes)) {
    fail(`manifest entry is incomplete: ${JSON.stringify(file)}`);
  }
  if (file.hash.length !== HASH_LENGTH) fail(`bad hash length for ${file.url}`);
  if (!file.url.endsWith(`?h=${file.hash}`)) fail(`url/hash mismatch for ${file.url}`);
  const rel = file.url.split("?")[0];
  const full = join(outDir, rel);
  if (!existsSync(full)) fail(`manifest references missing file ${rel}`);
  const bytes = readFileSync(full);
  if (bytes.length !== file.bytes) fail(`size mismatch for ${rel}`);
  const actual = createHash("sha256").update(bytes).digest("hex").slice(0, HASH_LENGTH);
  if (actual !== file.hash) fail(`hash mismatch for ${rel}`);
}
const manifestHash = createHash("sha256")
  .update(readFileSync(manifestPath))
  .digest("hex")
  .slice(0, HASH_LENGTH);
const sw = readFileSync(join(outDir, "sw.mjs"), "utf8");
if (sw.includes("__ASSET_HASHES__")) fail("sw.mjs still contains __ASSET_HASHES__");
if (!sw.includes(`"static/manifest.json": "${manifestHash}"`)) {
  fail("sw.mjs manifest hash does not match built manifest");
}
for (const marker of [
  "php-wasm-demo-assets",
  "php-wasm-demo-static",
  "demo-shim.js",
  "php8.4-sqlite.so",
  "libsqlite3.so",
  "php8.4-zlib.so",
  "libz.so",
]) {
  if (!sw.includes(marker)) fail(`sw.mjs missing marker ${marker}`);
}
execFileSync(process.execPath, ["--check", join(outDir, "sw.mjs")], { stdio: "inherit" });

const config = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
for (const page of ["index.html", "404.html"]) {
  const html = readFileSync(join(outDir, page), "utf8");
  if (/__(?:LOADER_CSS|LOGO_SVG|LOGO_FAVICON|SITE_TITLE|SITE_TAGLINE|REPO_URL|REPO_LABEL)__/.test(html)) {
    fail(`${page} has unresolved markers`);
  }
  if (!html.includes(`href="${config.repoUrl.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`)) {
    fail(`${page} is missing repository link`);
  }
  if (
    !html.includes("<svg") ||
    !html.includes("asset-list") ||
    !html.includes("startStaticDemo") ||
    !html.includes("--track: #22303d")
  ) {
    fail(`${page} is missing loader markup, styles, or script`);
  }
  const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!scripts.length) fail(`${page} has no module script`);
  for (const source of scripts) {
    try {
      new Script(source);
    } catch (error) {
      fail(`${page} script syntax error: ${error.message}`);
    }
  }
}
const css = readFileSync(join(root, "runtime", "loader", "loader.css"), "utf8");
if (/url\(\s*["']?https?:/i.test(css) || css.includes("@import")) {
  fail("loader.css must not load remote assets");
}
console.log(
  `Adminer browser demo valid: ${files.length} manifest assets, manifest ${manifestHash}, sw.mjs syntax OK`,
);
