<?php
declare(strict_types=1);

function getPackageLabel(int $weight): string
{
    return $weight === 1000 ? '1 кг' : $weight . ' г';
}

function getProductPackages(array $product): array
{
    if ($product['category'] !== 'beans') return [];
    $packages = $product['packages'] ?? null;
    if (is_string($packages)) $packages = json_decode($packages, true, 512, JSON_THROW_ON_ERROR);
    if ($packages === null) return [250 => (int)$product['price']];
    $result = [];
    foreach ([250, 500, 1000] as $weight) if (isset($packages[$weight])) $result[$weight] = (int)$packages[$weight];
    return $result;
}

function getProductOffers(array $product): array
{
    if ($product['category'] !== 'beans') return [['weight' => 0, 'label' => $product['unit'], 'price' => (int)$product['price']]];
    $offers = [];
    foreach (getProductPackages($product) as $weight => $price) $offers[] = ['weight' => $weight, 'label' => getPackageLabel($weight), 'price' => $price];
    return $offers;
}

function canOrderDemoProducts(): bool
{
    return getenv('DS_ENV') === 'local';
}

function getProductVariantLabel(string $category, string $unit, string $grind): string
{
    $grinds = ['beans' => 'В зёрнах', 'espresso' => 'Для эспрессо', 'filter' => 'Для фильтра', 'moka' => 'Для гейзерной кофеварки'];
    return implode(' · ', array_filter([$unit, $category === 'beans' ? ($grinds[$grind] ?? '') : '']));
}
