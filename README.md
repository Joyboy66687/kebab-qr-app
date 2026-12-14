# Kebab Club — QR pre-orders

Mobile-first demo MVP for QR-based ordering, counter payment, and a live kitchen board.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The kitchen is at `/kitchen` and the owner panel is at `/admin` (demo PIN: `1234`).

## Demo behavior

- On the first API request, the server creates `data/db.json` with the demo menu and two sample orders (#101 and #102).
- Orders, menu edits, and customer reviews/complaints are stored on the server in `data/db.json`. The menu and order screens poll the API every two seconds.
- Admin and kitchen actions require a PIN. The default is `1234`; configure `ADMIN_PIN` and optionally `KITCHEN_PIN` in the server environment before exposing the app publicly.
- Configure the Google Maps review link in `/admin` → Reviews and complaints. High ratings receive a unique promo code saved with the feedback; staff can verify it in the same admin tab.
- The JSON file store is intended for a single Node.js server process with persistent local disk. It is not suitable for serverless deployments, multiple server instances, or production payment/order guarantees; use a shared database such as Supabase for those deployments.
- Set `KEBAB_DB_PATH` to use a different JSON file; by default the database is `data/db.json`.
- QR cards use the current site origin, so generate/print them after opening the app at the intended host.

## Routes

- `/` and `/?table=3` — customer menu and order status
- `/kitchen` — kitchen kanban, order workflow, shift totals
- `/admin` — menu editor, Google Maps link, reviews/complaints, and printable table/counter QR cards

Default language is Polish. The header language selector supports PL, EN, UK, and RU.

## API

- `GET/POST /api/orders` — list and create orders; order numbers are assigned on the server.
- `PATCH/DELETE /api/orders/[id]` — kitchen status updates and cancellation (requires the kitchen PIN).
- `GET/POST /api/menu` — read the menu and update it (menu updates require the admin PIN).
- `GET/POST /api/reviews` — save customer feedback; listing requires the admin PIN.
- `GET/POST /api/settings` — read settings and update the Google Maps URL (admin PIN required to update).
