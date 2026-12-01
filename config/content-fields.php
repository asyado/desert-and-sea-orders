<?php
return json_decode(<<<'JSON'
{
  "seo_title": {
    "label": "Заголовок страницы",
    "type": "text",
    "group": "seo"
  },
  "seo_description": {
    "label": "Описание страницы",
    "type": "textarea",
    "group": "seo"
  },
  "hero_eyebrow": {
    "label": "Подпись",
    "type": "text",
    "group": "hero"
  },
  "hero_title": {
    "label": "Заголовок",
    "type": "textarea",
    "group": "hero"
  },
  "hero_description": {
    "label": "Описание",
    "type": "textarea",
    "group": "hero"
  },
  "hero_caption": {
    "label": "Подпись над фото",
    "type": "textarea",
    "group": "hero"
  },
  "cafe_eyebrow": {
    "label": "Подпись",
    "type": "text",
    "group": "cafe"
  },
  "cafe_title": {
    "label": "Заголовок",
    "type": "text",
    "group": "cafe"
  },
  "beans_eyebrow": {
    "label": "Подпись",
    "type": "text",
    "group": "beans"
  },
  "beans_title": {
    "label": "Заголовок",
    "type": "textarea",
    "group": "beans"
  },
  "beans_description": {
    "label": "Описание",
    "type": "textarea",
    "group": "beans"
  },
  "homeware_eyebrow": {
    "label": "Подпись",
    "type": "text",
    "group": "homeware"
  },
  "homeware_title": {
    "label": "Заголовок",
    "type": "textarea",
    "group": "homeware"
  },
  "homeware_description": {
    "label": "Описание",
    "type": "textarea",
    "group": "homeware"
  },
  "contacts_eyebrow": {
    "label": "Подпись",
    "type": "text",
    "group": "contacts"
  },
  "contacts_title": {
    "label": "Заголовок",
    "type": "text",
    "group": "contacts"
  },
  "hero_image": {
    "label": "Главное изображение",
    "type": "image",
    "group": "hero"
  },
  "cafe_image": {
    "label": "Чашки",
    "type": "image",
    "group": "cafe"
  },
  "homeware_image": {
    "label": "Общая иллюстрация",
    "type": "image",
    "group": "homeware"
  },
  "map_image": {
    "label": "Карта-схема",
    "type": "image",
    "group": "contacts"
  },
  "phone": {
    "label": "Телефон",
    "type": "tel",
    "group": "contacts"
  },
  "email": {
    "label": "Email",
    "type": "email",
    "group": "contacts"
  },
  "address": {
    "label": "Адрес",
    "type": "text",
    "group": "contacts"
  },
  "address_note": {
    "label": "Как найти вход",
    "type": "textarea",
    "group": "contacts"
  },
  "maps_url": {
    "label": "Ссылка Google Maps",
    "type": "url",
    "group": "contacts"
  },
  "facebook_url": {
    "label": "Facebook",
    "type": "url",
    "group": "contacts"
  },
  "instagram_url": {
    "label": "Instagram",
    "type": "url",
    "group": "contacts"
  },
  "map_caption": {
    "label": "Подпись схемы",
    "type": "text",
    "group": "contacts"
  },
  "rating": {
    "label": "Рейтинг Google",
    "type": "text",
    "group": "rating"
  },
  "review_count": {
    "label": "Число отзывов",
    "type": "number",
    "group": "rating"
  },
  "rating_date": {
    "label": "Дата проверки",
    "type": "date",
    "group": "rating"
  },
  "rating_visible": {
    "label": "Показывать рейтинг",
    "type": "checkbox",
    "group": "rating"
  },
  "hero_primary": {
    "label": "Главная кнопка",
    "type": "text",
    "group": "hero"
  },
  "hero_secondary": {
    "label": "Вторая кнопка",
    "type": "text",
    "group": "hero"
  },
  "beans_cta": {
    "label": "Кнопка консультации",
    "type": "text",
    "group": "beans"
  },
  "homeware_cta": {
    "label": "Кнопка консультации",
    "type": "text",
    "group": "homeware"
  },
  "homeware_caption": {
    "label": "Подпись иллюстрации",
    "type": "text",
    "group": "homeware"
  },
  "footer_text": {
    "label": "Подпись подвала",
    "type": "text",
    "group": "hero"
  },
  "hero_emphasis": {
    "label": "Выделенная часть заголовка",
    "type": "text",
    "group": "hero"
  },
  "cafe_emphasis": {
    "label": "Выделенная часть заголовка",
    "type": "text",
    "group": "cafe"
  },
  "beans_emphasis": {
    "label": "Выделенная часть заголовка",
    "type": "text",
    "group": "beans"
  },
  "homeware_emphasis": {
    "label": "Выделенная часть заголовка",
    "type": "text",
    "group": "homeware"
  },
  "contacts_emphasis": {
    "label": "Выделенная часть заголовка",
    "type": "text",
    "group": "contacts"
  }
}
JSON, true, 512, JSON_THROW_ON_ERROR);
