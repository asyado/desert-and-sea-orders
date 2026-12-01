<?php
declare(strict_types=1);
function groupOpeningHours(array $hours): array
{
    $groups = [];
    foreach ($hours as $hour) {
        $signature = $hour['closed'] ? 'closed' : $hour['opens'] . '|' . $hour['closes'];
        $last = count($groups) - 1;
        if ($last >= 0 && $groups[$last]['signature'] === $signature) {
            $groups[$last]['last'] = $hour['name'];
        } else {
            $groups[] = ['name' => $hour['name'], 'last' => $hour['name'], 'signature' => $signature,
                'closed' => $hour['closed'], 'opens' => $hour['opens'], 'closes' => $hour['closes']];
        }
    }
    foreach ($groups as &$group) if ($group['name'] !== $group['last']) $group['name'] .= '–' . $group['last'];
    return $groups;
}
