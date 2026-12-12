# Launch checklist

Things deliberately deferred rather than done now, with the reason why,
so they don't get lost. Not a duplicate of `docs/session-handoff.md`'s
"still open" lists (that doc tracks the fuller day-to-day technical
backlog) — this one is specifically for items explicitly held back for a
later, deliberate pass. Check this before any real production launch.

---

## Blocked on the hosting/domain decision — **appears resolved, 2026-12-12**

**Update:** the real custom domain, `certifiedafrica.online`, is now live
as the Vercel project's production alias (added as a domain ~2026-12-11,
confirmed serving production traffic 2026-12-12) — the host/domain
question this section was blocked on looks settled in Vercel's favor,
inferred from the domain actually being attached there rather than from
an explicit "we're staying on Vercel" statement. Worth a quick confirm
with the user before treating this as fully final, but items below are
no longer blocked on an *unknown* domain — see each item's own update.

Original framing, kept for context: the user was weighing a **Vercel →
Netlify** move, and the site wasn't yet on its real custom domain (still
`certified-app-lime.vercel.app`, which has since stopped resolving
entirely — superseded by the custom domain, not just unused). Several
things below were genuinely host/domain-bound — doing them before the
host and domain were final risked a second pass later. See this doc's own
bottom section for the fuller reasoning on why deferring was a sound
call, not just caution for its own sake.

### 1. Flutterwave webhook setup
**Why it matters:** virtual-account bank-transfer payments (`lib/payments/
flutterwave-virtual-accounts.ts`) can *only* confirm via this webhook —
there's no polling fallback for that method. Card/mobile money/USSD/Opay/
bank_account all still work without it (they resolve via the billing
callback page's own `getCharge()` poll), just less resiliently.

**What's needed, once the domain is final:**
1. Flutterwave dashboard → Settings → Webhooks → set the URL to
   `https://<final-domain>/api/webhooks/flutterwave`.
2. Copy the **Secret Hash** Flutterwave shows there.
3. Set it as `FLUTTERWAVE_WEBHOOK_SECRET_HASH` in the host's production
   env vars (Bash `printf`, not PowerShell piping — see
   `docs/session-handoff.md` §22 for why that matters for anything that
   becomes a stored secret).
4. Redeploy.
5. Verify with a real webhook delivery (the dashboard's own "send test
   webhook" button, or a real payment attempt).

**Good news:** the code and the secret itself are host-agnostic — nothing
here needs redoing if the host changes, only step 1's URL field. This is
a cheap follow-up edit, not a full redo.

### 2. `NEXT_PUBLIC_APP_URL`-dependent production issuance — **fixed, 2026-12-12**
**Why it mattered, beyond the webhook:** every certificate's QR code and
`/verify/{id}` link is generated **once, at issuance time**, from
whatever `NEXT_PUBLIC_APP_URL` is set to then — and per `CLAUDE.md` rule
#4, certificates store snapshots, never live references. Production's
`NEXT_PUBLIC_APP_URL` was found still pointing at `certified-app-lime.
vercel.app` — which by this date had **stopped resolving at all**
(superseded by the `certifiedafrica.online` custom domain, confirmed via
a live connection timeout, not just staleness) — meaning real certificate
QR codes, verify links, *and* the just-activated live Paystack checkout's
post-payment redirect were all pointing at a dead URL. **Fixed**: Vercel
production env var updated to `https://certifiedafrica.online`,
redeployed, confirmed live.

**Still worth checking**: any certificate issued, or Paystack payment
completed, in the window between the custom domain going live and this
fix landing may have a dead URL baked in — worth a quick look at
`certificates`/`payments` rows created in that window if it matters.

### 3. `CRON_SECRET` — **done**
Was unset on Vercel (`docs/session-handoff.md` §2) — the bulk-issuance
cron route's auth was no-op'ing (fail-*open*) rather than rejecting
requests, meaning an unauthenticated caller could trigger real
certificate issuance (real credit spend, real emails) on whatever job
happened to be oldest-pending. **Fixed in code**: the route now fails
*closed* — rejects every request when `CRON_SECRET` is unset, instead of
skipping the check — generated and set locally
(`.env.local`/`.env.example`), verified against a local dev server (no
header → 401, wrong secret → 401, correct secret → processes normally).
Set on Vercel (Production) and redeployed (PR #65) — verified fail-closed
against production directly (no header / wrong value → 401). The real
Cron job itself hasn't been watched fire yet (Hobby tier runs it at most
once a day); worth a glance at its next scheduled run.

---

## Saved reminders not yet acted on

Things the user explicitly asked to be remembered/circled back to,
pulled forward from cross-session memory so they live in the repo itself
rather than only in Claude's memory store.

### Contact form → real support queue
`/contact` currently emails `SUPPORT_INBOX_EMAIL` directly
(`lib/contact/actions.ts` equivalent flow). Swap it to route into a real
`/staff/support` queue once that page exists (`docs/session-handoff.md`
§3 item 4 — `/staff/support` is still unbuilt, one of the deferred staff
moderation/support surfaces).

---

## Other genuinely pre-launch-relevant items (cross-referenced, not duplicated)

Tracked in full in `docs/session-handoff.md` — listed here only as
pointers so a pre-launch pass doesn't have to reconstruct the list from
scratch:

- Migration `0031` (`payments.provider_charge_id`) — never confirmed
  applied to the hosted project (§2). Flutterwave charge-status lookups
  depend on it.
- Migration `0035` (`application_drafts`) — never confirmed applied (§2).
- A real live Flutterwave test — card, mobile money, USSD, Opay,
  bank_account, and virtual account, one real attempt each — has never
  happened for any of them (§20, §24, §25).
- ~~Upstash rate limiting still unconfigured~~ — **configured and deployed
  2026-12-12** (§29, PR #67). Real Upstash now backs `/verify` and the
  contact relay in production (gated on `NODE_ENV === 'production'`, same
  as Resend); local dev/test still uses the in-memory limiter. No real
  burst-traffic test against it yet — see §29's still-open list.
- `/staff/revocations`, `/staff/moderation`, `/staff/support` — none of
  the staff moderation/support surfaces exist yet (§3 item 4).

---

## On the Vercel → Netlify question

See the assistant's own reasoning in the conversation this doc was
created from — short version: deferring is the right call, and the
`NEXT_PUBLIC_APP_URL`/QR-code permanence issue above is a sharper reason
for it than the webhook alone. The webhook's code and secret are portable
across hosts; what actually isn't cheap to redo is real certificates
already carrying today's URL. Decide hosting + domain first, then do one
clean production-readiness pass against the final answer, rather than
partially hardening against Vercel now and re-hardening against Netlify
later.
