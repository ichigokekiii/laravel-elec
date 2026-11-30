#!/usr/bin/env bash
# builds the Finals Lab Activity 2 submission zip in the repo root and checks what is inside.
# usage: bash docs/build-zip-finals-lab2.sh
# the file list comes from git (tracked plus new, not ignored files), so vendor, node_modules,
# dist, .env, sqlite files, logs, sessions and uploaded photos stay out. the check below proves it.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="Acuesta_John_Constantine_Finals_LabActivity2"
ZIP="$ROOT/$NAME.zip"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

cd "$ROOT"
git ls-files -co --exclude-standard -- \
    petal-express crud-frontend README.md docs/progress-shots-finals-lab2 docs/postman \
    | grep -v '\.DS_Store$' >"$STAGE/files.txt"

# copy into one top folder, so unzipping makes a single folder
mkdir -p "$STAGE/$NAME"
rsync -a --files-from="$STAGE/files.txt" "$ROOT/" "$STAGE/$NAME/"

rm -f "$ZIP"
(cd "$STAGE" && zip -qr -X "$ZIP" "$NAME")

unzip -Z1 "$ZIP" >"$STAGE/listing.txt"

# anything here must not be in the zip. storage folders may keep only their .gitignore
BANNED='(^|/)vendor/|(^|/)node_modules/|(^|/)dist/|(^|/)\.env$|\.sqlite|(^|/)storage/logs/[^/]+$|storage/framework/(sessions|cache|views)/.*[^/]$|(^|/)public/storage$|storage/app/public/products/.|\.DS_Store|\.phpunit\.result\.cache|\.phpunit\.cache/'
FOUND="$(grep -E "$BANNED" "$STAGE/listing.txt" | grep -v '/\.gitignore$' || true)"
if [ -n "$FOUND" ]; then
    echo "FAIL: excluded files are inside the zip:" >&2
    echo "$FOUND" >&2
    exit 1
fi

for wanted in petal-express/.env.example crud-frontend/.env.example README.md \
    docs/postman/petal-express.postman_collection.json docs/progress-shots-finals-lab2/api-proof.txt \
    petal-express/composer.lock crud-frontend/package-lock.json; do
    if ! grep -qx "$NAME/$wanted" "$STAGE/listing.txt"; then
        echo "FAIL: $wanted is missing from the zip" >&2
        exit 1
    fi
done

echo "files: $(grep -c '[^/]$' "$STAGE/listing.txt")"
echo "size: $(du -h "$ZIP" | cut -f1) ($(wc -c <"$ZIP" | tr -d ' ') bytes)"
echo "no excluded files found"
echo "wrote $ZIP"
