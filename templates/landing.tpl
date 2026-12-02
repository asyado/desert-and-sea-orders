<!DOCTYPE html>
<html lang="ru">
<head>
<?php if ($visualEditor): ?><base href="<?= e(siteUrl()) ?>"><?php endif ?>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<meta name="description" content="<?= e($settings['seo_description']) ?>">
	<title><?= e($settings['seo_title']) ?></title>
	<meta name="theme-color" content="#123f45">
	<meta name="apple-mobile-web-app-capable" content="yes">
	<meta name="apple-mobile-web-app-title" content="Desert &amp; Sea">
	<meta name="apple-mobile-web-app-status-bar-style" content="default">
	<link rel="manifest" href="manifest.webmanifest">
	<link rel="apple-touch-icon" sizes="180x180" href="assets/icons/apple-touch-icon.png">
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
	<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,500;1,600&amp;family=Manrope:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
	<link rel="icon" type="image/svg+xml" sizes="any" href="assets/icons/favicon.svg">
	<link rel="stylesheet" href="<?= e(asset('assets/css/main.css')) ?>">
	<script type="module" src="<?= e(asset('assets/js/main.js')) ?>"></script>
</head>
<body>
<?php if ($visualEditor) render('admin/visual-toolbar', ['state' => $visualState]); ?>
	<a class="skip-link" href="#main-content">Перейти к содержимому</a>
	<header class="site-header" id="top" data-cart-header>
		<div class="container site-header__inner">
			<a class="logo" href="#top" aria-label="DESERT &amp; SEA, на главную"><img class="logo__image" src="assets/images/responsive/desert-sea-logo-reference-80.png" srcset="assets/images/responsive/desert-sea-logo-reference-52.png 52w, assets/images/responsive/desert-sea-logo-reference-60.png 60w, assets/images/responsive/desert-sea-logo-reference-80.png 80w, assets/images/responsive/desert-sea-logo-reference-104.png 104w, assets/images/responsive/desert-sea-logo-reference-120.png 120w, assets/images/responsive/desert-sea-logo-reference-160.png 160w, assets/images/desert-sea-logo-reference.png 528w" sizes="(max-width: 60rem) 60px, 80px" alt="DESERT &amp; SEA" width="528" height="420"></a>
			<nav class="main-nav" aria-label="Основная навигация">
				<a href="#menu">Кофейня</a><a href="#home-coffee">Зёрна</a><a href="#homeware">Посуда</a><a href="#machines">Техника</a>
			</nav><span class="cart-launcher" data-cart-launcher><button class="shop-button shop-button--header" type="button" data-cart-open aria-label="Открыть корзину" title="Корзина"><svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 13h22l-3 13H8L5 13Zm5 0 4-7m8 7-4-7"/><ellipse cx="13" cy="18" rx="2.3" ry="3.2" transform="rotate(30 13 18)"/><path d="m14.5 15.4-3 5.2"/><ellipse cx="21" cy="20" rx="2.3" ry="3.2" transform="rotate(-25 21 20)"/><path d="m19.8 17.2 2.4 5.6"/></svg><span class="shop-button__count" data-cart-count aria-hidden="true">0</span></button></span>
			<a class="button button--outline" href="#contacts">Найти нас <span aria-hidden="true">↗</span></a>
		</div>
	</header>
	<main id="main-content">
		<section class="hero" aria-labelledby="hero-title">
			<div class="container hero__grid">
				<div class="hero__content">
                    <?php render('components/schedule-notice', ['exceptions' => $exceptions]); ?>
					<p class="eyebrow"><?php if ($visualEditor): ?><span data-visual-key="hero_eyebrow" tabindex="0" role="textbox" aria-label="hero_eyebrow"><?php endif ?><?= nl2br(e($settings['hero_eyebrow'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p>
					<h1 id="hero-title"><?php if ($visualEditor): ?><span data-visual-key="hero_title" tabindex="0" role="textbox" aria-label="hero_title"><?php endif ?><?= nl2br(e($settings['hero_title'])) ?><?php if ($visualEditor): ?></span><?php endif ?> <em><?php if ($visualEditor): ?><span data-visual-key="hero_emphasis" tabindex="0" role="textbox" aria-label="hero_emphasis"><?php endif ?><?= e($settings['hero_emphasis']) ?><?php if ($visualEditor): ?></span><?php endif ?></em></h1>
					<p class="lead"><?php if ($visualEditor): ?><span data-visual-key="hero_description" tabindex="0" role="textbox" aria-label="hero_description"><?php endif ?><?= nl2br(e($settings['hero_description'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p>
					<div class="hero__actions">
						<a class="button button--primary" href="#menu"><?php if ($visualEditor): ?><span data-visual-key="hero_primary" tabindex="0" role="textbox" aria-label="hero_primary"><?php endif ?><?= e($settings['hero_primary']) ?><?php if ($visualEditor): ?></span><?php endif ?> <span aria-hidden="true">↓</span></a>
						<a class="text-link" href="#home-coffee"><?php if ($visualEditor): ?><span data-visual-key="hero_secondary" tabindex="0" role="textbox" aria-label="hero_secondary"><?php endif ?><?= e($settings['hero_secondary']) ?><?php if ($visualEditor): ?></span><?php endif ?> <span aria-hidden="true">↓</span></a>
					</div>
				</div>
				<figure class="hero__visual">
					<figcaption class="hero__visual-label"><?php if ($visualEditor): ?><span data-visual-key="hero_caption" tabindex="0" role="textbox" aria-label="hero_caption"><?php endif ?><?= nl2br(e($settings['hero_caption'])) ?><?php if ($visualEditor): ?></span><?php endif ?></figcaption>
					<svg class="hero__sun" viewBox="0 0 80 80" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="12" stroke="currentColor"/><path d="M40 3v15m0 44v15M3 40h15m44 0h15M14 14l11 11m30 30 11 11M14 66l11-11m30-30 11-11" stroke="currentColor" stroke-width="2"/></svg>
					<div class="hero__frame"><?php renderImage($settings['hero_image'], 'hero__image', '(max-width: 46rem) calc(100vw - 3rem), 620px', true); ?></div>
					<div class="hero__signature"><svg class="hero__waves" viewBox="0 0 100 40" fill="none" aria-hidden="true"><path d="M2 8q12-10 24 0t24 0 24 0 24 0M2 20q12-10 24 0t24 0 24 0 24 0M2 32q12-10 24 0t24 0 24 0 24 0" stroke="currentColor" stroke-width="2"/></svg><p class="hero__caption">DESERT &amp; SEA<br>COFFEE &amp; GOODS</p></div>
				</figure>
			</div>
		</section>

		<div class="coffee-ribbon" data-coffee-ribbon aria-hidden="true"><div class="coffee-ribbon__window"><div class="coffee-ribbon__track" data-ribbon-track><svg class="coffee-ribbon__runner" viewBox="0 0 80 64" width="64" height="52" fill="none" aria-hidden="true" focusable="false">
 <g class="coffee-ribbon__runner-body" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <g class="coffee-ribbon__runner-leg coffee-ribbon__runner-leg--back"><path d="m32 36 13 9-3 12h7"/></g>
  <g class="coffee-ribbon__runner-leg coffee-ribbon__runner-leg--front"><path d="m32 36-9 10 9 10h7"/></g>
  <path class="coffee-ribbon__runner-shirt" d="m30 20-7 14 14 4 6-15-7-4z"/>
  <path class="coffee-ribbon__runner-arm" d="m29 23-13 5-5-7"/>
  <circle cx="38" cy="11" r="6"/>
  <path d="m33 6 8-2 5 6M38 25l9 7 10-7"/>
  <path class="coffee-ribbon__runner-cup" d="m56 13 3 17h11l3-17z"/>
  <path d="M54 13h21l-2-4H57z"/>
  <path d="M59 21h12"/>
 </g>
 <path d="M8 39h8M5 45h9M12 51h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
</svg></div></div></div>

		<section class="cafe" id="menu" aria-labelledby="menu-title">
			<div class="container" data-reveal>
				<div class="cafe__intro"><div><p class="eyebrow"><?php if ($visualEditor): ?><span data-visual-key="cafe_eyebrow" tabindex="0" role="textbox" aria-label="cafe_eyebrow"><?php endif ?><?= nl2br(e($settings['cafe_eyebrow'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p><h2 id="menu-title"><?php if ($visualEditor): ?><span data-visual-key="cafe_title" tabindex="0" role="textbox" aria-label="cafe_title"><?php endif ?><?= nl2br(e($settings['cafe_title'])) ?><?php if ($visualEditor): ?></span><?php endif ?> <em><?php if ($visualEditor): ?><span data-visual-key="cafe_emphasis" tabindex="0" role="textbox" aria-label="cafe_emphasis"><?php endif ?><?= e($settings['cafe_emphasis']) ?><?php if ($visualEditor): ?></span><?php endif ?></em></h2></div></div>

				<?php render('components/menu', ['categories' => $categories, 'settings' => $settings]); ?>

			</div>
		</section>

		<section class="section container beans" id="home-coffee" aria-labelledby="beans-title"><div class="beans__content" data-reveal>
			<p class="eyebrow"><?php if ($visualEditor): ?><span data-visual-key="beans_eyebrow" tabindex="0" role="textbox" aria-label="beans_eyebrow"><?php endif ?><?= nl2br(e($settings['beans_eyebrow'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p>
			<div class="section__split beans__intro">
				<div><h2 id="beans-title"><?php if ($visualEditor): ?><span data-visual-key="beans_title" tabindex="0" role="textbox" aria-label="beans_title"><?php endif ?><?= nl2br(e($settings['beans_title'])) ?><?php if ($visualEditor): ?></span><?php endif ?> <em><?php if ($visualEditor): ?><span data-visual-key="beans_emphasis" tabindex="0" role="textbox" aria-label="beans_emphasis"><?php endif ?><?= e($settings['beans_emphasis']) ?><?php if ($visualEditor): ?></span><?php endif ?></em></h2></div>
				<div class="beans__advice"><div><p class="lead"><?php if ($visualEditor): ?><span data-visual-key="beans_description" tabindex="0" role="textbox" aria-label="beans_description"><?php endif ?><?= nl2br(e($settings['beans_description'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p><a class="text-link" href="<?= e($phoneUrl) ?>"><?php if ($visualEditor): ?><span data-visual-key="beans_cta" tabindex="0" role="textbox" aria-label="beans_cta"><?php endif ?><?= e($settings['beans_cta']) ?><?php if ($visualEditor): ?></span><?php endif ?> <span aria-hidden="true">↗</span></a></div></div>
			</div>
			<div class="beans__grid"><?php foreach ($beans as $product): ?><?php render('components/product', ['product' => $product]); ?><?php endforeach ?></div>

		</div></section>

		<section class="homeware" id="homeware" aria-labelledby="homeware-title" data-product-carousel>
			<div class="container homeware__grid" data-reveal>
				<div><p class="eyebrow"><?php if ($visualEditor): ?><span data-visual-key="homeware_eyebrow" tabindex="0" role="textbox" aria-label="homeware_eyebrow"><?php endif ?><?= nl2br(e($settings['homeware_eyebrow'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p><div class="product-carousel__heading"><h2 id="homeware-title"><?php if ($visualEditor): ?><span data-visual-key="homeware_title" tabindex="0" role="textbox" aria-label="homeware_title"><?php endif ?><?= nl2br(e($settings['homeware_title'])) ?><?php if ($visualEditor): ?></span><?php endif ?> <em><?php if ($visualEditor): ?><span data-visual-key="homeware_emphasis" tabindex="0" role="textbox" aria-label="homeware_emphasis"><?php endif ?><?= e($settings['homeware_emphasis']) ?><?php if ($visualEditor): ?></span><?php endif ?></em></h2>
<div class="product-carousel__controls" data-carousel-controls hidden>
<button class="product-carousel__arrow" type="button" data-carousel-prev aria-label="Предыдущие товары" aria-controls="homeware-products"><svg viewBox="0 0 36 24" width="36" height="24" fill="none" aria-hidden="true" focusable="false"><path d="M33 12H3m8-7-8 7 8 7" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
<button class="product-carousel__arrow" type="button" data-carousel-next aria-label="Следующие товары" aria-controls="homeware-products"><svg viewBox="0 0 36 24" width="36" height="24" fill="none" aria-hidden="true" focusable="false"><path d="M3 12h30m-8-7 8 7-8 7" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
</div></div><p class="lead"><?php if ($visualEditor): ?><span data-visual-key="homeware_description" tabindex="0" role="textbox" aria-label="homeware_description"><?php endif ?><?= nl2br(e($settings['homeware_description'])) ?><?php if ($visualEditor): ?></span><?php endif ?></p><a class="button button--primary" href="<?= e($phoneUrl) ?>"><?php if ($visualEditor): ?><span data-visual-key="homeware_cta" tabindex="0" role="textbox" aria-label="homeware_cta"><?php endif ?><?= e($settings['homeware_cta']) ?><?php if ($visualEditor): ?></span><?php endif ?> <span aria-hidden="true">↗</span></a></div>
				<figure class="homeware__collection"><?php renderImage($settings['homeware_image'], 'homeware__illustration', '(max-width: 46rem) calc(100vw - 2rem), 576px', false); ?><figcaption class="homeware__caption"><?= e($settings['homeware_caption']) ?></figcaption></figure>
			</div><div class="container product-carousel">
<div class="product-carousel__track" id="homeware-products" data-carousel-track role="group" aria-label="Товары посуды и одежды" tabindex="0">
<?php foreach ($homeware as $product): ?><?php render('components/product', ['product' => $product, 'imageSizes' => '(max-width: 46rem) calc((100vw - clamp(2rem, 6vw, 6rem)) * 0.86), (max-width: 60rem) calc((100vw - clamp(2rem, 6vw, 6rem) - 3rem) / 2.18), min(calc((100vw - clamp(2rem, 6vw, 6rem) - 4.5rem) / 3.22), 386px)']); ?><?php endforeach ?>
</div></div>
		</section>

		<section class="section container machines" id="machines" aria-labelledby="machines-title">
 <div data-reveal><p class="eyebrow">Кофемашины и кофемолки</p>
 <div class="section__split"><h2 id="machines-title">Кофейный уголок<br><em>начинается с техники</em></h2><div class="machines__intro"><p class="lead">Выбор кофемашины зависит от того, что вы пьёте и сколько времени хотите уделять приготовлению. Кофемашины и кофемолки представлены в магазине We Love Coffee.</p><a class="button button--primary" href="https://www.welovecoffee.co.il/" target="_blank" rel="noopener noreferrer">Кофемашины и кофемолки в We Love Coffee <span aria-hidden="true">↗</span></a></div></div>
 <div class="machines__gallery">
 <figure class="machines__item"><a class="machines__image-frame" href="https://www.welovecoffee.co.il/items/8893316" target="_blank" rel="noopener noreferrer"><img class="machines__illustration" src="assets/images/responsive/delonghi-maestro-480.jpg" srcset="assets/images/responsive/delonghi-maestro-320.jpg 320w, assets/images/responsive/delonghi-maestro-480.jpg 480w, assets/images/responsive/delonghi-maestro-640.jpg 640w, assets/images/delonghi-maestro.jpg 902w" sizes="auto, (max-width: 46rem) calc(50vw - 1.5rem), min(calc(31.333vw - 1rem), 26.333rem)" alt="De’Longhi La Specialista Maestro EC9885.M" width="902" height="902" loading="lazy"></a><figcaption class="machines__caption">De’Longhi<span>La Specialista Maestro</span></figcaption></figure>
 <figure class="machines__item"><a class="machines__image-frame" href="https://www.welovecoffee.co.il/items/3073539" target="_blank" rel="noopener noreferrer"><img class="machines__illustration" src="assets/images/responsive/lelit-pl042-480.jpg" srcset="assets/images/responsive/lelit-pl042-320.jpg 320w, assets/images/responsive/lelit-pl042-480.jpg 480w, assets/images/responsive/lelit-pl042-640.jpg 640w, assets/images/lelit-pl042-hires.jpg 754w" sizes="auto, (max-width: 46rem) calc(50vw - 1.5rem), min(calc(31.333vw - 1rem), 26.333rem)" alt="Кофемашина Lelit PL042TEMD с рожком и встроенной кофемолкой" width="471" height="500" loading="lazy"></a><figcaption class="machines__caption">Lelit<span>PL042TEMD</span></figcaption></figure>
 <figure class="machines__item"><a class="machines__image-frame" href="https://www.welovecoffee.co.il/items/2895636" target="_blank" rel="noopener noreferrer"><img class="machines__illustration" src="assets/images/responsive/jura-ena8-480.jpg" srcset="assets/images/responsive/jura-ena8-320.jpg 320w, assets/images/responsive/jura-ena8-480.jpg 480w, assets/images/responsive/jura-ena8-640.jpg 640w, assets/images/jura-ena8-hires.jpg 800w" sizes="auto, (max-width: 46rem) calc(50vw - 1.5rem), min(calc(31.333vw - 1rem), 26.333rem)" alt="Автоматическая кофемашина Jura ENA 8 Touch" width="500" height="479" loading="lazy"></a><figcaption class="machines__caption">Jura<span>ENA 8 Touch</span></figcaption></figure>
 </div></div>
 </section>

		<section class="contacts" id="contacts" aria-labelledby="contacts-title">
			<div class="container contacts__inner" data-reveal>

				<div class="contacts__layout">
				<div class="contacts__info"><p class="eyebrow"><?= nl2br(e($settings['contacts_eyebrow'])) ?></p><h2 id="contacts-title"><?= nl2br(e($settings['contacts_title'])) ?> <em><?= e($settings['contacts_emphasis']) ?></em></h2><div class="contacts__details">
					<address><span>Адрес кофейни</span><strong><?= e($settings['address']) ?></strong><p><?= nl2br(e($settings['address_note'])) ?></p></address>
					<div><span>Часы работы</span><?php render('components/hours', ['hours' => $hours]); ?></div>
					<div><span>Связь</span><a href="<?= e($phoneUrl) ?>"><?= e($settings['phone']) ?></a><a href="mailto:<?= e($settings['email']) ?>"><?= e($settings['email']) ?></a></div>
				</div>
				<div class="contacts__bottom"><a class="button button--light" href="<?= e($settings['maps_url']) ?>" target="_blank" rel="noopener noreferrer">Построить маршрут <span aria-hidden="true">↗</span></a><?php if ($settings['rating_visible']): ?><a class="contacts__rating" href="<?= e($settings['maps_url']) ?>" target="_blank" rel="noopener noreferrer"><?= e($settings['rating']) ?> / 5 · Отзывов в Google Maps: <?= e($settings['review_count']) ?> <span>Проверено <?= e($ratingDate) ?></span></a><?php endif ?><div class="contacts__social"><p>Мы в соцсетях</p><div class="contacts__social-links"><a href="<?= e($settings['facebook_url']) ?>" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M14 22v-9h3l.5-4H14V7c0-1 .3-2 2-2h2V1.5C17 1.2 16 1 15 1c-3 0-5 2-5 6v2H7v4h3v9z"/></svg><span>Facebook</span></a><a href="<?= e($settings['instagram_url']) ?>" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg><span>Instagram</span></a></div></div></div></div><figure class="location-map"><div class="location-map__heading"><span>DESERT &amp; SEA · Эйлат</span><a href="<?= e($settings['maps_url']) ?>" target="_blank" rel="noopener noreferrer">Точный маршрут в Google Maps ↗</a></div><?php renderImage($settings['map_image'], 'location-map__illustration', '(max-width: 46rem) calc(100vw - 2rem), 640px', false); ?><figcaption class="location-map__caption"><?= e($settings['map_caption']) ?><span class="location-map__note">Иллюстративная схема, не в масштабе. Точный маршрут по кнопке Google Maps.</span></figcaption></figure></div>
			</div>
		</section>
	</main>
	<footer class="site-footer container"><a class="logo" href="#top"><img class="logo__image" src="assets/images/responsive/desert-sea-logo-reference-80.png" srcset="assets/images/responsive/desert-sea-logo-reference-52.png 52w, assets/images/responsive/desert-sea-logo-reference-60.png 60w, assets/images/responsive/desert-sea-logo-reference-80.png 80w, assets/images/responsive/desert-sea-logo-reference-104.png 104w, assets/images/responsive/desert-sea-logo-reference-120.png 120w, assets/images/responsive/desert-sea-logo-reference-160.png 160w, assets/images/desert-sea-logo-reference.png 528w" sizes="52px" alt="DESERT &amp; SEA, наверх" width="528" height="420"></a><p><?php if ($visualEditor): ?><span data-visual-key="footer_text" tabindex="0" role="textbox" aria-label="footer_text"><?php endif ?><?= e($settings['footer_text']) ?><?php if ($visualEditor): ?></span><?php endif ?></p><a href="#top">Наверх ↑</a></footer>
<?php render('components/cart'); ?><?php render('components/product-gallery'); ?><div class="shop-notify" data-notify role="status" aria-live="polite"></div><noscript><p class="container">Для корзины включите JavaScript. Меню и контакты доступны без него.</p></noscript></body>
</html>
