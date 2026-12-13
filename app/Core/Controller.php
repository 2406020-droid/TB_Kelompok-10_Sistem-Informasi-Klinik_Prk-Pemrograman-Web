<?php
/**
 * Controller class - kelas dasar untuk semua controller.
 * Memberikan metode helper view(), redirect(), json(), dll.
 */

declare(strict_types=1);

namespace App\Core;

abstract class Controller
{
    /**
     * Render view dengan layout.
     *
     * @param string $view   Path view relatif ke views/
     * @param array  $data   Data untuk view
     * @param string $layout Nama layout (default: 'app')
     */
    protected function view(string $view, array $data = [], string $layout = 'app'): void
    {
        \App\Core\View::render($view, $data, $layout);
    }

    /**
     * Redirect ke URL lain.
     *
     * @param string $path Path relatif (dihandle oleh helper url)
     */
    protected function redirect(string $path): never
    {
        $target = preg_match('#^https?://#i', $path) ? $path : url($path);
        header('Location: ' . $target, true, 302);
        exit;
    }

    /**
     * Redirect ke URL absolut berdasarkan referer.
     */
    protected function back(): never
    {
        $ref = $_SERVER['HTTP_REFERER'] ?? '/';
        $this->redirect($ref);
    }

    /**
     * Menampilkan pesan error HTTP.
     *
     * @param int $code Kode HTTP (403, 404, dll)
     * @param string $message Pesan deskriptif
     */
    protected function abort(int $code, string $message = ''): never
    {
        abort($code, $message);
    }
}
