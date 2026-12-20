<?php
$flashes = \App\Core\Session::pullFlash();
if ($flashes === []) {
    return;
}
?>
<div class="flash-messages">
    <?php foreach ($flashes as $flash): ?>
        <div class="alert alert-<?= e((string) ($flash['type'] ?? 'info')) ?>">
            <?= e((string) ($flash['message'] ?? '')) ?>
        </div>
    <?php endforeach; ?>
</div>
