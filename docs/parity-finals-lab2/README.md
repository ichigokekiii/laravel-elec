# Parity screenshots (Finals Lab Activity 2)

`blade/` holds the Blade site as it looked before the React move. The React app must match it pixel for pixel. `react/` holds the React shots that matched all 79 with 0 differing pixels, just before the Blade pages were deleted.

The Blade pages, Laravel's Vite and `petal-express/node_modules` are gone now, so `blade/` cannot be captured again. Keep it as is. The capture script loads Playwright from `crud-frontend/node_modules`. The steps below are how `blade/` was made.

## Capture

Serve the app on scratch copies of the database, never the live one. The alt copy has no trashed rows and an unverified `test@test.com`, for the empty trash and verify email states.

```bash
S=.superpowers/sdd/2026-11-30-react-migration   # holds parity-base.sqlite and parity-alt.sqlite
cd petal-express && npm run build
DB_DATABASE=$PWD/../$S/parity-base.sqlite SESSION_DRIVER=cookie CACHE_STORE=array \
    php artisan serve --no-reload --host=127.0.0.1 --port=8000 &
DB_DATABASE=$PWD/../$S/parity-alt.sqlite SESSION_DRIVER=cookie CACHE_STORE=array \
    php artisan serve --no-reload --host=127.0.0.1 --port=8001 &
cd ..
node docs/capture-parity-finals-lab2.cjs http://127.0.0.1:8000 docs/parity-finals-lab2/blade http://127.0.0.1:8001
```

`--no-reload` matters. Without it `artisan serve` drops the `DB_DATABASE` override and the server uses the live database.

The third argument is optional. Without it the two alt states are skipped, and compare then fails on their 4 missing files.

To rebuild the alt copy: copy `parity-base.sqlite` to `parity-alt.sqlite`, then run on the copy only:

```bash
sqlite3 parity-alt.sqlite "DELETE FROM showcase_flowers WHERE deleted_at IS NOT NULL; UPDATE users SET email_verified_at = NULL WHERE email = 'test@test.com';"
```

For React, point the script at the React app instead: `node docs/capture-parity-finals-lab2.cjs <reactUrl> docs/parity-finals-lab2/react [<reactAltUrl>]`. It logs in through the form at `/login` (inputs `#email` and `#password`, button "Log in") and finds clicks by visible text or role, so the same script runs on both.

## Compare

```bash
python3 docs/compare-parity-finals-lab2.py docs/parity-finals-lab2/blade docs/parity-finals-lab2/react
```

Files pair by name. Sizes must match. A pixel differs when any channel is off by more than 8. A pair passes with 0 differing pixels. The script exits 1 when any pair fails or a file has no partner.

## What the capture holds still

- Every `images.unsplash.com` image is replaced with `petal-express/public/images/bouquets/01.jpg`.
- It waits for fonts and every image, and turns off CSS animations, transitions and the text caret.
- "Deleted ... ago" text is painted magenta.
- `[data-lab-new]` elements are removed before each shot.
- Toast states keep long `setTimeout` timers (1 second or more) from firing, so the toast is still on screen.
- Each shot runs in a fresh browser context, scrolled to the top, mouse at the corner.

## States

Each state is shot at desktop (1280x900) and mobile (390x844), full page, unless it says otherwise. Files are named `<state>--desktop.png` and `<state>--mobile.png`. The list lives in `STATES` at the top of the capture script.

| State | Page | As |
| --- | --- | --- |
| `home` `about` `services` `contact` | public pages | guest |
| `bouquets` `bouquets-page-2` `bouquets-category-2` `bouquet-show` | Showcase list, page 2, category 2, bouquet 118 | guest |
| `login` `register` `forgot-password` `reset-password` | auth forms | guest |
| `not-found` | `/bouquets/999999` | guest |
| `home-member` `bouquets-member` | public pages while logged in | member |
| `orders` `favorites` `account` `profile` `confirm-password` | member pages | member |
| `posts-submit` `posts-show` | custom order form, post 118 | member |
| `forbidden` | `/admin/posts` (403) | member |
| `verify-email` | verify email notice (alt server) | member |
| `admin-orders` `admin-profile` | shared pages | admin |
| `admin-posts` `admin-posts-page-2` `admin-posts-create` `admin-posts-edit` `admin-posts-trash` | admin Showcase | admin |
| `admin-posts-trash-empty` | trash with no rows (alt server) | admin |
| `site-menu-open` | public nav menu open, mobile only | guest |
| `app-menu-open` | app nav menu open, mobile only | member |
| `user-dropdown-open` | user dropdown open, desktop only | member |
| `about-faq-open` | first FAQ opened | guest |
| `admin-photo-preview` | first photo preview opened | admin |
| `admin-trash-delete-dialog` | first Delete in trash clicked | admin |
| `login-error` | wrong password submitted | guest |
| `contact-success` | contact form sent, toast showing | guest |
| `profile-saved` | profile saved, "Saved." showing | member |

Member is `test@test.com`, admin is `admin@test.com`.
