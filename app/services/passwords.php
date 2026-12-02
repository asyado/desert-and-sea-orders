<?php
declare(strict_types=1);

function hasMinimumPasswordLength(string $password): bool
{
    return preg_match_all('/./us', $password) >= 8;
}

function createPasswordHash(string $password): string
{
    return password_hash($password, PASSWORD_ARGON2ID);
}
