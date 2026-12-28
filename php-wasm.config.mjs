export default {
  dependencies: [
    "php-cgi-wasm@latest",
    "php-wasm-sqlite@latest",
    "php-wasm-zlib@latest",
  ],
  phpVersion: "8.4",
  entrypoint: "index.php",
  extensions: [
    {
      package: "php-wasm-sqlite",
      files: [
        {
          file: "php8.4-sqlite.so",
          output: "vendor/php-wasm-sqlite/php8.4-sqlite.so",
          label: "PHP SQLite extension",
          lib: { name: "php8.4-sqlite.so", ini: true },
        },
        {
          file: "libsqlite3.so",
          output: "vendor/php-wasm-sqlite/libsqlite3.so",
          label: "SQLite library",
          lib: { name: "libsqlite3.so", ini: false },
        },
      ],
    },
    {
      package: "php-wasm-zlib",
      files: [
        {
          file: "php8.4-zlib.so",
          output: "vendor/php-wasm-zlib/php8.4-zlib.so",
          label: "PHP zlib extension",
          lib: { name: "php8.4-zlib.so", ini: true },
        },
        {
          file: "libz.so",
          output: "vendor/php-wasm-zlib/libz.so",
          label: "zlib library",
          lib: { name: "libz.so", ini: false },
        },
      ],
    },
  ],
  preload: [
    {
      source: "demo/static/files/index.php",
      output: "static/files/index.php.txt",
      label: "Adminer wrapper",
      parent: "/preload/www/",
      name: "index.php",
    },
    {
      source: "demo/adminer.php",
      output: "static/files/adminer.php.txt",
      label: "Adminer",
      parent: "/preload/www/",
      name: "adminer.php",
    },
  ],
  formShim: {
    asset: "static/files/demo-shim.js",
    label: "Browser form shim",
    preload: { parent: "/preload/www/", name: "demo-shim.js" },
    route: { path: "demo-shim.js", type: "text/javascript; charset=utf-8" },
  },
  seed: {
    ddl: "demo/static/schema.sqlite.sql",
    insertsFrom: "demo/schema.sql",
    output: "static/files/demo.sqlite",
    label: "Demo SQLite database",
    parent: "/preload/seed/",
    name: "demo.sqlite",
    persist: "/persist/demo.sqlite",
    live: "/preload/www/demo.sqlite",
    marker: "/config/demo-seed-version",
  },
  staticFileRequest: { entrypoint: "index.php", param: "file" },
  sharedRuntime: {
    manifestUrl: "https://padidnet.github.io/php-wasm-static-template/runtime-manifest.json",
  },
  siteConfig: "site.config.json",
  logo: "assets/logo.svg",
  labels: { index: "Loading page", fallback: "Deep-link fallback" },
  demoBanner: {
    title: "Adminer browser demo",
    repoUrl: "https://github.com/padidnet/adminer-browser-demo",
  },
  publisher: {
    name: "padidadmin",
    email: "362358943+padidadmin@users.noreply.github.com",
  },
  publishMessage: "Update Adminer browser demo",
};
