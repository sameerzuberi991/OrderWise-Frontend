# OrderWise — web

Role-based web dashboards for OrderWise (FYP, FAST-NUCES Karachi, 2026–27). The
API lives in [`OrderWise-Backend`](https://github.com/sameerzuberi991/OrderWise-Backend).

> **Status:** React + Vite in **TypeScript** (strict). Login and role-based
> routing are in place; the retailer dashboard is a shell, and the distributor
> pages still read from the legacy Node prototype (see *The two backends*).

## Team plans

Per-member plans for this repo (phases, order, and who does what, from the
approved proposal):

- [Unaiza](plans/unaiza.plan.md): WhatsApp / NLU Lead
- [Sameer](plans/sameer.plan.md): Apps & Reconciliation Lead
- [Faizan](plans/faizan.plan.md): Core Engine Lead

## Setup

```bash
npm install
cp .env.example .env      # VITE_API_URL and VITE_LEGACY_API_URL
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

## The two backends

While the prototype is being ported to FastAPI, the app talks to two servers.
Both clients live in `src/api.ts`.

| Client | Env var | Default | Used for |
|---|---|---|---|
| `api()` | `VITE_API_URL` | `http://localhost:8000` | The FastAPI backend: `/auth/login`, `/auth/me` and every new endpoint. Sends the bearer token; a 401 ends the session. |
| `legacyApi()` | `VITE_LEGACY_API_URL` | `http://localhost:3001` | The old Node prototype: distributor orders, inventory, analytics and the WhatsApp simulator's webhook. No auth. |

Run both for the full app. With only the FastAPI backend up you can log in, but
the distributor pages will show a load error. Each page that still uses
`legacyApi()` says so in a comment on its first line; move it to `api()` when
its endpoints are ported.

Types that mirror the backend contracts (`User`, `Intent`, `Decision`,
`DecisionTrace`, ...) are in `src/types.ts`.

## Routes

| Route | Who | What |
|---|---|---|
| `/login` | public | Phone number + PIN sign-in |
| `/` | signed in | Redirects to the user's role home |
| `/retailer` | retailer | Retailer dashboard home (shell: Orders, Khata, Offers, Reorder suggestions) |
| `/distributor` | distributor | Incoming orders grouped by area, fulfil action, stock sidebar |
| `/distributor/inventory` | distributor | Stock room: add items, edit price/stock/due date, remove expired |
| `/distributor/dev/whatsapp` | distributor | Internal dev tool: WhatsApp chat simulator, posts to the legacy webhook |

Anything else requires login. Signed-out visitors go to `/login`; a signed-in
user who opens the other role's area, an old prototype URL (`/inventory`,
`/brand`) or an unknown path goes to their own role home.

`src/pages/Brand.tsx` (sales analytics) is no longer routed; the brand persona
is out of scope, and the file is kept because its charts will be reused in the
distributor dashboard.

## Deploying

Any static host (e.g. Vercel, framework preset *Vite*). Set `VITE_API_URL` (and
`VITE_LEGACY_API_URL` while the legacy pages remain) at build time. The host
must serve `index.html` for every path so client-side routes work.
