# Stage 1: Base PHP image with extensions
FROM php:8.4-fpm-alpine AS php_base

# Install system dependencies and PHP extensions
RUN apk add --no-cache \
    libzip \
    oniguruma \
    libxml2 \
    curl \
    postgresql-libs \
    icu-libs \
    libpng \
    libjpeg-turbo \
    freetype \
    bash \
    && apk add --no-cache --virtual .build-deps \
    libzip-dev \
    oniguruma-dev \
    libxml2-dev \
    curl-dev \
    postgresql-dev \
    icu-dev \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    && docker-php-ext-configure intl \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_pgsql \
        pdo_mysql \
        zip \
        intl \
        mbstring \
        xml \
        bcmath \
        gd \
    && apk del .build-deps

# Stage 2: Composer dependencies
FROM php_base AS composer_deps

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /app

ENV COMPOSER_ALLOW_SUPERUSER=1

# Copy composer files first for better caching
COPY composer.json composer.lock ./

# Install dependencies (without dev dependencies for production)
RUN composer install \
    --no-dev \
    --no-scripts \
    --no-autoloader \
    --prefer-dist

# Copy application code
COPY . .

# Generate optimized autoloader
RUN composer dump-autoload --optimize --classmap-authoritative

# Stage 3: Development image
FROM php_base AS development

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Install additional dev tools
RUN apk add --no-cache \
    git \
    unzip

WORKDIR /var/www/html

ENV COMPOSER_ALLOW_SUPERUSER=1
ENV APP_ENV=dev

# Copy composer files
COPY composer.json composer.lock ./

# Install all dependencies (including dev)
RUN composer install \
    --no-scripts \
    --prefer-dist

# Copy application code
COPY . .

# Generate autoloader
RUN composer dump-autoload --optimize

# Create necessary directories and set permissions
RUN mkdir -p var/log var/cache public && \
    chown -R www-data:www-data var public && \
    chmod -R 755 var public

EXPOSE 9000

CMD ["php-fpm"]

# Stage 4: Production image
FROM php_base AS production

WORKDIR /var/www/html

ENV COMPOSER_ALLOW_SUPERUSER=1
ENV APP_ENV=prod

# Copy vendor from composer stage
COPY --from=composer_deps --chown=www-data:www-data /app/vendor ./vendor

# Copy application code
COPY --chown=www-data:www-data . .

# Copy optimized autoloader from composer stage
COPY --from=composer_deps --chown=www-data:www-data /app/vendor/composer ./vendor/composer

# Copy production environment files
COPY --chown=www-data:www-data .env.prod .env
COPY --chown=www-data:www-data .env.local.prod .env.local

# Create necessary directories and set permissions
RUN mkdir -p var/log var/cache public && \
    chown -R www-data:www-data var public && \
    chmod -R 755 var public

# Warm up cache (optional, uncomment if needed)
# RUN php bin/console cache:warmup

EXPOSE 9000

USER www-data

CMD ["php-fpm"]