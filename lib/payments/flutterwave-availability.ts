/**
 * Kill-switch for Flutterwave — deactivated, not deleted. The user's
 * explicit call: every file, migration, and payment method built across
 * §20/§24/§25 of docs/session-handoff.md stays in the repo exactly as it
 * is, just hidden from public view and refused server-side, so a future
 * decision to bring it back doesn't mean rebuilding from scratch.
 *
 * Gates two things: BuyCreditsForm.tsx hides the "Payment provider" choice
 * entirely when this is false (always renders the Paystack form), and
 * actions.ts's initiateFlutterwaveCharge/initiateFlutterwaveVirtualAccount
 * refuse to run even if somehow invoked directly — CLAUDE.md's "enforce
 * server-side, not just by hiding UI" principle applies here too, even
 * though this isn't a staff-permission case.
 *
 * To re-enable later: flip this to `true`, re-check the FLUTTERWAVE_* env
 * vars are still set, and re-read docs/launch-checklist.md §1 (the webhook
 * secret was never configured — still a real gap for virtual accounts
 * specifically, unchanged by this flag either way).
 */
export const FLUTTERWAVE_ENABLED = false;
