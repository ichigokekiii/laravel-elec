# crud-frontend

The Petal Express site as a React (Vite) app. It talks to the Laravel API in `../petal-express`.

```bash
cp .env.example .env      # VITE_API_URL=http://127.0.0.1:8000/api
npm install
npm run dev               # http://127.0.0.1:5173
```

Run the API next to it: `cd ../petal-express && php artisan serve`.

Browser checks for the shared parts: `node ../docs/check-react-finals-lab2.cjs` from this folder's parent.
