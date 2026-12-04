# Unaiza — frontend plan

**Role:** WhatsApp / NLU Lead (proposal §9, Table 2)
**Your frontend touchpoints:** your main work is backend (see
[`unaiza.plan.md`](https://github.com/sameerzuberi991/OrderWise-Backend/blob/main/plans/unaiza.plan.md) in `OrderWise-Backend`).
The retailer's real interface is WhatsApp itself. In this repo you own the **WhatsApp
simulator** used for development, testing and demos, plus NLU debugging views.

---

## Decided on 29 Nov 2026

The team accepted all proposed decisions; see `docs/shared-decisions.md` in
OrderWise-Backend and the “Decided on 29 Nov” section of your backend plan.
Frontend types changed the same day: `IntentType` gained `confirm` and `cancel`,
`DecisionItem` gained `net_unit_price`, orders carry `source`, products carry `pack_size`.

---

## Project phases (whole team)

| # | Phase | When | Goal |
|---|-------|------|------|
| 0 | Foundation | Aug – Sep 2026 | Proposal defended, literature review, SRS/SDS, FastAPI + TypeScript skeletons, shared interfaces agreed |
| 1 | Retailer slice build | Oct – Nov 2026 | Each module's v1 built in isolation against agreed interfaces |
| 2 | Integration & FYP-I defense | Dec 2026 | Retailer vertical slice working end-to-end, live demo |
| 3 | Negotiation & distributor | Jan – Feb 2027 | Engine v2 (negotiation), distributor features |
| 4 | Mobile, robustness, evaluation | Mar – Apr 2027 | Mobile app + offline sync, code-switch hardening, LLM-as-judge built |
| 5 | Prove it & wrap up | Apr – May 2027 | Run evaluation, testing, manuals, final report, final defense |

---

## Where the code is today (1 Dec 2026)

- Since 1 Dec the retailer orders in the app itself: `src/pages/retailer/ChatPage.tsx`
  (route `/retailer/chat`, the **Chat** tab) with `src/chat.ts`, one WebSocket to
  `/messages/ws`. It loads the history, pushes replies live, sends over `POST /messages`
  when the socket is down, re-reads the history while a reply is missing, and renders
  the agent's *bold* and ~struck~ prices. WhatsApp is no longer the channel.

- `src/pages/ChatSimulator.tsx` (route `/distributor/dev/chat`, distributor
  only) is the **phone-framed chat simulator**, the demo backup. It sends each message to the
  backend's `POST /dev/simulate`, which runs the real agent (same Redis conversation,
  same orders) without sending anything to WhatsApp.
- Under the agent's last reply it shows one line of what was understood: language,
  intent type and whether a quote is waiting for *haan / nahi*.
- The steps and quick-reply chips follow the 7 Dec demo script
  (`docs/demo-part1.md` in the backend), in Roman Urdu, Urdu script and English.
  Urdu text is shown right to left.
- The simulated number can be any seeded retailer's.

---

## Phase 1 — Simulator on the new stack (Oct – Nov 2026)

- [x] Move the simulator to its own internal route (e.g. `/dev/whatsapp`) behind
      the distributor/admin role, so it stops occupying the retailer tab
- [x] Point it at the FastAPI webhook and keep it working with Redis-backed sessions
      *(1 Dec: `POST /dev/simulate`, the same path as a real message.)*
- [x] Let it pick any seeded retailer number (for testing different histories)

## Phase 2 — NLU debug panel + FYP-I (Dec 2026)

- [ ] Side panel beside the chat showing, per message: the **detected language/script**,
      the **structured `Intent`**, resolved products (with pgvector match scores), and
      the engine's decision + trace ID
      *(Started: one line under each reply with language, intent and stage. The
      response already carries the Intent, match scores and Decision for the panel.)*
- [x] Quick-reply chips updated for code-switched examples (Roman Urdu, Urdu script,
      mixed) instead of just menu numbers
- [ ] Rehearse the FYP-I demo through it as a backup in case the real WhatsApp
      number or network fails on the day
      *(Script and checklist: `docs/demo-part1.md` in the backend.)*

## Phase 3 — Negotiation in the simulator (Jan – Feb 2027)

- [ ] Show the negotiation state (round, current offer, accepted/rejected) in the
      debug panel during multi-turn bargaining

## Phase 4 — Robustness test runner (Mar – Apr 2027)

- [ ] Page to run your labelled code-switch test set against the live NLU, showing
      pass/fail per message and overall intent/item accuracy
      *(The test set and a command-line runner exist: `scripts/nlu_testset.jsonl`,
      `scripts/nlu_eval.py --out results.json`; the page can show that JSON.)*
- [ ] Use it to track robustness improvements across the phase

## Phase 5 — Wrap up (Apr – May 2027)

- [ ] Final demo polish, and screenshots for the Testing Manual (NLU accuracy results)

---

## Notes

- Keep the simulator's authentic WhatsApp dark styling. Everything else uses the
  tokens in `src/index.css`.
