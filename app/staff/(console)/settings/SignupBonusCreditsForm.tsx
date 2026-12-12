'use client';

import { useActionState } from 'react';
import { updateSignupBonusCredits, type SettingsActionState } from './actions';

export function SignupBonusCreditsForm({ signupBonusCredits }: { signupBonusCredits: number }) {
  const [state, formAction, pending] = useActionState<SettingsActionState, FormData>(updateSignupBonusCredits, null);

  return (
    <div className="flex flex-col gap-2">
      <form action={formAction} className="flex items-center gap-2">
        <input
          name="signup_bonus_credits"
          type="number"
          min={0}
          step="1"
          defaultValue={signupBonusCredits}
          className="w-20 rounded-control border border-certified-border px-2 py-1 text-sm"
        />
        <span className="text-sm text-certified-muted">credits</span>
        <button
          type="submit"
          disabled={pending}
          className="rounded-control border border-certified-border px-3 py-1 text-sm disabled:opacity-50"
        >
          {pending ? 'Saving…' : 'Save'}
        </button>
      </form>
      {state && 'error' in state ? <p className="text-xs text-certified-danger">{state.error}</p> : null}
      {state && 'success' in state ? <p className="text-xs text-certified-success">Updated.</p> : null}
    </div>
  );
}
