# Petal Express (Finals Lab Activity 2)

Petal Express is a flower shop site split into two projects.

| Folder | What it is | Runs on |
| --- | --- | --- |
| `petal-express/` | Laravel 11 REST API. Returns JSON only. Uses SQLite and Sanctum tokens. | http://127.0.0.1:8000 |
| `crud-frontend/` | React app built with Vite. Draws every page and calls the API with Axios. | http://localhost:5173 |

Laravel does all searching, filtering, sorting and paging. React sends the query to Laravel and draws what comes back.

## What you need

- PHP 8.4 or newer, with the `pdo_sqlite`, `fileinfo` and `gd` extensions
- Composer 2
- Node.js 20.19+ or 22.12+, with npm

## Set up the API (petal-express)

Run these in a terminal, one line at a time.

```bash
cd petal-express
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

On Windows, make the empty database file with `type nul > database\database.sqlite` instead of `touch`.

Leave this terminal open. The API now answers at http://127.0.0.1:8000/api. Open http://127.0.0.1:8000/api/bouquets in a browser to see JSON.

### Database config

The API uses SQLite, so there is no database server, user or password. `.env.example` already has the one setting it needs.

```dotenv
DB_CONNECTION=sqlite
```

Laravel then uses the file `petal-express/database/database.sqlite`. `php artisan migrate --seed` makes the tables, 5 categories, 100 bouquets and two test users.

`FRONTEND_URL=http://localhost:5173` in `.env` tells Laravel where the React app lives, so password reset and verify email links open React. `config/cors.php` lets the React app on port 5173 call the API.

### Test logins

These two users come from `database/seeders/DatabaseSeeder.php`. They are local seed data for testing on your own machine.

| Role | Email | Password |
| --- | --- | --- |
| Admin (can add, edit, delete) | `admin@test.com` | `123` |
| Member | `test@test.com` | `123` |

## Set up the React app (crud-frontend)

Open a second terminal.

```bash
cd crud-frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173. The home page and Showcase load bouquets from the API, so keep `php artisan serve` running.

`.env` has one line.

```dotenv
VITE_API_URL=http://127.0.0.1:8000/api
```

## How React talks to Laravel

1. `crud-frontend/src/api/axios.js` makes one Axios instance. Its `baseURL` is `VITE_API_URL`, and it sends `Accept: application/json` on every request.
2. Logging in calls `POST /api/login`. Laravel checks the password and returns a Sanctum token. React saves the token in `localStorage`.
3. An Axios request interceptor adds `Authorization: Bearer <token>` to every request. Laravel's `auth:sanctum` middleware reads that header to find the user.
4. `src/api/bouquets.js` has one function per endpoint, for example `fetchBouquets(params)` for `GET /api/bouquets`.
5. On the Showcase pages, the search box, category, price and sort controls write their values into the page URL. `src/hooks/useBouquetList.js` reads the URL and sends the same values to Laravel as query parameters. React never filters or sorts the list itself.
6. In Laravel, `BouquetIndexRequest` checks each query parameter first. A bad value gets a 422 reply with a message, and React shows it under the field. Then `Api\BouquetController@index` adds one `when()` per parameter to an Eloquent query and returns one page with `BouquetResource`.

If Laravel answers 401 for the token React holds, React logs the user out and sends them to `/login`.

## API endpoints

Base URL: `http://127.0.0.1:8000/api`. Every reply is JSON. "Admin" means the request needs `Authorization: Bearer <token>` from an admin login.

### Bouquets (the CRUD entity)

A bouquet has `title`, `body`, `price` (whole pesos, up to 16 digits), `category_id` and `image`.

| Method | Path | Access | What it does | Success |
| --- | --- | --- | --- | --- |
| GET | `/bouquets` | public | List with search, filter, sort and pages | 200 |
| GET | `/bouquets/{id}` | public | One bouquet | 200 |
| POST | `/bouquets` | admin | Create. Send `multipart/form-data` with a photo in `image` | 201 |
| PUT, PATCH | `/bouquets/{id}` | admin | Update. With a photo, send POST with `_method=PUT` | 200 |
| DELETE | `/bouquets/{id}` | admin | Soft delete. Moves it to Trash | 200 |
| GET | `/bouquets/trash` | admin | Trashed bouquets, 10 per page | 200 |
| PATCH | `/bouquets/{id}/restore` | admin | Take it out of Trash | 200 |
| DELETE | `/bouquets/{id}/force` | admin | Delete for good, photo too. Only from Trash, else 409 | 200 |
| GET | `/categories` | public | Categories with bouquet counts | 200 |

### Login and account

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| POST | `/register` | public | New member, returns `{token, user}` (201) |
| POST | `/login` | public | Returns `{token, user}` |
| POST | `/logout` | login | Deletes the current token |
| GET | `/user` | login | The logged in user |
| PATCH | `/profile` | login | Change name and email |
| PUT | `/password` | login | Change password |
| POST | `/forgot-password` | public | Sends a reset link (written to `storage/logs/laravel.log`) |
| POST | `/reset-password` | public | Sets a new password with the link token |
| POST | `/confirm-password` | login | Checks the password again |
| POST | `/email/verification-notification` | login | Sends the verify email link again |
| GET | `/verify-email/{id}/{hash}` | login, signed link | Marks the email as verified |
| POST | `/contact` | public | Contact form |
| POST | `/custom-orders` | member | Custom bouquet request |

### Error replies

| Status | When | Body |
| --- | --- | --- |
| 401 | No token, or a deleted token | `{"message":"Unauthenticated."}` |
| 403 | Logged in with the wrong role | `{"message":"You do not have access to this page."}` |
| 404 | No bouquet with that id | `{"message":"Record not found."}` |
| 409 | Force delete on a bouquet that is not in Trash | `{"message":"..."}` |
| 422 | A field or query parameter is not valid | `{"message":"...","errors":{"field":["..."]}}` |
| 422 | Too many login tries (the sixth try within a minute is locked out) | `{"message":"...","errors":{"email":["..."]}}` |
| 429 | Too many email verification requests | `{"message":"..."}` |

## Query parameters for GET /api/bouquets

All are optional. Rules come from `petal-express/app/Http/Requests/BouquetIndexRequest.php`.

| Parameter | Allowed values | What it does |
| --- | --- | --- |
| `search` | text, up to 100 characters | Partial match on the title or the description |
| `category` | a category id, for example `2` | Only bouquets in that category |
| `min_price` | whole number, 1 to 16 digits | Price is at least this |
| `max_price` | whole number, 1 to 16 digits | Price is at most this. Must be at least `min_price` |
| `sort_by` | `title`, `price` or `created_at` | Column to sort by. Without it, newest first |
| `sort_order` | `asc` or `desc` | Sort direction. Default `asc` |
| `per_page` | `6`, `9` or `10` | Bouquets per page. Default 9 |
| `page` | 1 or more | Page number |

Any other value for these parameters returns 422 with a message. When two bouquets tie on the sort column, they are ordered by id in the same direction (`asc` puts the older one first, `desc` the newer one).

The reply has `data` (the bouquets), `links` and `meta` (`current_page`, `last_page`, `total`). An empty result is still 200, with `"data": []`.

### Example URLs

```text
http://127.0.0.1:8000/api/bouquets?search=rose
http://127.0.0.1:8000/api/bouquets?category=2
http://127.0.0.1:8000/api/bouquets?min_price=1000&max_price=3000
http://127.0.0.1:8000/api/bouquets?sort_by=price&sort_order=asc
http://127.0.0.1:8000/api/bouquets?sort_by=price&sort_order=desc
http://127.0.0.1:8000/api/bouquets?sort_by=title&sort_order=asc
http://127.0.0.1:8000/api/bouquets?search=rose&category=1&min_price=1000&max_price=3000&sort_by=price&sort_order=desc
http://127.0.0.1:8000/api/bouquets?category=2&min_price=1000&max_price=3000&sort_by=price&sort_order=asc
http://127.0.0.1:8000/api/bouquets?search=zzzz-no-such-bouquet
```

The React Showcase page uses the same names in its own URL, for example http://localhost:5173/bouquets?category=2&sort_by=price&sort_order=desc.

## Postman

Import `docs/postman/petal-express.postman_collection.json` into Postman. It has 51 requests in 5 folders and uses these collection variables.

| Variable | Value |
| --- | --- |
| `base_url` | `http://127.0.0.1:8000/api` |
| `token` | Saved by the "Login as admin" test script |
| `member_token` | Saved by "Login as member" |
| `bouquet_id` | Saved by "Create (multipart with a photo)" |

Steps:

1. Start the API with `php artisan serve`.
2. Send "Login as admin" and "Login as member" first.
3. In "Create (multipart with a photo)", pick a photo for the `image` field.
4. Send the rest, or run the whole collection with the Postman Runner. Every request has a test that checks the status code.

The same requests run with curl in `docs/run-api-proof-finals-lab2.sh`. Its output, with each status code, is in `docs/progress-shots-finals-lab2/api-proof.txt`.

## Tests

```bash
cd petal-express
php artisan test
```

The tests use an in-memory SQLite database, so they never touch `database.sqlite`. All 85 pass. The output is in `docs/progress-shots-finals-lab2/php-artisan-test.txt`.

## Screenshots

`docs/progress-shots-finals-lab2/` has the React app screenshots. `docs/capture-progress-finals-lab2.cjs` takes them again.

| File | Shows |
| --- | --- |
| `01-read-showcase-list.png` | Public Showcase list |
| `02-read-admin-list.png` | Admin list with Edit and Delete |
| `03-create-form.png`, `04-create-saved.png` | Create form filled in, then the saved bouquet with a toast |
| `05-update-form.png`, `06-update-saved.png` | Edit form, then the saved change |
| `07-delete-confirm.png`, `08-delete-done.png` | Delete confirmation dialog, then the bouquet moved to Trash |
| `09-search.png` | Search `rose` |
| `10-filter-category.png` | Category filter |
| `11-filter-price.png` | Price range 1000 to 3000 |
| `12-sort-price-asc.png`, `13-sort-price-desc.png` | Sort by price, both directions |
| `14-combined.png` | Category, price range and sort together |
| `15-validation-form.png` | Empty create form with error messages |
| `16-validation-query.png` | Min price above max price, Laravel's 422 message |
| `17-empty-result.png` | Search with no match |
| `18-php-artisan-test.png` | `php artisan test` output |

### Screenshots still to take

Take these in Postman or Thunder Client after you import the collection. Show the URL, the status code and the JSON body in each.

1. Login as admin, with the token in the reply and the Tests tab passing.
2. GET all bouquets.
3. GET one bouquet, and the missing id that returns 404.
4. Search `rose`.
5. Filter category 2.
6. Price range 1000 to 3000.
7. Sort by price asc and sort by price desc.
8. Sort by title asc and sort by title desc.
9. Combined query (category, price range and sort).
10. Empty result.
11. Invalid sort_by and min price above max price, both 422.
12. Create without a token, 401.
13. Create with a photo, 201, showing the form-data body.
14. Update with `_method=PUT`, 200.
15. Delete, then the Trash list, Restore and Force delete.
16. The Collection Runner summary with every test passing.

## Make the submission zip

```bash
bash docs/build-zip-finals-lab2.sh
```

It writes `Acuesta_John_Constantine_Finals_LabActivity2.zip` in the repo root. The zip has both projects, this README, the screenshots and the Postman collection. It leaves out `vendor`, `node_modules`, `dist`, `.env`, the SQLite files, logs, sessions and uploaded photos. After you unzip it, follow the setup steps above from the top.
