#!/usr/bin/env bash
set -euo pipefail
site="$FRAPPE_SITE"
bench set-mariadb-host mariadb
bench set-redis-cache-host redis://redis:6379
bench set-redis-queue-host redis://redis:6379
bench set-redis-socketio-host redis://redis:6379
bench set-config -g socketio_port "$SOCKET_PORT" --parse
if [ ! -f "sites/$site/site_config.json" ]; then
    bench new-site "$site" --mariadb-user-host-login-scope='%' \
      --mariadb-root-password "$DB_ROOT_PASSWORD" --admin-password "$ADMIN_PASSWORD"
fi
bench use "$site"
bench --site "$site" set-config mute_emails 1
if [ ! -f "sites/$site/.campus-ready" ]; then
    for app in telephony helpdesk campus_ext; do
        bench --site "$site" install-app "$app"
    done
    bench --site "$site" execute campus_ext.setup.configure
    bench --site "$site" execute campus_ext.setup.seed
    touch "sites/$site/.campus-ready"
fi
unset ADMIN_PASSWORD DB_ROOT_PASSWORD FRAPPE_API_SECRET FRAPPE_API_KEY
# Redis is a separate service; production asset bundles are already built.
sed -i '/redis/d;/watch/d;/schedule/d;s/bench serve --port 8000/bench serve --port 8000 --noreload/' Procfile
exec bench start
