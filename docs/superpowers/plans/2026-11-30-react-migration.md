# Petal Express: Blade to React + Laravel API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Implementers and task reviewers run as `pstack:poteto-agent` with `model: "sonnet"`, `effort: "medium"` (the user's words, overriding the `sonnet high` lines in pstack-models.md). Final whole-branch review: `model: "opus"`. First line of every kickoff: `Read /Users/jc/.claude/plugins/cache/cursor-plugins/pstack/0.15.48/skills/poteto-mode/worker.md before anything else.`

**Goal:** Replace every live Blade page in `petal-express` with a separate React (Vite) frontend that looks and behaves the same, backed by a Laravel JSON API that meets every Finals Lab Activity 2 requirement.

**Architecture:** `petal-express/` becomes a JSON API (Laravel 11, Eloquent, SQLite, Sanctum tokens). `crud-frontend/` is a new Vite React project holding all pages. React calls Laravel with Axios. Search, filter, sort and pagination all run in Eloquent.

**Tech Stack:** PHP 8.5, Laravel 11.56, Sanctum 4, Intervention Image 4, PHPUnit. React 19, react-router-dom 7, Axios, Vite, Tailwind 3.4.19 with @tailwindcss/forms 0.5.11 (same versions as Blade, so classes render the same).

**Spec:** the Context and Design sections below plus the lab brief in the chat. Step 0 saves both to `docs/superpowers/specs/2026-11-30-react-migration-design.md`, and this plan to `docs/superpowers/plans/2026-11-30-react-migration.md`.

---

## Context

Finals Lab Activity 2 asks for a Laravel REST API and a separate React app with CRUD, search, filter and sort. Instead of adding a small React demo beside the Blade site, the user wants the whole site moved to React so it still feels like the Blade site.

What the project has today: 40 web routes, 24 Blade pages, 2 layouts plus `site-layout`, 21 live components. Two roles (`admin`, `user`). `Post` (table `showcase_flowers`) is the entity with `title, body, price, image, category_id, user_id`, so it already passes the five attribute rule.

Facts that shape the design:

- `price` is text (`₱1,299`). Text cannot be price-sorted or range-filtered.
- The live database has a leftover `price_amount` column from a stashed attempt. Its migration is recorded as run, but the file is not on this branch. Rows 123 and 124 have `price_amount = 0` while `price` says ₱666 and ₱2,000, so it must not be trusted.
- Live prices go up to 9223372036854775807, above JavaScript's safe integer. JSON must send price as text.
- The current admin list deletes with no confirmation. The lab requires one.
- Two stashes (`stash@{0}`, `stash@{2}`) hold earlier lab attempts. They are unauthenticated and not a migration. **Do not apply, drop or edit any stash.** Reading with `git show` is fine.
- Nine components and `welcome.blade.php` are never rendered: `admin-page, admin-post-list-item, application-logo, bouquet-card, danger-button, modal, nav-link, responsive-nav-link, secondary-button`. They are deleted and not ported, because no page shows them.
- `.cursor/rules/laravel-docs-beginner.mdc` says "No React". The user's request replaces it. Task 10 updates it.

## Design

**User decisions (asked and answered):** query controls on both Showcase pages. One number price column. Sanctum tokens. Delete Blade once parity passes.

**Approaches considered for the frontend:**
1. Separate Vite SPA plus Sanctum token. **Chosen.** Two real projects, easy to explain, same token works in Postman.
2. Inertia. Rejected: React lives inside Laravel and there is no REST API, which fails the brief.
3. Separate SPA plus Sanctum cookies. Rejected: CSRF and domain setup is harder to explain and to test in Postman.

**Principles applied.** Redesign from first principles: Laravel has no pages at the end, so `web.php`, Blade, sessions redirects, Breeze, Alpine and Laravel's own Vite go away instead of sitting beside the API. Price becomes one column. Experience first: URLs, titles, toasts, hover and Escape behavior are part of "same". Exhaust the design space: the only new UI is the query bar, so Task 5 builds 2 static variants, compares screenshots on both pages, and keeps one.

### API contract

Base URL `http://127.0.0.1:8000/api`. Every response is JSON, even if the client sends no `Accept` header.

| Method | Path | Access | Success |
| --- | --- | --- | --- |
| GET | `/bouquets` | public | 200 paginated |
| GET | `/bouquets/{post}` | public | 200 `{data}` |
| POST | `/bouquets` | admin | 201 `{message,data}` |
| PUT, PATCH | `/bouquets/{post}` | admin | 200 `{message,data}` |
| DELETE | `/bouquets/{post}` | admin | 200 `{message}` soft delete |
| GET | `/bouquets/trash` | admin | 200 paginated |
| PATCH | `/bouquets/{post}/restore` | admin | 200 `{message,data}` |
| DELETE | `/bouquets/{post}/force` | admin | 200 `{message}`, 409 if not trashed |
| GET | `/categories` | public | 200 `{data:[{id,name,posts_count}]}` by name |
| POST | `/contact` | public | 200 `{message}` |
| POST | `/custom-orders` | role user | 200 `{message}` |
| POST | `/register` `/login` | public | 201 / 200 `{token,user}` |
| POST | `/logout` | login | 200 |
| GET | `/user` | login | 200 `{data}` |
| PATCH | `/profile` | login | 200 `{message,data}` |
| PUT | `/password` | login | 200 |
| POST | `/forgot-password` `/reset-password` | public | 200 |
| POST | `/confirm-password` | login | 200 |
| POST | `/email/verification-notification` | login | 200 |
| GET | `/verify-email/{id}/{hash}` | login + signed | 200 |

Errors: 401 no token, 403 wrong role (`You do not have access to this page.`), 404 `{message:"Record not found."}`, 409, 413, 422 `{message,errors}`, 429.

Query parameters on `GET /bouquets` (`GET /bouquets/trash` takes only `page`):

| Param | Rule |
| --- | --- |
| `search` | nullable string max 100. Partial match on `title` or `body` |
| `category` | nullable integer, exists in categories |
| `min_price` `max_price` | nullable, `digits_between:1,16`. `max_price` must be at least `min_price` when both are sent |
| `sort_by` | `title`, `price` or `created_at` |
| `sort_order` | `asc` or `desc` |
| `per_page` | `6`, `9` or `10`, default 9 |
| `page` | integer min 1 |

No `sort_by` means newest first (`orderByDesc('id')`, as today). With `sort_by`, add `id` desc as the tie breaker. `sort_order` defaults to `asc`. Invalid values return 422.

`BouquetResource` keys: `id, title, body, price, price_label, category_id, category, image, image_url, gallery_image_url, added_by, created_at, deleted_at, deleted_human`. `price` is digit text (`"1299"`), `price_label` is `"₱1,299"`, `category` and `added_by` are a name or null, `image` is the stored path or null, URLs are absolute (`url()`/`asset()`). Pagination uses Laravel's default `data`, `links`, `meta`. React's pager draws from `meta.links`.

`UserResource` keys: `id, name, email, role, email_verified`.

### Frontend map (`crud-frontend/src`)

| Path | Holds |
| --- | --- |
| `main.jsx`, `App.jsx`, `index.css` | entry, all routes, Tailwind base |
| `api/axios.js`, `api/bouquets.js`, `api/auth.js`, `api/site.js` | Axios instance and one function per endpoint |
| `context/AuthContext.jsx`, `context/FlashContext.jsx` | logged in user, toast |
| `hooks/useBouquetList.js` | list loading shared by both Showcase pages |
| `layouts/` | `SiteLayout`, `AppLayout`, `GuestLayout`, `Navigation` |
| `components/` | one file per live Blade component, PascalCase, plus `QueryBar`, `ConfirmDialog`, `RequireAuth`, `GuestOnly`, `ScrollToTop`, `BouquetForm` |
| `pages/site` `pages/auth` `pages/member` `pages/profile` `pages/admin` `pages/errors` | one file per Blade page |

React routes are the same paths as Blade: `/ /about /services /bouquets /bouquets/:id /contact /login /register /forgot-password /reset-password/:token /verify-email /verify-email/:id/:hash /confirm-password /dashboard /orders /favorites /account /profile /posts/submit /posts/:id /admin/posts /admin/posts/create /admin/posts/trash /admin/posts/:id/edit`.

## Global Constraints

- Work on branch `finallabact2`. Local commits only. **No push, no merge, no stash changes.** End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Never overwrite or reseed `petal-express/database/database.sqlite`. Task 1 backs it up. Only `php artisan migrate` touches it. Browser checks and screenshots use copies.
- Never print or commit `.env` values. `.env.example` has empty secrets.
- Beginner style, matching the project: short lowercase comments that say why, thin controllers, small methods, friendly validation messages, `Post::query()->...` chains, no repositories, services, DTOs, TypeScript, Redux or React Query. PHP keeps Pint spacing. JS uses 4 spaces, single quotes, semicolons, function components, `useState`/`useEffect`, async/await.
- Port class strings and copy exactly. Do not restyle. `class` becomes `className`, Alpine becomes state, `route()` becomes `<Link>`.
- Keep HTML `required`, `maxLength`, `pattern`, `autoComplete` and autofocus attributes from Blade.
- Laravel does all searching, filtering, sorting. React never filters or sorts a loaded array.
- Never add the `LAB-A1-VERIFY-27` marker or any hidden marker to code or docs.
- Dependencies allowed. Laravel: `laravel/sanctum`. React: `axios`, `react-router-dom`, `tailwindcss@3.4.19`, `@tailwindcss/forms@0.5.11`, `autoprefixer`, `postcss`, dev `playwright`. Nothing else.
- Planned temporary breakage: Blade pages may stop working from Task 2 until Task 9 deletes them. No compatibility code for them.

## Review Focus

1. Slow first search reply arrives after a newer one. The newer result must stay on screen. Test: Task 5 `check-react`.
2. Admin deletes the only row on the last page. The list must go back one page, not show empty. Test: Task 8.
3. Token expired or deleted while a form is open. User lands on `/login`, then returns to that page after login. A dead API must not log anyone out. Test: Task 5.
4. 16 to 19 digit prices. Must display and edit exactly, with no rounding. Test: Tasks 2 and 8.
5. Search term matched by `orWhere` while a category is also set. The category must still apply. Test: Task 3.

---

### Task 0: Save spec and plan

- [ ] Save the spec and this plan at the paths in the header. Run the subagent skill's `scripts/sdd-workspace` and start its ledger. Commit `docs: plan react migration`.

### Task 1: Baseline and backup (blocking)

**Files:** Create `docs/capture-parity-finals-lab2.cjs`, `docs/compare-parity-finals-lab2.py`, `docs/parity-finals-lab2/blade/*.png`. **Produces:** `node docs/capture-parity-finals-lab2.cjs <baseUrl> <outDir>` and `python3 docs/compare-parity-finals-lab2.py <bladeDir> <reactDir>` (exit 1 on any failed pair).

- [ ] Copy the database to `database/database.sqlite.before-react` (already git ignored) and compare with `cmp`. Expected: no output.
- [ ] Run `php artisan test`. Record the pass count. Stop and report if anything fails before changes.
- [ ] Write the capture script. Playwright is required from `petal-express/node_modules` if present, else `crud-frontend/node_modules`. Viewports 1280x900 and 390x844, full page. Replace every `images.unsplash.com` response with one fixed image. Wait for fonts and images. Mask "Deleted ... ago" text. Remove `[data-lab-new]` elements before each shot.
- [ ] States: every page as guest, `test@test.com` or `admin@test.com` (seeded test logins). Showcase pages 1, 2 and `?category=2`. Plus mobile menu open (both navs), user dropdown open, FAQ open, photo preview open, trash delete dialog open, login error, contact success toast, profile "Saved.", 403 page, 404 page, empty trash. Run on a scratch copy of the database with `SESSION_DRIVER=cookie`.
- [ ] Write the compare script with Pillow. Sizes must match. A pixel differs if any channel is off by more than 8. Pass means 0 differing pixels.
- [ ] Capture Blade twice and compare the two runs. Expected: every pair passes, which proves the check is stable. Commit.

### Task 2: One number price column

**Files:** Create `database/migrations/2026_11_30_120000_make_price_a_number_on_showcase_flowers_table.php`, `app/Http/Resources/BouquetResource.php`, `tests/Feature/BouquetPriceTest.php`. Modify `app/Models/Post.php`, `app/Http/Requests/PostRequest.php`, `database/factories/PostFactory.php`, `database/seeders/DatabaseSeeder.php`. **Produces:** `Post::priceLabel(): string`, `BouquetResource`.

- [ ] Failing tests: `test_price_is_saved_as_a_number` (`'1500'` gives database value 1500, label `₱1,500`), `test_big_price_stays_exact` (`9223372036854775807` gives resource `price === '9223372036854775807'`, label `₱9,223,372,036,854,775,807`), `test_migration_converts_old_text_prices` (roll this migration back, insert `₱1,299` and `₱0`, migrate, expect 1299 and 0; repeat with a `price_amount` column holding a wrong 0, expect price from the text).
- [ ] Migration `up()`: add `price_number` unsignedBigInteger default 0, fill from digits of text `price`, drop `price`, drop `price_amount` if `Schema::hasColumn`, rename to `price`. `down()` rebuilds the text. Never read `price_amount`.
- [ ] `Post`: cast `price` integer, add `priceLabel()`, remove `priceForInput()`. `PostRequest`: remove the `validated()` override, keep the 16 digit rule and messages. Seeder and factory use plain numbers.
- [ ] Run the new tests. Expected: PASS. Run `php artisan migrate` on a scratch copy first, check 109 rows, 3 trashed, and that every price label equals the old text. Then run it on the live database and repeat the checks. Commit.

### Task 3: Bouquets and categories API

**Files:** Create via artisan `app/Http/Controllers/Api/BouquetController.php`, `Api/CategoryController.php`, `app/Http/Requests/BouquetIndexRequest.php`, `tests/Feature/BouquetApiTest.php`, `routes/api.php`, `config/cors.php`, `config/sanctum.php`, tokens migration. Modify `bootstrap/app.php`, `app/Models/User.php` (`HasApiTokens`), `config/app.php` (`frontend_url`, default `http://localhost:5173`). Rewrite for the API: `AdminPostImageTest`, `LabActFourInterventionTest`, `LabActThreeTest`, `RolePostAccessTest`. Delete `AdminPostController`, `PageController`, `MemberController`, `UserPostController`.

- [ ] `php artisan install:api --without-migration-prompt`, then migrate. `bootstrap/app.php`: JSON errors for `api/*` (`shouldRenderJsonWhen`), `redirectGuestsTo(fn () => null)`, 404 message `Record not found.`.
- [ ] CORS: `api/*`, origins `http://localhost:5173` and `http://127.0.0.1:5173`, no credentials.
- [ ] Failing tests in `BouquetApiTest`: list shape and `meta`; show 200; missing id 404 JSON; no token without `Accept` header gives 401 JSON; member gives 403; store 201; PUT 200; PATCH 200; delete 200 and soft deleted; `trash` is not read as an id; restore; force on live row 409; `search=unri` finds Sunrise; search in body; search plus category never returns another category; category alone; min, max, both; `min_price > max_price` 422; bad `category`, `sort_by`, `sort_order`, `per_page`, `page` 422; title asc and desc; price 900 sorts before 1500 before 12000 and reverse; search + category + price range + sort together; no match gives 200 with `data: []`; a page past the end gives 200 with `data: []`.
- [ ] `BouquetController`: `index(BouquetIndexRequest)`, `show(Post)`, `store(PostRequest)`, `update(PostRequest, Post)`, `destroy(Post)`, `trash()`, `restore(Post)`, `forceDelete(Post)`, private `saveWatermarkedImage(UploadedFile): string` moved over unchanged with its update cleanup. Wrap the two search conditions in one `where(function ...)`. Use `when()`, `where()`, `orWhere()`, `orderBy()`, with an allowed sort column list. Keep existing success messages.
- [ ] Register `trash` before `{post}`, and `whereNumber('post')`. Restore and force use `withTrashed()`. Admin routes use `['auth:sanctum', 'role:admin']`.
- [ ] Convert the four old test files. Keep every assertion about behavior (image replace, kept photo, 3 MB messages, watermark, trash, roles, 100 seeded rows). Run the Feature folder except Auth and Profile. Expected: PASS. Commit.

### Task 4: Auth, profile and form APIs

**Files:** Modify `app/Http/Controllers/Auth/*` (remove `create`/`show` views, return JSON), `LoginRequest`, `ProfileController`, `ContactController`, `AppServiceProvider`, `routes/api.php`. Create `Api/CustomOrderController.php`, `app/Http/Resources/UserResource.php`. Delete `EmailVerificationPromptController`, `routes/auth.php`. Empty `routes/web.php` to `GET /` returning `{"message":"Petal Express API"}`. Rewrite `tests/Feature/Auth/*`, `ProfileTest`, `ExampleTest`.

- [ ] Convert tests first. Cover: login returns token and user; wrong password 422 on `email` with no token; sixth try is throttled; register returns `role: "user"` (call `refresh()` after create); logout deletes only the current token and that token then gets 401; `/user` 401 and 200; profile update, duplicate email 422; password update with wrong current password 422; reset link and reset; verification link; contact 422 and 200 with no insert; custom order member 200, admin 403, no insert.
- [ ] `LoginRequest::authenticate(): User` finds the user and uses `Hash::check`, keeping the throttle code. Token expiry: none when `remember` is true, otherwise one day. Password rule becomes `current_password:sanctum`. Resetting a password deletes that user's tokens.
- [ ] `ResetPassword::createUrlUsing` and `VerifyEmail::createUrlUsing` point at `config('app.frontend_url')`, passing the signed query through.
- [ ] `php artisan test`. Expected: all PASS. `php artisan route:list --path=api` matches the contract. Commit.

### Task 5: React project, layouts and shared parts

**Files:** `crud-frontend/` setup and everything outside `src/pages/{site,auth,member,profile,admin}`, with stub pages there so all routes resolve. Create `docs/check-react-finals-lab2.cjs`.

**Produces:**
- `useAuth()` gives `{ user, loading, login(form), register(form), logout(), refreshUser() }`. `useFlash()` gives `{ showFlash(kind, text) }`, kind `success` or `error`.
- `useBouquetList(perPage)` gives `{ bouquets, meta, categories, query, loading, errors, setQuery(changes), resetQuery(), reload() }`. `query` lives in the page URL, so refresh and the Back button keep it.
- `<QueryBar query categories errors onChange onReset />`, `<Pagination meta onPage />`, `<ConfirmDialog open title text confirmLabel onConfirm onClose />`, `<ShowcaseListItem href title image meta subline />`, `<PhotoPreview>` with `<PhotoThumb>`, `<RequireAuth role>`, `<GuestOnly>`.
- API functions `fetchBouquets(params) fetchBouquet(id) createBouquet(formData) updateBouquet(id, formData) deleteBouquet(id) fetchTrash(page) restoreBouquet(id) forceDeleteBouquet(id) fetchCategories() sendContact(form) sendCustomOrder(form)` and one per auth endpoint. `updateBouquet` posts with `_method=PUT`, because PHP cannot read files from a real PUT. `apiErrors(error)` gives `{ field: [messages] }`.

- [ ] `npm create vite@latest crud-frontend -- --template react`. Remove template art and CSS. Dev server `127.0.0.1:5173`, `strictPort`. Copy Tailwind config and `app.css`, with content paths `index.html` and `src/**/*.jsx`. Same Google Fonts links. Copy `images/bouquets/01.jpg` into `public/`. `.env.example` has `VITE_API_URL=http://127.0.0.1:8000/api`; ignore `.env`.
- [ ] Port layouts and the live components. Body classes move to each layout's outer div. Titles match Blade (`Home | Petal Express`, else `Petal Express`). Scroll to top on page change.
- [ ] Auth: token and user in `localStorage` so the nav does not flicker. 401 clears them and redirects with the return path. Network errors never log out. 403 and 404 pages copy Laravel's minimal error layout.
- [ ] Toast: 4 seconds, 300 ms fade, same text, stays through a page change. Validation failure shows `Please fix the highlighted fields.`
- [ ] `QueryBar` gets `data-lab-new`: search (400 ms delay), category, min and max price, sort field, direction, Reset. Visible labels, existing input and pill styles only, stacks on mobile. Build two static variants, compare at both viewports on both pages, keep one, note why in the ledger. Public page keeps its category pills, and pills and dropdown share the same `category` query value.
- [ ] `useBouquetList` ignores stale replies, keeps old rows while loading, resets to page 1 on any query change, and shows 422 messages in the bar.
- [ ] `check-react` (Playwright against a scratch database): stale reply test with a delayed first response, 401 return path, API down keeps the user logged in, protected and guest redirects. Expected: PASS. `npm run build` passes. Commit.

### Tasks 6, 7, 8: Pages (run in parallel)

Each worker owns only its folders, adds checks in its own `docs/check-react-finals-lab2/<name>.cjs`, and does not commit. The coordinator reviews and commits one at a time. Shared component bugs are reported to the coordinator, not edited. Read the matching Blade file and port it line by line.

**Task 6, `pages/site`:** home (`per_page=6`, count from `meta.total`), about, services, bouquets index with `QueryBar`, bouquet show, contact.
- [ ] Checks: search, category, price range, both sort fields both ways, combined, empty result, Reset, browser Back, refresh keeps the query, 404 bouquet, contact error and success.

**Task 7, `pages/auth`, `pages/member`, `pages/profile`:** login, register, forgot, reset, verify, confirm, dashboard redirect, orders, favorites, account, profile, `posts/submit`, `posts/:id` (uses `gallery_image_url`, as Blade does).
- [ ] Checks: login for both roles lands correctly, wrong password, remember me, register, logout from all three places, profile saved, password errors, admin gets 403 on `/posts/submit`, member gets 403 on `/admin/posts`, forgot password message.

**Task 8, `pages/admin`:** index with `QueryBar`, create and edit through `BouquetForm`, trash.
- [ ] `BouquetForm` client checks before sending: name and description not blank, price `^\d{1,16}$`, category picked, photo JPG/PNG/WebP and at most 3 MB, using the same messages as `PostRequest`. Laravel errors show under the same fields. 413 shows `The photo must be 3 MB or smaller.` Disable the button while saving.
- [ ] Delete on the index opens `ConfirmDialog` (`Move this bouquet to Trash?`). Trash keeps its existing dialog text. Lists reload after each change.
- [ ] Checks: create JPG, edit without a photo keeps the photo, edit with a photo, big price stays exact, server 422 shown, cancel delete, confirm delete, restore, force delete, last row on last page goes back one page, all query controls, oversize photo.

### Task 9: Parity, then delete Blade

- [ ] Serve Laravel and React on a scratch database. Capture React, compare with the Blade folder. Expected: 0 failed pairs. Fix in React only. Never edit the baseline or loosen the tolerance. Any difference that cannot reach 0 is listed with its image and cause, never hidden.
- [ ] Check what screenshots miss: hover, focus, dropdown fade, Escape closes dialogs, keyboard use, no console errors.
- [ ] Only after parity passes: delete `resources/views`, `resources/js`, `resources/css`, `app/View`, Laravel's `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `package.json`, `package-lock.json`, unused `public/build`. Remove `laravel/breeze` and the Vite part of composer's `dev` script. Keep `public/images` and `public/storage`. Old `docs/capture-*` scripts for earlier labs stay as history and no longer run, since their Blade pages are gone.
- [ ] `grep -rnE "view\(|@vite|x-app-layout|alpine" petal-express/{app,routes,config,resources}` finds nothing that uses removed code. `php artisan test`, `npm run build`, all `check-react` scripts. Expected: PASS. Commit.

### Task 10: Documentation and submission files

- [ ] Root `README.md` (setup for both projects, SQLite config, seeded test logins, endpoint table, query parameter table), `petal-express/.env.example`, `docs/postman/petal-express.postman_collection.json` (login saves the token, every CRUD call, search, each filter, both sorts both ways, combined, invalid, empty), `docs/README.md`. Replace the "No React" lines in `.cursor/rules/laravel-docs-beginner.mdc` and progress notes, leaving the rest alone.
- [ ] Capture screenshots into `docs/progress-shots-finals-lab2/`: create, read, update, delete with confirmation, search, category filter, price filter, asc, desc, combined, validation, empty result, `php artisan test`.
- [ ] Run the Postman requests as curl and save status codes as proof. **The user must take the Postman or Thunder Client screenshots.** The README lists which ones.
- [ ] `docs/build-zip-finals-lab2.sh` zips `petal-express`, `crud-frontend`, README and screenshots, without `vendor`, `node_modules`, `.env`, `*.sqlite*`, logs, sessions or `.DS_Store`. Build it, list it, and check none are inside. Then unzip in scratch, follow the README from zero, and confirm both projects run. Commit.

### Task 11: Final review, script and handoff

- [ ] Opus whole-branch review against the lab checklist below. Fix findings, rerun everything.
- [ ] Paste the demo script **in chat**, 4 to 5 minutes (600 to 720 words), first person, passed through pstack unslop. Order: intro; what the app was; the two project folders; migration and price change; `routes/api.php`; `BouquetController` and how one search request becomes Eloquent; Sanctum token; React folders and how one Blade file became one JSX file; `useState`, `useEffect`, Axios; live CRUD with validation and delete confirmation; live search, filter, sort, combined, with the Network tab open; what was deleted; closing. Each part names the real file and the line to show. Write it from the finished code, not from this plan.
- [ ] Final report: what changed, measured results, anything not at zero, Postman screenshots still owed, and that nothing was pushed.

## Verification against the rubric

| Rubric | Proof |
| --- | --- |
| REST endpoints 15 | Task 3 and 4 tests, Postman collection |
| Database and Eloquent 10 | Task 2 migration and tests |
| React UI 15 | Task 9 parity result |
| CRUD integration 20 | Task 8 checks |
| Search, filter, sort 20 | Task 3 tests, Task 6 and 8 checks, Network tab |
| Validation and errors 10 | Task 3, 4, 5, 8 |
| Testing and docs 5 | Task 10 |
| Organization and demo 5 | Task 11 |
