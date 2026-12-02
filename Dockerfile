FROM php:8.3.36-apache-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libonig-dev libcurl4-openssl-dev libfreetype6-dev \
        libjpeg62-turbo-dev libpng-dev libwebp-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" gd mbstring curl opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

RUN php -r 'foreach (["pdo_sqlite", "gd", "mbstring", "curl", "sodium", "dom", "fileinfo"] as $name) { if (!extension_loaded($name)) { fwrite(STDERR, "Missing extension: " . $name . PHP_EOL); exit(1); } }'

WORKDIR /var/www/html
