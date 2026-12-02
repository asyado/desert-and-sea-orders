<?php if ($exceptions): ?><aside class="schedule-notice" aria-label="Изменения в работе кофейни">
<?php foreach ($exceptions as $exception): ?><div class="schedule-notice__item">
<p class="schedule-notice__dates"><?= e($exception['date_label']) ?> · <?= e($exception['schedule_label']) ?></p>
<p class="schedule-notice__message"><?= nl2br(e($exception['name'])) ?></p>
</div><?php endforeach ?></aside><?php endif ?>
