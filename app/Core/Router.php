<?php
/**
 * Router class - petakan method + URL ke controller.
 */

declare(strict_types=1);

namespace App\Core;

final class Router
{
    /** @var array<int, array{method: string, pattern: string, regex: string, handler: callable|array, middleware: array}> */
    private array $routes = [];

    /**
     * Daftarkan route GET.
     *
     * @param callable|array $handler  [ControllerClass::class, 'method'] atau closure
     * @param array          $middleware Daftar kelas middleware
     */
    public function get(string $pattern, callable|array $handler, array $middleware = []): void
    {
        $this->add('GET', $pattern, $handler, $middleware);
    }

    /**
     * Daftarkan route POST.
     *
     * @param callable|array $handler  [ControllerClass::class, 'method'] atau closure
     * @param array          $middleware Daftar kelas middleware
     */
    public function post(string $pattern, callable|array $handler, array $middleware = []): void
    {
        $this->add('POST', $pattern, $handler, $middleware);
    }

    /**
     * Tambahkan route ke daftar.
     */
    private function add(string $method, string $pattern, callable|array $handler, array $middleware): void
    {
        $regex = '#^' . preg_replace(
            '#\{([a-zA-Z_][a-zA-Z0-9_]*)\}#',
            '(?P<$1>[^/]+)',
            $pattern
        ) . '$#';

        $this->routes[] = [
            'method' => $method,
            'pattern' => $pattern,
            'regex' => $regex,
            'handler' => $handler,
            'middleware' => $middleware,
        ];
    }

    /**
     * Dispatch request ke handler yang cocok.
     */
    public function dispatch(string $method, string $path): void
    {
        $path = '/' . trim($path, '/');
        $allowedMethods = [];

        foreach ($this->routes as $route) {
            if (! preg_match($route['regex'], $path, $matches)) {
                continue;
            }

            if ($route['method'] !== strtoupper($method)) {
                $allowedMethods[] = $route['method'];
                continue;
            }

            // Jalankan middleware
            foreach ($route['middleware'] as $middlewareClass) {
                $middlewareClass::handle();
            }

            // Panggil handler dengan parameter dari URL (contoh: {id} -> id)
            $params = array_values(array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY));

            $handler = $route['handler'];
            if (is_array($handler)) {
                [$class, $action] = $handler;
                $controller = new $class();
                $controller->$action(...$params);
            } else {
                $handler(...$params);
            }
            return;
        }

        if (! empty($allowedMethods)) {
            abort(405, 'Metode HTTP tidak diizinkan.');
        }

        abort(404, 'Halaman tidak ditemukan.');
    }
}
