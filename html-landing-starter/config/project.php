<?php
// Заполнить после брифа. ready означает готовность реального лендинга, не этой заготовки.
return [
    'status' => 'draft', // draft | ready
    'name' => '',
    'css_entry' => 'assets/css/main.css',
    'js_entry' => 'assets/js/main.js',
    'extra_files' => ['llms.txt'], // robots.txt/sitemap.xml/manifest.webmanifest после настройки
    'image_quality' => 85,
    'image_quality_overrides' => [], // 'assets/images/map-*.jpg' => 94; PNG по умолчанию lossless
];
