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

function prepareExceptionNotices(array $exceptions): array
{
    foreach ($exceptions as &$exception) {
        $start = date('d.m.Y', strtotime($exception['date']));
        $end = date('d.m.Y', strtotime($exception['end_date'] ?: $exception['date']));
        $exception['date_label'] = $start === $end ? $start : $start . ' — ' . $end;
        $exception['schedule_label'] = $exception['closed'] ? 'Кофейня закрыта' : 'Часы работы: ' . $exception['opens'] . '–' . $exception['closes'];
    }
    unset($exception);
    return $exceptions;
}
