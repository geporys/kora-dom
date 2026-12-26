#!/bin/bash
# Upload a production build to the Object Storage bucket that serves the site.
# Needs the yc CLI (Yandex Cloud Shell has it). Usage:
#   cloud/deploy-site.sh build            # deploy ./build to koradom.ru
#   cloud/deploy-site.sh build other.ru   # another bucket
# Hashed files in static/ are cached for a year; everything else, including
# index.html, is sent with no-cache so visitors get a new deploy right away.
# index.html goes last, so it never points at files that are not uploaded yet.
# Old static/ files are kept on purpose: open tabs may still request them.
set -euo pipefail
BUILD=${1:?usage: deploy-site.sh <build-dir> [bucket]}
BUCKET=${2:-koradom.ru}
cd "$BUILD"

type_of() {
  case "$1" in
    *.html) echo 'text/html; charset=utf-8' ;;
    *.js) echo 'text/javascript; charset=utf-8' ;;
    *.css) echo 'text/css; charset=utf-8' ;;
    *.json | *.map) echo 'application/json; charset=utf-8' ;;
    *.txt) echo 'text/plain; charset=utf-8' ;;
    *.xml) echo 'application/xml; charset=utf-8' ;;
    *.svg) echo 'image/svg+xml' ;;
    *.png) echo 'image/png' ;;
    *.jpg | *.jpeg) echo 'image/jpeg' ;;
    *.webp) echo 'image/webp' ;;
    *.ico) echo 'image/x-icon' ;;
    *.woff2) echo 'font/woff2' ;;
    *.woff) echo 'font/woff' ;;
    *.ttf) echo 'font/ttf' ;;
    *) echo 'application/octet-stream' ;;
  esac
}

put() {
  yc storage s3 cp "$1" "s3://$BUCKET/$1" --content-type "$(type_of "$1")" --cache-control "$2" >/dev/null
  echo "ok $(type_of "$1") $1"
}

find static -type f | sort | while read -r f; do put "$f" 'public, max-age=31536000, immutable'; done
find . -type f ! -path './static/*' ! -name index.html | sed 's|^\./||' | sort | while read -r f; do put "$f" 'no-cache'; done
put index.html 'no-cache'
echo "Deployed $BUILD to $BUCKET"
