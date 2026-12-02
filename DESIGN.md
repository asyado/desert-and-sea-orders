---
version: alpha
colors:
  primary: "#155d62"
  paper: "#f3ecdf"
  ink: "#183537"
  muted: "#4b6261"
  aqua: "#2b8c8a"
  aquaPale: "#c3dfd8"
  aquaDark: "#123f45"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
  body:
    fontFamily: "Manrope, Arial, sans-serif"
rounded:
  panel: "1rem"
  pill: "99rem"
omitted:
  - section: spacing
    reason: "Responsive spacing uses canonical vars.css tokens consumed by styles.css."
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
---

## Overview

DESERT & SEA is a Russian-language coffee-shop landing page in Eilat. Its job is to separate a café visit from choosing beans, homeware, or a machine. Warm paper and turquoise echo the light, tile and timber in the interior references.

User decision, 28.11.2026: fewer sections, turquoise instead of olive. Preserve the hero's turquoise tile grid and angled caption. The caption remains in normal flow above the photo, with enough space for its rotated bounding box. Desktop tile extends to the right edge of the hero; on mobile it stays within the photo area.

## Colors

Runtime token ownership: assets/css/base/vars.css :root is canonical for exact values; styles.css imports it. The colors above map to --aqua-deep, --paper, --ink, --ink-muted, --aqua, --aqua-soft and --aqua-dark respectively. No export pipeline or independent theme adapter exists.

Use pale aqua for the photograph panel and homeware; deep aqua for café menu; dark aqua for contacts. Body copy stays on paper or a sufficiently contrasting aqua surface. Olive section fills and wood-colored badges are retired.

## Typography

User-approved Customizer export, 28.11.2026: heading line-height is 0.85 (`--heading-line`); heading weight remains 500.

Cormorant Garamond gives headings their character. Manrope supports Russian body copy and navigation. Use readable line height, restrained italic emphasis, and shorter headings. The hero states the product, audience location and next actions.

## Layout

Hero, café menu, beans with barista advice, homeware, machines, contacts. Rating is compact within contacts. Do not restore separate feature, format, atmosphere or FAQ sections that repeat these messages.

Desktop hero uses two flexible columns. Caption remains in normal flow above the image at every breakpoint. Collapse to one column at 46rem. Minimum supported width is 320px.

## Elevation & Depth

Flat surfaces with restrained subject-specific ornaments: a sun above the hero photograph and waves below it. The ornaments stay within the right visual column and do not overlap the angled caption. A custom line illustration of a moka pot, French press, thermos and cup supports homeware. Photography provides depth.

## Shapes

User-approved Customizer export, 28.11.2026: bean photographs use a 1.2rem corner radius (`--image-radius`).

Pill buttons, subtly rounded panels and an architectural curved top for the hero image. Keep text outside image cropping.

## Components

Buttons have hover, pressed and visible keyboard focus. Reduced motion disables smooth scrolling and transforms. A single scrollbar baseline serves the document.

Three distinct generated still-life bean photos use consistent cream linen, turquoise ceramics and natural light; they are illustrative and disclosed. Hero uses a generated branded interior concept, with illustrative provenance documented in the project. Cups, packaging and merchandise are illustrative concepts rather than verified catalog products. Menu uses semantic definition lists with right-aligned prices, cream panels and turquoise category headings. Contacts use an illustrated map on warm paper, hand-drawn teal ink and pale turquoise shapes. It is explicitly a schematic, not to scale. Keep a direct Google Maps route link and address as real HTML text; never imply the generated geography or façade is an accurate site survey.

## Do's and Don'ts

Use turquoise tonal contrast, generous spacing and clear destinations. Keep café menu, beans, homeware and machines distinct. Avoid invented tasting notes, prices, testimonials, availability claims and unsupported urgency.

## Local Customizer

The local tool at `customizer.html` is an application surface, separate from the marketing page.
Its quiet workshop chrome uses system Arial, cool pale surfaces, compact labeled fields and
teal change markers. Native select/color popups intentionally retain platform behavior.
The site's own identity, content and hierarchy are preserved inside a real same-origin iframe.

Canonical token ownership is now `assets/css/base/vars.css`, imported by `styles.css`; the exact
existing values are preserved. Path: canonical tokens → existing styles.css consumers → landing;
registry → baseline read → validated overrides → isolated CSSOM :root in the iframe. Header/body
scales multiply responsive expressions. No independent JS baseline or design export pipeline exists.
`--tweaker-*` tokens style the parent document and are outside the preview's override registry.
See [Customizer module](docs/modules/customizer.md) for behavior, native control ownership,
export format, mapping, verification and removal. Experiments do not change the default site.

## Landing motion and decoration

User-requested polish, 28.11.2026: a dark turquoise decorative strip connects hero to menu. Only one SVG runner carrying a kraft takeaway cup travels from left to right, with a lively stride and gentle bounce. No text, repeated groups, pause control or hover stop. The entire strip is hidden from assistive technology. Offscreen/background suspension saves resources; reduced motion leaves a static centered runner. Content remains visible without JavaScript. Buttons share the same sweep, lift and arrow movement; the machine-shop CTA now uses the same primary variant as homeware.

Menu remains printed HTML, with a transparent cutout of porcelain cup and takeaway cup below the coffee menu, directly on the turquoise section background. The bean intro has a shared eyebrow above two top-aligned columns, with a faint vector bag-and-beans ornament in the background; the standalone bag photo is removed. Homeware uses a compact branded thermos, cup, T-shirt and apron photo instead of a tall list, retaining its subtle oval pattern. Homeware, machines and contacts use --section-compact-space. The generic machine SVG is smaller. Contacts place a fully uncropped map up to 40rem wide beside the heading, details and route CTA; on mobile details come first. The map retains explicit schematic disclosure and the Google Maps route link. Canonical tokens remain in vars.css; assets and their generation prompts are documented in docs/design/refs/desert-sea-assets.md.

## Official logo

The user supplied desert and sea.avif (528 × 420) as the authoritative brand artwork. The PNG reference is a browser-decoded copy, not a redesigned logo. It contains a sand dune curl over turquoise waves, with the sand uppercase heavy sans-serif DESERT & SEA wordmark below. Header and footer use this exact artwork directly on the page with its original alpha transparency, without a colored plate, padding or rounded box; favicon and Apple Touch Icon use the user-selected simplified emblem: sand curl above two turquoise waves, without the wordmark (29.11.2026). Text mentions of the business name remain ordinary text. Existing generated product images now use this emblem and wordmark instead of the former generic serif text. Hero signage has the complete emblem and wordmark. Merchandise adds a folded cream T-shirt and teal barista apron beside the thermos and cup, within the existing compact 3:2 image. Clothing is a requested design concept, not a claim of stock.

## Spacing polish

User correction: Find us remains visible in the header at every width including 320px. Menu introduction contains its eyebrow and question only, followed by a 1.5rem gap to the printed menu panels. Macchiato and double macchiato descriptions use «Стандарт / большой». General section spacing is clamp(3rem, 5vw, 5rem); hero/menu retain compact section spacing, as do homeware, machines and contacts. Buttons use 1.5rem content separation. Mobile split layouts use 1.5rem gaps, contact detail gaps are 0.5rem, footer padding is 1.5rem. The standalone coffee bag is no longer shown; the advice uses its full column.

## Compact navigation and quiet ornaments

User revision: desktop logo width is 5rem, mobile header logo 3.75rem and footer logo 3.25rem. Below 60rem the header is a tight two-row grid with 0.5rem padding and gaps; Find us remains visible. The navigation top rule and header bottom rule share the exact container edges. Footer stays in a compact three-column row on mobile. Menu descriptions use the full available row width, without the former 35ch cap. Decorative cup outlines (cafe-outline.svg) and bag/bean outlines (beans-outline.svg) use CSS masks at 7% opacity, live behind content, and cannot receive pointer events or accessibility focus. Contacts have information first in DOM and on the left, with the uncropped map on the right; mobile stacks text then map. The redundant schedule link is removed while opening hours and route links remain.

## Hero beans, machine photography and social destinations

29.11.2026: hero adds bean outlines in a dedicated band above copy, respecting the tiled photo panel. Machines present three separate product photos (De’Longhi EC9885.M, Lelit PL042TEMD and Jura ENA 8 Touch) on the page paper surface using multiply blending. The De’Longhi photo is enlarged inside its frame to emphasize the machine. The machines section has no vector background decoration. It is an example model, not a stock promise. Contacts use a left-aligned vertical stack: route button, rating and dated count, then “Мы в соцсетях” with labeled Facebook/Instagram icons. Social links come directly from the user.

All five sections after hero have one reveal wrapper each; backgrounds stay stationary. Arrival uses a short rise, subtle scale and blur-to-sharp finish, with small child delays. Sections remain visible without JavaScript, reveal only once, and respect reduced motion. Keyboard focus cancels an active arrival. No permanent hidden state or external animation library.

Machine range refinement: title and description/CTA form the upper row; three equally aligned square photo frames and short brand/model captions form the lower row. The gallery uses three product columns on desktop and two on mobile; there is no background vector in this section. The sole shop CTA points to https://www.welovecoffee.co.il/ as explicitly requested. Lelit and Jura photos come from that store’s product pages, with source URLs in docs/design/refs/delonghi-maestro.md. No prices or stock promises are added.

Latest refinement: hero bean outlines occupy a dedicated 88–128px band before the eyebrow and headline, with a 24px separation; they never sit behind mobile or desktop copy. Three machine photos are product links to We Love Coffee item IDs 8893316 (Maestro EC9885.M), 3073539 (Lelit PL042TEMD), 2895636 (Jura ENA 8 Touch). The gallery is three columns on desktop, two on mobile. Both the separate ornament cell and the background vector have been removed. Photo links have hover and keyboard focus.

## Responsive image quality

Every raster image uses width-based srcset and sizes for standard and Retina displays. Preserve the same composition and transparency across candidates; never upscale a small source to claim 2× detail. Lazy images use auto sizes with a breakpoint fallback, while the eager hero has explicit sizes. Keep sizes in sync with layout changes, including the enlarged first machine. SVG ornaments remain vectors. Raster CSS backgrounds, if introduced, require image-set. Native source limits, the variant manifest and DPR 1/2 verification are documented in docs/modules/images.md and docs/specs/html.md.

## Admin and local shopping basket

29.11.2026: PHP administration is a product surface in the same turquoise and warm paper identity.
It uses a compact side navigation, naturally scrolling forms, semantic tables with 20-row pagination,
and a restrained Georgia heading above Arial utility text. A small branded workshop, with no KPI cards.
Source of truth remains vars.css; --admin-* and --shop-* consume existing paper/ink/aqua aliases.
Button states and dark-mode values live in the same canonical file. No independent token layer exists.
The landing retains its hero, menu and machine gallery. New product cards reuse bean-card imagery
and add prices, illustrative/demo labels and functional basket controls. The header basket sits beside
Find us without hiding it on a 320px screen. Basket uses native dialog with browser focus containment.
Select and date inputs intentionally use system-owned popups. Shared form/feedback/CRUD ownership:
UX-CONTRACT.md. New prices and products were expressly authorized as illustrative examples by the user;
they are labeled rather than presented as verified stock. Cart checkout and order persistence are deferred.


## Bean package selection

30.11.2026: product cards retain the same imagery and typography. Bean cards add a native
package select before the existing grind select; each option names weight and price.
250 g, 500 g and 1 kg are independent offers in the same product, not duplicated cards.
Admin uses the shared field owner with a compact fieldset of three checkbox/price rows,
stacked on narrow screens. Native popup ownership and vars.css tokens are unchanged.
Homeware adds two clearly illustrative line drawings for moka pots and French presses;
SVGs have intrinsic dimensions and no redundant raster source sets.


## Homeware carousel

30.11.2026: homeware product cards form one native horizontal row: three visible cards on desktop,
two on tablet, and an 86% slot on mobile with a next-card peek. Existing card styling and content
are preserved. The interface relies on dragging or swiping, with keyboard navigation retained. No autoplay or
looping. Native overflow works without JS; the scrollbar is visually hidden in this carousel; mouse drag uses Pointer Events.
vars.css owns --product-carousel-*; swipe never blocks vertical page scrolling.

Уточнение 30.11.2026: по прямому запросу пользователя стрелки и видимый scrollbar карусели посуды удалены. Drag, нативный свайп и доступ с клавиатуры сохранены; исключение для scrollbar ограничено этой каруселью.


30.11.2026, compact bean cards: by explicit user request, bean cards omit the repeated standalone
price/weight and illustrative/demo captions. Weight and price remain together in each package option.
Two compact native selects share one row, with screen-reader labels, above Add to cart.
Homeware presentation, admin flags, and cart metadata remain as before.

01.12.2026: по актуальному запросу пользователя карусель посуды показывает край следующей карточки на всех ширинах и две тонкие SVG-стрелки без заливки возле заголовка. Подсказка о листании и демонстрационные подписи в карточках удалены. Изображения сохранены до следующего этапа. Скроллбар по-прежнему скрыт.

01.12.2026: предметные фотографии посуды на тёплом известняке; общий viewer с фоном paper, без декоративных теней. Главные кадры tshirt/apron; дополнительные ракурсы внутри нативного dialog. Фотографии кофеварки и френч-пресса согласованы с cup.png.

## Особые даты и управление порядком · 01.12.2026

Сообщение о временном графике — спокойная светло-бирюзовая плашка перед eyebrow и заголовком hero,
в обычном потоке и с явным диапазоном дат. Роль — предупредить гостя перед поездкой в кофейню.
Уведомление не заменяет оффер и действия. Текст сообщения вводит владелец; даты и часы выводятся фактами.
Админка сохраняет семантическую таблицу. Узкая колонка порядка содержит ручку и кнопки вверх/вниз.
Поднятая строка следует за указателем, место выделяется, соседи смещаются через Web Animations.
Тень только у перетаскиваемой копии сообщает её состояние. Reduced motion отключает сдвиги соседей
и анимацию приземления. Все цвета/отступы новых блоков читаются из канонического vars.css.

01.12.2026, упрощение по запросу пользователя: над чашкой, термосом, футболкой и фартуком выводится редактируемая короткая подпись «Мерч кофейни» существующим eyebrow. Ручное приготовление остаётся у двух кофеварок. Общий пункт «Товары» удалён из админки; у сортировки только ручка, без видимых стрелок. Клавиши вверх/вниз работают на ручке; остальная анимация сохранена.

Визуальный редактор: защищённый лендинг с компактной тёмно-бирюзовой липкой панелью, тонкими рамками текста и отдельным предпросмотром. Сохраняется дизайн лендинга; режим не попадает на публичную страницу. Токены в vars.css.
