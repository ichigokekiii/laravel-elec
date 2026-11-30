#!/usr/bin/env bash
# Finals Lab 2 API proof without Postman.
# Runs the same requests as docs/postman/petal-express.postman_collection.json with curl
# and writes each status code and a short body to docs/progress-shots-finals-lab2/api-proof.txt.
#
# usage: bash docs/run-api-proof-finals-lab2.sh
# it serves laravel on 8000 with a scratch copy of react-base.sqlite, never the real database,
# and refuses to run when port 8000 is already taken.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDD="$ROOT/.superpowers/sdd/2026-11-30-react-migration"
DB="$SDD/api-proof.sqlite"
OUT="$ROOT/docs/progress-shots-finals-lab2/api-proof.txt"
PHOTO="$ROOT/petal-express/public/images/bouquets/01.jpg"
BASE="http://127.0.0.1:8000/api"
BODY="$(mktemp)"

if curl -s -o /dev/null "http://127.0.0.1:8000"; then
    echo "port 8000 is already in use. stop that server first, this script starts its own" >&2
    exit 1
fi

mkdir -p "$(dirname "$OUT")"
cp "$SDD/react-base.sqlite" "$DB"

# --no-reload, or artisan serve drops the DB_DATABASE override.
# set -m gives the server its own process group, so one kill stops its php workers too
set -m
(cd "$ROOT/petal-express" && DB_DATABASE="$DB" SESSION_DRIVER=array CACHE_STORE=array \
    exec php artisan serve --no-reload --host=127.0.0.1 --port=8000 >/dev/null 2>&1) &
SERVER=$!
set +m
trap 'kill -- -$SERVER 2>/dev/null; rm -f "$BODY"' EXIT

for _ in $(seq 1 50); do
    curl -s -o /dev/null "$BASE/categories" && break
    sleep 0.2
done

# one short line per reply: list totals and first titles, one bouquet, a message, or the errors
summary() {
    php -r '
        $j = json_decode(file_get_contents($argv[1]), true);
        if (! is_array($j)) { echo substr(file_get_contents($argv[1]), 0, 200), "\n"; exit; }
        if (isset($j["message"])) { echo "message: ", $j["message"], "\n"; }
        foreach ($j["errors"] ?? [] as $field => $list) { echo "  error ", $field, ": ", $list[0], "\n"; }
        if (isset($j["token"])) { echo "token: (hidden), user: ", $j["user"]["email"], ", role: ", $j["user"]["role"], "\n"; }
        $data = $j["data"] ?? null;
        if (isset($j["meta"])) {
            echo "total: ", $j["meta"]["total"], ", page ", $j["meta"]["current_page"], " of ", $j["meta"]["last_page"], ", shown: ", count($data), "\n";
            foreach (array_slice($data, 0, 3) as $b) {
                echo "  #", $b["id"], " ", $b["title"], " | ", $b["price_label"], " | ", $b["category"] ?? "no category", " | ", $b["created_at"], "\n";
            }
        } elseif (is_array($data) && isset($data["title"])) {
            echo "bouquet #", $data["id"], " ", $data["title"], " | ", $data["price_label"], " | ", $data["category"] ?? "no category", " | image: ", $data["image"] ?? "none", "\n";
        } elseif (is_array($data) && isset($data["email"])) {
            echo "user: ", $data["email"], ", role: ", $data["role"], "\n";
        } elseif (is_array($data) && array_is_list($data)) {
            echo count($data), " items: ", implode(", ", array_map(fn ($c) => $c["name"] . " (" . $c["posts_count"] . ")", $data)), "\n";
        }
    ' "$BODY"
}

# req "name" METHOD /path [extra curl args]
req() {
    local name="$1" method="$2" path="$3"
    shift 3
    local status
    status=$(curl -s -o "$BODY" -w '%{http_code}' -X "$method" -H 'Accept: application/json' "$@" "$BASE$path")
    {
        echo "## $name"
        echo "$method /api$path"
        echo "status: $status"
        summary
        echo
    } >>"$OUT"
    LAST_STATUS="$status"
}

json_field() {
    php -r '$j = json_decode(file_get_contents($argv[1]), true); echo $argv[2] === "token" ? $j["token"] : $j["data"]["id"];' "$BODY" "$1"
}

: >"$OUT"
echo "Petal Express API proof (Finals Lab Activity 2)" >>"$OUT"
echo "Base URL: $BASE. Scratch copy of the seeded database. Tokens are hidden." >>"$OUT"
echo >>"$OUT"

echo "# Login and categories" >>"$OUT"
req "Login as admin (saves the token)" POST /login -H 'Content-Type: application/json' \
    --data '{"email":"admin@test.com","password":"123"}'
ADMIN=$(json_field token)
req "Login as member" POST /login -H 'Content-Type: application/json' \
    --data '{"email":"test@test.com","password":"123"}'
MEMBER=$(json_field token)
req "Login with a wrong password" POST /login -H 'Content-Type: application/json' \
    --data '{"email":"admin@test.com","password":"wrong"}'
req "Current user" GET /user -H "Authorization: Bearer $ADMIN"
req "Categories" GET /categories

echo "# Read, search, filter, sort" >>"$OUT"
req "All bouquets (newest first)" GET /bouquets
req "Page 2, 6 per page" GET "/bouquets?page=2&per_page=6"
req "One bouquet" GET /bouquets/1
req "Missing bouquet id" GET /bouquets/999999
req "Search rose" GET "/bouquets?search=rose"
req "Filter category 2" GET "/bouquets?category=2"
req "Price range 1000 to 3000" GET "/bouquets?min_price=1000&max_price=3000"
req "Sort by title asc" GET "/bouquets?sort_by=title&sort_order=asc"
req "Sort by title desc" GET "/bouquets?sort_by=title&sort_order=desc"
req "Sort by price asc" GET "/bouquets?sort_by=price&sort_order=asc"
req "Sort by price desc" GET "/bouquets?sort_by=price&sort_order=desc"
req "Sort by created_at asc" GET "/bouquets?sort_by=created_at&sort_order=asc"
req "Sort by created_at desc" GET "/bouquets?sort_by=created_at&sort_order=desc"
req "Combined: category, price range, sort by price asc" GET \
    "/bouquets?search=&category=2&min_price=1000&max_price=3000&sort_by=price&sort_order=asc"
req "Combined: search rose, category 1, price range, sort by price desc" GET \
    "/bouquets?search=rose&category=1&min_price=1000&max_price=3000&sort_by=price&sort_order=desc"
req "Empty result" GET "/bouquets?search=zzzz-no-such-bouquet"
req "Invalid sort_by" GET "/bouquets?sort_by=color"
req "Invalid sort_order" GET "/bouquets?sort_by=price&sort_order=up"
req "Invalid price range (min above max)" GET "/bouquets?min_price=5000&max_price=1000"
req "Invalid category" GET "/bouquets?category=999"

echo "# Access checks" >>"$OUT"
req "Create without a token" POST /bouquets -F 'title=No token'
req "Trash without a token" GET /bouquets/trash
req "Create as a member (not admin)" POST /bouquets -H "Authorization: Bearer $MEMBER" -F 'title=Member'

echo "# Create, update, delete" >>"$OUT"
req "Create with missing fields" POST /bouquets -H "Authorization: Bearer $ADMIN" -F 'title='
req "Create (multipart with a photo)" POST /bouquets -H "Authorization: Bearer $ADMIN" \
    -F 'title=API Proof Bouquet' -F 'body=Made by the curl proof.' -F 'price=1499' \
    -F 'category_id=2' -F "image=@$PHOTO;type=image/jpeg"
NEW_ID=$(json_field id)
req "Read the new bouquet" GET "/bouquets/$NEW_ID"
req "Update (POST + _method=PUT, no new photo)" POST "/bouquets/$NEW_ID" -H "Authorization: Bearer $ADMIN" \
    -F '_method=PUT' -F 'title=API Proof Bouquet Edited' -F 'body=Edited by the curl proof.' \
    -F 'price=1599' -F 'category_id=3'
req "Update with a bad price" POST "/bouquets/$NEW_ID" -H "Authorization: Bearer $ADMIN" \
    -F '_method=PUT' -F 'title=Bad price' -F 'body=x' -F 'price=12.50' -F 'category_id=3'
req "Force delete before trash (refused)" DELETE "/bouquets/$NEW_ID/force" -H "Authorization: Bearer $ADMIN"
req "Delete (move to trash)" DELETE "/bouquets/$NEW_ID" -H "Authorization: Bearer $ADMIN"
req "Deleted bouquet is gone from the public list" GET "/bouquets/$NEW_ID"
req "Trash list" GET /bouquets/trash -H "Authorization: Bearer $ADMIN"
req "Restore" PATCH "/bouquets/$NEW_ID/restore" -H "Authorization: Bearer $ADMIN"
req "Delete again" DELETE "/bouquets/$NEW_ID" -H "Authorization: Bearer $ADMIN"
req "Force delete (removes the row and photo)" DELETE "/bouquets/$NEW_ID/force" -H "Authorization: Bearer $ADMIN"

echo "# Other forms" >>"$OUT"
req "Contact form" POST /contact -H 'Content-Type: application/json' \
    --data '{"name":"Proof","email":"proof@example.com","message":"Hello from the curl proof."}'
req "Custom order as member" POST /custom-orders -H "Authorization: Bearer $MEMBER" \
    -H 'Content-Type: application/json' --data '{"title":"Wedding table","body":"White roses, 10 vases."}'
req "Logout" POST /logout -H "Authorization: Bearer $ADMIN"
req "Old token after logout" GET /user -H "Authorization: Bearer $ADMIN"

echo "wrote $OUT"
grep -c '^## ' "$OUT" | xargs echo "requests:"
