# OrderWise — web

Role-based web dashboards for OrderWise (FYP, FAST-NUCES Karachi, 2026–27). The
API lives in [`OrderWise-Backend`](https://github.com/sameerzuberi991/OrderWise-Backend).

> **Status:** React + Vite in **TypeScript** (strict). Every page uses the FastAPI
> backend. Retailers order in the app's own **Chat** (a WebSocket to the backend) since
> 1 Dec 2026; WhatsApp is no longer the channel.

## Team plans

Per-member plans for this repo (phases, order, and who does what, from the
approved proposal):

- [Unaiza](plans/unaiza.plan.md): WhatsApp / NLU Lead
- [Sameer](plans/sameer.plan.md): Apps & Reconciliation Lead
- [Faizan](plans/faizan.plan.md): Core Engine Lead

## Setup

```bash
npm install
cp .env.example .env      # VITE_API_URL
npm run dev               # http://localhost:5173
```

| Script | What |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run build` | Typecheck, then build a static site into `dist/` |
| `npm run preview` | Serve the built site locally |

Demo logins (one per role) are created by the backend seed; see the
`OrderWise-Backend` README. Sign in with a phone number and PIN.

## The backend

The app talks to one server, the FastAPI backend, through `api()` in `src/api.ts`.

| Client | Env var | Default | Used for |
|---|---|---|---|
| `api()` | `VITE_API_URL` | `http://localhost:8000` | Every request. Sends the bearer token; a 401 ends the session. |

The chat (`src/chat.ts`) opens a WebSocket to the same server: `VITE_API_URL` with
`http` replaced by `ws` (`https` by `wss`), path `/messages/ws`. The Node prototype
(`VITE_LEGACY_API_URL`, port 3001) is no longer used.

Types that mirror the backend contracts (`User`, `Intent`, `Decision`,
`DecisionTrace`, ...) are in `src/types.ts`.

## Routes

| Route | Who | What |
|---|---|---|
| `/login` | public | Phone number + PIN sign-in |
| `/` | signed in | Redirects to the user's role home |
| `/retailer` | retailer | Dashboard: orders with one-tap reorder, khata balance and statement, offers, reorder suggestions |
| `/retailer/chat` | retailer | Order by chat: type an order in English, Urdu or Roman Urdu, get a priced quote, confirm with *haan*. Replies are pushed live; the history reloads on reconnect |
| `/retailer/invoices` | retailer | Reconcile an invoice: upload a photo or enter the lines by hand; past invoices |
| `/retailer/invoices/:id` | retailer | One invoice: reading progress, then matched and flagged lines with explanations |
| `/distributor` | distributor | Incoming orders grouped by area, fulfil action, stock sidebar (FastAPI) |
| `/distributor/inventory` | distributor | Stock room: add items (with pieces per carton), edit price/stock/due date, remove expired (FastAPI) |
| `/distributor/retailers` | distributor | Khata: every shop's balance, and recording a payment received (FastAPI `/retailers`) |
| `/distributor/insights` | distributor | Demand: orders and value this week, orders per day, top products (FastAPI `/analytics`) |
| `/distributor/traces` | distributor | Trace explorer: every engine and invoice-check decision, filtered by kind, decision, shop and day; one opens with its inputs, rules fired, outcome, explanation, model and prompt version (FastAPI `/traces`) |
| `/distributor/dev/chat` | distributor | Chat simulator and the demo backup: runs the real agent through `POST /dev/simulate` (same conversation and orders, nothing sent to WhatsApp) and shows what it understood under each reply. Not available when the backend runs with `ENV=production` |

Anything else requires login. Signed-out visitors go to `/login`; a signed-in
user who opens the other role's area, an old prototype URL (`/inventory`,
`/brand`) or an unknown path goes to their own role home.

## Deploying

Any static host (e.g. Vercel, framework preset *Vite*). Set `VITE_API_URL` at
build time. The host
must serve `index.html` for every path so client-side routes work.
