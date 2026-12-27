<?php
// Stateless SQLite wrapper around the unmodified official Adminer release.

if (!isset($_GET['sqlite'])) {
    $_GET['sqlite'] = '';
}
$_GET['username'] = 'demo';
$_GET['db'] = 'demo.sqlite';

function adminer_object()
{
    return new class extends \Adminer\Adminer {
        public function __construct()
        {
            if (!isset($_SESSION['token']) || !is_string($_SESSION['token'])) {
                $_SESSION['token'] = bin2hex(random_bytes(16));
            }
            if (!isset($_SESSION['pwds']['sqlite']['']['demo'])) {
                \Adminer\set_password('sqlite', '', 'demo', '');
            }
        }

        public function credentials()
        {
            return ['', 'demo', ''];
        }

        public function login($login, $password)
        {
            return true;
        }

        public function databases($flush = true)
        {
            return ['demo.sqlite'];
        }

        // The php-wasm service worker is the web server here; stop Adminer from
        // registering its own offline worker or replacing the demo worker.
        public function serviceWorker(): void
        {
        }

        public function verifyVersion(): bool
        {
            return false;
        }

        public function head($dark = null)
        {
            parent::head($dark);
            $shimVersion = crc32((string) file_get_contents(__DIR__ . '/demo-shim.js'));
            echo \Adminer\script_src('demo-shim.js?v=' . $shimVersion);
            return true;
        }
    };
}

require __DIR__ . '/adminer.php';
