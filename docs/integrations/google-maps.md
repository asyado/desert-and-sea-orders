# Карта и Google Maps

28.11.2026: по запросу пользователя интерактивный iframe заменён рисованной картой-схемой в стиле предоставленных референсов.

- Изображение: assets/images/illustrated-map-v3.png, сгенерировано встроенным imagegen.
- Схема иллюстративная, не в масштабе; геометрия улиц и здания условные. Это обозначено рядом с изображением.
- Подтверждённый адрес сохраняется в HTML: Анафа, 1, центр «Мор», Эйлат; задняя парковка рядом с «Бейт Тамар».
- Точный маршрут открывается по обычной ссылке https://maps.app.goo.gl/vPWKdt5sTHWg522H9. Все три ссылки Google Maps (кнопка маршрута, рейтинг и маршрут над картой) открываются в новой вкладке с `target="_blank"` и `rel="noopener noreferrer"` по правилу пользователя от 02.12.2026.
- Координаты карточки: 29.5536556, 34.9454345.
- Нет iframe, Google API, ключей или запроса геолокации. Google Maps загружается только после перехода по ссылке.
- Изображение имеет alt, заданные пропорции, адаптивную ширину, loading="lazy"; текстовый адрес и ссылка доступны независимо от картинки.

Проверять вручную: читаемость карты на телефоне, отсутствие обрезки, открытие каждой из трёх ссылок Google Maps в новой вкладке и правильность карточки кофейни.

## Промпт иллюстрации

Встроенный imagegen; два пользовательских изображения использованы только как референсы стиля.

Use case: illustration-story. Create a charming hand-drawn location illustration for the coffee shop DESERT & SEA in Eilat, Israel. References are STYLE ONLY: loose ink lines, irregular paper-cut shapes, handwritten lettering. Do NOT copy their places or geography. Wide landscape 3:2 composition on warm cream paper (#f3ecdf), dark deep-teal ink (#183537), pale turquoise (#c3dfd8), medium turquoise (#2b8c8a), tiny sand accents. Lots of breathing room, artisan coffee brand illustration.
This is a schematic local orientation map, NOT a navigation map. Show one gently irregular road across the upper middle labelled in clear hand lettering "Анафа". Below the road at center: a small illustrated coffee shop with turquoise tiled frontage and striped awning, with a coffee cup sign, a modest parking area nearby. A turquoise location pin indicates this café. Large clear label near café exactly "DESERT & SEA", smaller exactly "Анафа, 1", and nearby exactly "Центр Мор". A dotted short path from the road leads to the café. Sparse abstract surrounding pale turquoise building blocks and 3 palms, desert sun in a corner. Small sketch of fountain toward far right and a subtle abstract building far left, unlabelled. No sea coastline, no invented street names, no distance scale, no compass, no Google branding, no screenshots, no interface controls. Keep all labels bold enough to read. Decorative imperfect pen strokes and very subtle grain. Not photoreal, not slick vector. Exact title at top left: "Заходите на кофе". Main café should be memorable and easy to spot.

28.11.2026: подключена версия v3 по реальной геометрии улиц с пользовательского снимка. Удалены надпись Pizza Del Piero и значок пиццы; бирюзовая палитра сохранена. Размер изображения 1448 × 1086. Предыдущий промпт выше относится к первоначальной версии.

28.11.2026, уточнение: снято ограничение изображения 14rem по высоте. Карта занимает всю ширину своей колонки, максимум 40rem (640px), с исходными пропорциями 4:3 без кадрирования. Заголовок, адрес, часы, связь, рейтинг и маршрут собраны рядом. Компактные отступы уменьшают общую высоту секции; до 46rem сначала контакты, затем карта. Улицы на desktop читаются значительно крупнее. На 320px схема остаётся обзорной; точный маршрут доступен отдельной ссылкой.

Уточнение композиции: информация теперь слева, карта справа. DOM также следует порядку «контакты → карта», поэтому на телефоне текст остаётся первым. Отдельная ссылка «Расписание в Google Maps» удалена; сами часы и ссылки точного маршрута сохранены.
