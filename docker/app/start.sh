#!/bin/sh
# Uygulama sunucusu: `composer setup` çalışıp vendor/ oluşana kadar bekler, sonra serve eder.
cd /var/www
while [ ! -f vendor/autoload.php ] || [ ! -f .env ]; do
  echo "[app] vendor/ veya .env henüz yok; 'docker compose exec app composer setup' bekleniyor..."
  sleep 5
done
exec php artisan serve --host=0.0.0.0 --port=8000
