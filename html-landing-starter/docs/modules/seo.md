# SEO и доступность для поисковых и ИИ-ботов

В шаблоне noindex намеренный, домен/бренд неизвестны. Перед production заменить контент,
title/description/lang, llms.txt и снять noindex. Не придумывать домен и контакты.

## Перед выпуском

- Полезный фактический HTML без зависимости от JS: один h1, логичные заголовки, ссылки,
  описательные alt. Тест 5 секунд, мобильная вёрстка, LCP/INP/CLS, отсутствие 404 и дублей.
- llms.txt — краткое описание реального проекта и относительные ссылки на важные разделы.
  Проверить якоря и доступ без CAPTCHA. Не класть AGENTS.md и внутренние инструкции в dist.
  Формат вспомогательный, не гарантия индексации; Google не требует специальных AI-файлов.
- При известном production URL: абсолютный HTTPS canonical, единый домен, редиректы дублей,
  sitemap.xml с каноническими индексируемыми URL и честным lastmod. В config.extra_files
  явно добавить sitemap.xml и robots.txt. robots.txt всегда в корне домена, даже для подпапки.
- Проверить отсутствие noindex/X-Robots-Tag в production, блокировок robots/CDN/WAF.
  OAI-SearchBot относится к поиску, GPTBot к обучению: решения о доступе независимы.
- По бизнесу выбрать правдивый Schema.org JSON-LD (LocalBusiness/организация/услуга и т.д.),
  совпадающий с видимым контентом. Не переносить тип бизнеса или рейтинг из чужого проекта.
- Open Graph/социальное превью: реальные абсолютные URL, отдельная подходящая картинка,
  явно включённая в extra_files. Не копировать графику целиком из-за одного og:image.
- Подтвердить домен в Google Search Console/Bing Webmaster Tools, отправить sitemap.
  Для местного бизнеса — актуальные название/адрес/телефон/часы в Business Profile.
- Настоящие переводы: отдельные URL, lang/dir, взаимные hreflang, при необходимости x-default.
  Не заявлять языки, контент которых не существует. Не добавлять скрытые SEO-блоки и ложные FAQ.

После выгрузки проверить HTTP 200 для index/llms/robots/sitemap (когда подключены), HTTPS,
canonical, заголовки, превью, доступ с мобильного и поисковым ботам. Отсутствие домена —
зафиксированный пункт следующего этапа, а не повод выдумать canonical.

Источники: [llms.txt](https://llmstxt.org/),
[Google AI features](https://developers.google.com/search/docs/appearance/ai-features),
[Google AI optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide),
[OpenAI bots](https://developers.openai.com/api/docs/bots).
