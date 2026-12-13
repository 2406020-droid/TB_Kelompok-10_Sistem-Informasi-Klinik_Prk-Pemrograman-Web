<?php
/**
 * View class - render view PHP dengan layout dan escape helper.
 */

declare(strict_types=1);

namespace App\Core;

final class View
{
    /**
     * Render view file dengan data dan layout.
     *
     * @param string $view    Path view relatif ke views/ (contoh: 'auth/login')
     * @param array  $data    Data untuk view
     * @param string $layout  Nama layout (default: 'app')
     */
    public static function render(string $view, array $data = [], string $layout = 'app'): void
    {
        // Ubah notasi titik ke path directory: 'patient.home' -> 'patient/home'
        $viewPath = str_replace('.', '/', $view);
        $viewFile = BASE_PATH . '/views/' . $viewPath . '.php';
        if (! is_file($viewFile)) {
            throw new \RuntimeException("View tidak ditemukan: {$viewFile}");
        }

        $layoutFile = BASE_PATH . '/views/layouts/' . $layout . '.php';
        if (! is_file($layoutFile)) {
            throw new \RuntimeException("Layout tidak ditemukan: {$layoutFile}");
        }

        // Extract data ke variable scope
        extract($data, EXTR_SKIP);

        // Render view content
        ob_start();
        require $viewFile;
        $content = ob_get_clean();

        // Render layout dengan content
        require $layoutFile;
    }

    /**
     * Render view tanpa layout (untuk partial, JSON, atau error page).
     *
     * @param string $view Path view relatif ke views/
     * @param array  $data Data untuk view
     */
    public static function renderPartial(string $view, array $data = []): void
    {
        $viewPath = str_replace('.', '/', $view);
        $viewFile = BASE_PATH . '/views/' . $viewPath . '.php';
        if (! is_file($viewFile)) {
            throw new \RuntimeException("View tidak ditemukan: {$viewFile}");
        }

        extract($data, EXTR_SKIP);
        require $viewFile;
    }
}
