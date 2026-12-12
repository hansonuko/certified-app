-- Admin-configurable signup bonus amount (user-requested follow-up to
-- 0038, 2026-12-12): "the superadmin can set that to whatever they want"
-- — the 10-credit signup bonus from 0038 was hardcoded as grant_signup_
-- bonus_credits()'s own parameter default. This moves it into a tiny
-- admin-editable settings table instead, read by the function at grant
-- time, so changing it needs no redeploy — same "editable live, no
-- redeploy" shape as certificate_credit_pricing_tiers/payment_currency_
-- rates (0030), gated behind manage_system_settings (admin-only,
-- docs/roles-permissions.md §2 — this is a platform policy knob, not a
-- per-transaction pricing one, so manage_billing isn't the right gate).
--
-- Singleton table: `id boolean primary key default true` + a check
-- constraint that id must be true is the standard trick for "exactly one
-- row, ever" without a separate existence check in application code.

create table platform_settings (
  id boolean primary key default true,
  signup_bonus_credits integer not null default 10,
  updated_at timestamptz not null default now(),
  updated_by uuid references admin_users (id),

  constraint platform_settings_singleton check (id),
  constraint platform_settings_signup_bonus_credits_non_negative check (signup_bonus_credits >= 0)
);

comment on table platform_settings is
  'Single-row table of platform-wide policy knobs, admin-only '
  '(manage_system_settings). Currently just signup_bonus_credits — add '
  'columns here for future settings rather than new tables, same shape as '
  'certificate_credit_pricing_tiers/payment_currency_rates (0030) for '
  'per-row config.';

insert into platform_settings (id, signup_bonus_credits) values (true, 10);

alter table platform_settings enable row level security;

create policy platform_settings_admin_all on platform_settings
  for all
  using (is_admin())
  with check (is_admin());

-- grant_signup_bonus_credits() (0038) now reads its quantity from here
-- instead of its own hardcoded default, whenever the caller doesn't pass
-- one explicitly — nothing in this codebase does (lib/payments/credits.ts's
-- grantSignupBonusCredits() only ever sends p_org_id), so in practice this
-- setting is always the live source of truth. Parameter list is unchanged
-- from 0038 (just uuid, integer) so this is a plain CREATE OR REPLACE, no
-- DROP FUNCTION needed.
create or replace function grant_signup_bonus_credits(p_org_id uuid, p_quantity integer default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quantity integer;
  v_new_balance integer;
begin
  v_quantity := coalesce(p_quantity, (select signup_bonus_credits from platform_settings where id = true));

  update organizations
  set certificate_credits = certificate_credits + v_quantity,
      signup_bonus_granted_at = now()
  where id = p_org_id and signup_bonus_granted_at is null
  returning certificate_credits into v_new_balance;

  if v_new_balance is null then
    return null;
  end if;

  insert into certificate_credit_transactions (org_id, type, quantity, balance_after)
  values (p_org_id, 'signup_bonus', v_quantity, v_new_balance);

  return v_new_balance;
end;
$$;
