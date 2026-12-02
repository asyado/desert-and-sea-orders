#!/bin/sh
set -eu

# These directories are isolated named volumes, not the working site's storage.
mkdir -p "$DS_STORAGE_DIR" /var/www/html/uploads
chown www-data:www-data "$DS_STORAGE_DIR" /var/www/html/uploads

if [ ! -f "$DS_STORAGE_DIR/site.sqlite" ]; then
    su -s /bin/sh www-data -c 'php bin/setup.php && php bin/setup-local-orders.php'
else
    echo 'Existing database preserved; setup skipped.'
fi
