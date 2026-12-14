# shortcut: dev image runs `php artisan serve`; switch the command to Octane (frankenphp) before load testing.
FROM dunglas/frankenphp:php8.6
RUN install-php-extensions pdo_pgsql pcntl intl zip mbstring
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
# `artisan serve` runs under the CLI SAPI; without OPcache every request re-reads vendor/ over the Windows bind mount (~12 s).
RUN printf "opcache.enable_cli=1\nopcache.revalidate_freq=2\n" > "$PHP_INI_DIR/conf.d/zz-dev.ini"
WORKDIR /app
