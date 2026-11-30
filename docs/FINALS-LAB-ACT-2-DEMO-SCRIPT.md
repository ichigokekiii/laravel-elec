# Finals Lab Activity 2 demo script (about 4.5 minutes)

## 1. Intro (0:00)
Good day. I'm John Constantine Acuesta, and this is my Finals Lab Activity 2, Petal Express. Before this lab, Petal Express was one Laravel app with Blade pages. For this lab I split it into two projects. Laravel is now only a REST API. Every page is now a React app made with Vite. The goal was for the site to look and feel exactly like the Blade version, so you should not notice the change.

## 2. The two projects (0:25)
**Show:** the repo root.
These are the two folders. `petal-express` is the Laravel API. `crud-frontend` is the React app. They run on two ports. Laravel runs on 8000 and React runs on 5173.

## 3. Database and Eloquent (0:40)
**Show:** the price migration in `database/migrations`, then `app/Models/Post.php`.
My entity is the bouquet, stored in the `showcase_flowers` table. It has a title, body, price, image and category, plus the user who added it. Before, price was saved as text like "₱1,299". You can't sort text by value, so this migration changes price into a real number. It copies the digits from every old row, then renames the new column to price. In the model, `priceLabel()` adds the peso sign and the commas back for display.

## 4. Routes (1:10)
**Show:** `routes/api.php`.
All routes live in `routes/api.php`, so Laravel adds `/api` in front. Anyone can GET the bouquet list and one bouquet. POST, PUT, DELETE, trash, restore and force delete sit in a group with `auth:sanctum` and `role:admin`. A member who tries them gets 403, and a guest gets 401. Every reply is JSON.

## 5. Search, filter and sort (1:35)
**Show:** `BouquetIndexRequest.php`, then `BouquetController@index`.
This request class checks the query parameters first. `sort_by` must be title, price or created_at. `sort_order` must be asc or desc. Max price must be at least min price. A bad value returns 422 with a message.

The controller builds one Eloquent query. For search, I use `where` on the title and `orWhere` on the body, with a percent sign on both sides for partial matches. I wrap the two in one closure, so the OR can never skip the other filters. Then `when()` adds the category filter and the min and max price filters only when they are sent. Last, `orderBy` sorts by the chosen column, and `paginate` returns the page. So all the searching, filtering and sorting happens in the database, not in React.

## 6. Login token (2:20)
**Show:** `AuthenticatedSessionController.php`.
Login uses Laravel Sanctum. When the password is right, `createToken` makes a token and sends it back. React saves it and sends it on every request.

## 7. React side (2:35)
**Show:** the `crud-frontend/src` folders, then `api/axios.js`.
In React, `api` holds the Axios calls, `pages` holds one file for each old Blade page, and `components` holds shared parts. In `axios.js` I make one Axios instance with the API address. An interceptor adds the `Authorization: Bearer` token to every request.

**Show:** old `bouquets-index.blade.php` beside `BouquetsIndex.jsx`.
Here is one Blade page beside its React page. I copied the class names as they were. `class` became `className`, `@foreach` became `.map()`, and `route()` became a `Link`.

**Show:** `hooks/useBouquetList.js`.
This hook uses `useState` for the list and `useEffect` to call the API whenever the search, filters or sort change. It also ignores an old reply that comes back late.

## 8. Live CRUD (3:15)
**Show:** log in as admin, open Showcase, Add bouquet.
I submit the form empty first. React checks it before sending and shows the same messages as Laravel. Now I fill it in with a photo and save. The success message shows and the new bouquet is in the list. I click Edit, change the price and save. Then I click Delete. A confirmation asks first, and the bouquet moves to Trash, where I can restore it.

## 9. Live search, filter and sort (3:50)
**Show:** the browser Network tab while using the query bar.
I type "garden" in the search box, pick a category, set a price range, and sort by price ascending, then descending. Watch the Network tab. Each change sends a request like `/api/bouquets?search=garden&category=3&sort_by=price&sort_order=asc`, and the list updates without a page refresh. Reset clears everything.

## 10. Testing and close (4:20)
**Show:** the `php artisan test` output and the Postman collection.
I tested every endpoint in Postman, including bad queries and empty results. The Laravel tests also pass, 86 of them. I also compared 79 screenshots of the old Blade pages against the React pages, and all of them match.

That is Petal Express as a Laravel API with a React frontend. Thank you.
