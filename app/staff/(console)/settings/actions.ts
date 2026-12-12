'use server';

import { revalidatePath } from 'next/cache';
import { requireStaffSession } from '@/lib/auth/staff';
import { can } from '@/lib/permissions';
import { createAdminClient } from '@/lib/supabase/admin';

export type SettingsActionState = { error: string } | { success: true } | null;

/**
 * Admin-only (manage_system_settings — docs/roles-permissions.md §2): the
 * signup bonus credit amount granted on first org approval
 * (supabase/migrations/0038/0039, lib/payments/credits.ts's
 * grantSignupBonusCredits()). Same pattern as finance/billing's
 * updatePricingTier/updateCurrencyRate — service-role write + AuditLog row,
 * platform_settings has no client-writable RLS policy outside is_admin().
 */
export async function updateSignupBonusCredits(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const { userId, role } = await requireStaffSession();
  if (!can(role, 'manage_system_settings')) return { error: 'You do not have permission to change system settings.' };

  const quantity = Number(formData.get('signup_bonus_credits'));
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { error: 'Enter a whole number of credits, 0 or greater.' };
  }

  const admin = createAdminClient();
  const { data: before } = await admin.from('platform_settings').select('signup_bonus_credits').eq('id', true).single();

  const { error } = await admin
    .from('platform_settings')
    .update({ signup_bonus_credits: quantity, updated_at: new Date().toISOString(), updated_by: userId })
    .eq('id', true);

  if (error) return { error: `Could not update the signup bonus: ${error.message}` };

  await admin.from('audit_log').insert({
    actor_id: userId,
    actor_type: 'staff',
    action: 'signup_bonus_credits_updated',
    target_type: 'platform_settings',
    target_id: null,
    before: { signup_bonus_credits: before?.signup_bonus_credits ?? null },
    after: { signup_bonus_credits: quantity },
  });

  revalidatePath('/staff/settings');
  return { success: true };
}
