# Petal Express React migration design

The full design (context, decisions, API contract, frontend map) lives in the
Context and Design sections of `docs/superpowers/plans/2026-11-30-react-migration.md`.
This file records the lab brief it answers and the user's decisions.

## Lab brief: Finals Lab Activity 2 (100 points)

Laravel RESTful API with React. CRUD, searching, filtering and sorting.

- Two separate projects. Laravel REST API on MySQL or SQLite. React app made with Vite (`npm create vite@latest crud-frontend -- --template react`).
- One entity with at least five meaningful attributes, not counting the key and timestamps.
- Endpoints: GET list, GET one, POST, PUT/PATCH, DELETE. JSON responses with proper status codes.
- Search by keyword with partial matching on at least one field (`?search=`).
- At least two filter conditions (for example `?category=`, `?min_price=&max_price=`).
- Sort by at least two fields, ascending and descending (`?sort_by=&sort_order=`).
- Search, filter and sort combined in one request.
- Queries run in Laravel with Eloquent (`where()`, `orWhere()`, `orderBy()`). Parameters validated or limited to allowed values. Invalid queries handled. Filtering only in React is not allowed.
- Test every endpoint and query in Postman or Thunder Client, including empty results.
- React: view, add, edit, delete with confirmation, success messages, validation errors. Use `useState`, `useEffect`, Axios or Fetch.
- React controls: search input, two or more filters, sort field, sort direction, reset. They send query parameters to Laravel and the list updates without a page reload.
- Client side and server side validation. Error handling and user feedback. Organized readable code.
- Submit a ZIP of both projects without `vendor`, `node_modules` or secrets. README with setup, database config, endpoints and query parameters. Screenshots of CRUD, search, filters, both sort directions, combined queries and Postman tests. Live demo explaining how React calls Laravel and how Laravel handles the query parameters.

Rubric: endpoints 15, database and Eloquent 10, React UI 15, CRUD integration 20, search/filter/sort 20, validation and errors 10, API testing and docs 5, code organization and demo 5.

## User decisions

- Move every Blade page to React so the site still looks and behaves like the Blade site. Delete Blade after parity passes.
- Query controls on both the public Showcase page and the admin Showcase page.
- Price becomes one whole number column. Laravel formats the peso label.
- Login uses Sanctum personal access tokens.
- Beginner coding style that matches the existing project.
- A 4 to 5 minute demo script pasted in chat after the build.
