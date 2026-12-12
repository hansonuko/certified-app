-- Signup bonus credits (user-requested policy, 2026-12-12): "all issuers
-- from now on" get 10 free certificate credits the moment their
-- organization is approved, so they can use them on their first issuance
-- without having to pay first. This is a forward-looking policy change
-- only — existing already-approved organizations are deliberately not
-- backfilled.
--
-- One-time, idempotent via organizations.signup_bonus_granted_at: the
-- grant function's UPDATE sets certificate_credits and
-- signup_bonus_granted_at together in the same statement, gated on
-- signup_bonus_granted_at is null, so calling it twice for the same org
-- (a retry, a double form-submit) can never double-grant.
--
-- Wired into the two code paths that take an org from not-yet-approved to
-- approved for the first time — app/staff/(console)/applications/[id]/
-- actions.ts's decide() and app/staff/(console)/organizations/new/
-- actions.ts's createOrganizationManually() — never the suspend/reinstate
-- path (app/staff/(console)/organizations/[id]/actions.ts), which re-sets
-- status to 'approved' on an org that already received its bonus.

alter table organizations add column signup_bonus_granted_at timestamptz;

comment on column organizations.signup_bonus_granted_at is
  'Set once, the first time this org is approved and receives its 10 free '
  'signup-bonus certificate credits (grant_signup_bonus_credits()). Null '
  'forever for orgs approved before this policy existed — deliberately not '
  'backfilled.';

alter table certificate_credit_transactions drop constraint certificate_credit_transactions_type_check;
alter table certificate_credit_transactions add constraint certificate_credit_transactions_type_check
  check (type in ('purchase', 'issuance_spend', 'refund', 'manual_adjustment', 'signup_bonus'));

-- Same "one privileged path, no direct write" pattern as every other
-- credit-mutating function here (0030/0032) — SECURITY DEFINER, bypasses
-- RLS, trusts its caller the same way spend_certificate_credit()/
-- add_certificate_credits()/adjust_certificate_credits_manual() already do.
create or replace function grant_signup_bonus_credits(p_org_id uuid, p_quantity integer default 10)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_balance integer;
begin
  update organizations
  set certificate_credits = certificate_credits + p_quantity,
      signup_bonus_granted_at = now()
  where id = p_org_id and signup_bonus_granted_at is null
  returning certificate_credits into v_new_balance;

  if v_new_balance is null then
    -- Already granted (or org not found) — a no-op, not an error, so a
    -- retried approval action can call this safely.
    return null;
  end if;

  insert into certificate_credit_transactions (org_id, type, quantity, balance_after)
  values (p_org_id, 'signup_bonus', p_quantity, v_new_balance);

  return v_new_balance;
end;
$$;

-- Extend the status-columns guard (0003, last touched 0034) to also cover
-- signup_bonus_granted_at — same reasoning as certificate_credits: an
-- owner's own authenticated session must never be able to set this
-- directly via organizations_owner_all's blanket `for all` policy.
create or replace function guard_organization_status_columns()
returns trigger
language plpgsql
as $$
begin
  if not is_staff() and coalesce(auth.role(), '') <> 'service_role' then
    if new.status is distinct from old.status
      or new.approved_at is distinct from old.approved_at
      or new.approved_by is distinct from old.approved_by
      or new.assigned_account_manager_id is distinct from old.assigned_account_manager_id
      or new.certificate_credits is distinct from old.certificate_credits
      or new.signup_bonus_granted_at is distinct from old.signup_bonus_granted_at then
      raise exception 'status, approved_at, approved_by, assigned_account_manager_id, certificate_credits, and signup_bonus_granted_at can only be changed by staff or the service-role credit functions';
    end if;
  end if;
  return new;
end;
$$;
