#!/usr/bin/env bash
set -euo pipefail
# Install explicit upstream revisions, even after version-16 moves.
pin() {
    local app="$1" commit="$2" branch="$3" target="/tmp/upstream/$1"
    git init -q "$target"
    git -C "$target" remote add origin "https://github.com/frappe/$app.git"
    git -C "$target" fetch -q --depth=1 origin "$commit"
    git -C "$target" checkout -qb "$branch" FETCH_HEAD
    test "$(git -C "$target" rev-parse HEAD)" = "$commit"
}
case "$1" in
 framework)
    pin frappe 1e59ebb8121933131de8bea83d58e8e6c80ac43b version-16
    bench init --no-rollback --skip-assets --skip-redis-config-generation --frappe-branch version-16 --frappe-path /tmp/upstream/frappe frappe-bench
    ;;
 apps)
    pin telephony ce3eed5283b4145c4d9fd9e79f3fc24aff0a5896 develop
    pin helpdesk 251c77ee432d943c5bba371a517c7b3c858e8346 version-16
    cd frappe-bench
    bench get-app --skip-assets /tmp/upstream/telephony
    bench get-app --skip-assets /tmp/upstream/helpdesk
    for app in frappe helpdesk telephony; do
        test "$(git -C apps/$app rev-parse HEAD)" = "$(git -C /tmp/upstream/$app rev-parse HEAD)"
    done
    ;;
esac
