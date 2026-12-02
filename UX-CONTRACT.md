# Поведение админки DESERT & SEA

Русский интерфейс, одна роль администратора, без регистрации и заказов.
Визуальные токены: assets/css/base/vars.css; спокойная молочная рабочая поверхность,
бирюзовая навигация, антиква только для заголовка, системный гротеск в формах.
Лендинг сохраняет редакционный стиль; админка — компактные формы в обычном потоке документа.

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
|---|---|---|---|---|
| Select/Listbox | Нативный select | config/admin.php | Системный popup | tests/admin.browser.js |
| Date | Нативный input date | config/admin.php | Системный календарь | tests/admin.browser.js |
| Form | templates/admin/field.tpl | config/admin.php + validators | create/edit/settings | tests/admin.browser.js |
| Scrollbar | assets/css/blocks/admin.css | vars.css | Обычный document scroll | tests/admin.browser.js |
| Toast | notify.js | data-notify | Статус корзины/сохранения | tests/admin.browser.js |
| CRUD | admin-controller.php | admin-model.php | Вернуться в список после сохранения | tests/admin.browser.js |

Списки: серверная пагинация 20, страница и архив в query string. После изменения — тот же раздел;
при ошибке сохраняется ввод, поля связаны с ошибками, фокус на первой ошибке.
Сохранение с устаревшей ревизией блокируется с предложением открыть актуальную запись в новой вкладке.
Архивирование — отдельная страница подтверждения с названием; восстановление из архива.
Нативные select/date допустимы с геометрией и локалью браузера, свои popup не нужны.
Несохранённый ввод: внутри приложения dialog, при уходе со страницы beforeunload.
Ожидание отправки: aria-busy и блокировка повтора; обычная серверная навигация.
Ошибки сервера показаны без внутренних деталей. Отсутствие JS не блокирует работу админки.
Корзина — нативный dialog, Escape, возврат фокуса; не содержит оформление заказа.


Каталог 30.11.2026: bean_products/homeware_products — фильтрованные представления products,
с теми же созданием, ошибками, архивом и сохранением. Сервер проверяет принадлежность записи разделу.
Фасовки — shared field packages в templates/admin/packages.tpl: checkbox и цена с label,
общая ошибка группы; неактивная цена disabled. Без JS все поля видимы, сервер валидирует раздел.
JS переключает поля по выбранному разделу атрибутом hidden.
В корзине ключ записи — id + вес + помол. После отключения фасовки строка исключается с сообщением.

Фото товаров: templates/components/product-gallery.tpl + product-gallery.js — единый native dialog, Escape, focus return, миниатюры, кнопки/клавиши и свайп. Клик открывает, drag карусели подавляет клик. Дополнительные фото в общей image-форме админки, максимум два, серверная проверка; пустое поле сохраняет ракурсы.

## Date ranges and reorder

Date remains platform-owned input[type=date] in the shared field adapter. hour_exceptions.date/end_date
are date-only in Asia/Jerusalem; both ends inclusive. Blank end means the start day. Upcoming and ongoing
periods appear before hero heading; expired/archived periods do not. Weekly hours remain in contacts.

Direct manipulation canonical owner: assets/js/modules/admin-order.js + templates/admin/list.tpl,
admin-order.css and admin-order-model.php, shared by menu/bean_products/homeware_products.
Scope: current 20-row page, within category. Handle only captures pointer; other row areas scroll normally.
ArrowUp/ArrowDown on the focused handle provides a non-drag alternative; no visible arrow buttons. Escape/pointercancel/blur cancel; status announces position.
Drop commits immediately; controls disabled while pending; success only on server confirmation.
Undo is an inverse save guarded by the current snapshot. Network/timeout/session/CSRF/conflict failure
rolls back local ordering, displays inline status and an explicit reload link, and blocks stale writes.
Server validates exact page membership and category boundaries in a transaction with a whole-list snapshot.
Other-page rows remain present. Changed positions increment record revisions to protect open edit forms.
Dynamic geometry is a technical Web Animations effect, never inline style attributes or inline script.

На узком экране таблица сортировки сохраняет читаемую минимальную ширину; горизонтальная прокрутка принадлежит только admin__table-wrap, документ не расширяется. Ручка и кнопки доступны без изменения формы страницы.

Visual editor: shared admin authentication/CSRF, explicit changed-field save with revisions; native dialog for discard, beforeunload for actual exit. Plain-text contenteditable regions are whitelisted server-side. Preview disables input, errors preserve drafts. No product/contact editing. See docs/modules/visual-editor.md.
