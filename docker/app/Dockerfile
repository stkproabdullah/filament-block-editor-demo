FROM php:8.3-cli-bookworm

# PHP eklentileri (sodium resmi imajda hazır gelir)
ADD --chmod=0755 https://github.com/mlocati/docker-php-extension-installer/releases/download/2.7.24/install-php-extensions /usr/local/bin/
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip default-mysql-client \
    && install-php-extensions pdo_mysql intl zip gd bcmath exif opcache \
    && rm -rf /var/lib/apt/lists/*

# Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Node 22 + pnpm (yalnızca node ikilisi ve npm kopyalanır; /usr/local/php'ye dokunulmaz)
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:22-bookworm-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx \
    && npm install -g pnpm@12.18.0 \
    && pnpm --version

COPY php.ini /usr/local/etc/php/conf.d/zz-demo.ini
COPY start.sh /usr/local/bin/start-app
RUN chmod +x /usr/local/bin/start-app

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    PNPM_HOME=/root/.local/share/pnpm \
    PHP_CLI_SERVER_WORKERS=6

WORKDIR /var/www
EXPOSE 8000
CMD ["start-app"]
