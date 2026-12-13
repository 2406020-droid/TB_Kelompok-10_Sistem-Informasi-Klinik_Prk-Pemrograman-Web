<?php
/**
 * Validator sederhana untuk validasi input form.
 */

declare(strict_types=1);

namespace App\Core;

final class Validator
{
    /** @var array<string, string> */
    private array $errors = [];

    /** @var array<string, mixed> */
    private array $data;

    public function __construct(array $data)
    {
        $this->data = $data;
    }

    public function required(string $field, string $label): self
    {
        $value = $this->data[$field] ?? null;
        if ($value === null || (is_string($value) && trim($value) === '')) {
            $this->addError($field, "{$label} wajib diisi.");
        }
        return $this;
    }

    public function email(string $field, string $label): self
    {
        $value = (string) ($this->data[$field] ?? '');
        if ($value !== '' && ! filter_var($value, FILTER_VALIDATE_EMAIL)) {
            $this->addError($field, "Format {$label} tidak valid.");
        }
        return $this;
    }

    public function min(string $field, int $min, string $label): self
    {
        $value = (string) ($this->data[$field] ?? '');
        if ($value !== '' && mb_strlen($value) < $min) {
            $this->addError($field, "{$label} minimal {$min} karakter.");
        }
        return $this;
    }

    public function max(string $field, int $max, string $label): self
    {
        $value = (string) ($this->data[$field] ?? '');
        if (mb_strlen($value) > $max) {
            $this->addError($field, "{$label} maksimal {$max} karakter.");
        }
        return $this;
    }

    public function confirmed(string $field, string $confirmationField, string $label): self
    {
        $value = (string) ($this->data[$field] ?? '');
        $confirmation = (string) ($this->data[$confirmationField] ?? '');
        if ($value !== $confirmation) {
            $this->addError($confirmationField, "Konfirmasi {$label} tidak cocok.");
        }
        return $this;
    }

    public function date(string $field, string $label): self
    {
        $value = (string) ($this->data[$field] ?? '');
        if ($value !== '' && strtotime($value) === false) {
            $this->addError($field, "Format {$label} tidak valid.");
        }
        return $this;
    }

    private function addError(string $field, string $message): void
    {
        if (! isset($this->errors[$field])) {
            $this->errors[$field] = $message;
        }
    }

    public function passes(): bool
    {
        return $this->errors === [];
    }

    public function fails(): bool
    {
        return ! $this->passes();
    }

    /**
     * @return array<string, string>
     */
    public function errors(): array
    {
        return $this->errors;
    }

    public function firstError(): ?string
    {
        if ($this->errors === []) {
            return null;
        }
        return reset($this->errors) ?: null;
    }
}
