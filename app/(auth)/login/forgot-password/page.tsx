'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

// Issuer password reset, step 1 of 2 (step 2 is ./reset-password) — the
// issuer-side equivalent of app/staff/login/forgot-password, which this
// mirrors almost exactly, just styled for the public (light) surface
// instead of staff's standalone navy page. Supabase deliberately doesn't
// reveal whether the address has an account, so this always shows the same
// "check your email" confirmation regardless of the actual result.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login/reset-password`,
    });
    if (error) console.error('resetPasswordForEmail failed:', error.message);
    setStatus('sent');
  }

  if (status === 'sent') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="font-display text-2xl text-certified-navy">Check your email</h1>
        <p className="max-w-sm text-certified-muted">If {email} has an account, we've sent a link to reset the password.</p>
        <Link href="/login" className="text-sm text-certified-navy underline">
          Back to sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="font-display text-2xl text-certified-navy">Reset your password</h1>
      <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-certified-ink">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-control border border-certified-border px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="rounded-control bg-certified-navy px-4 py-2 text-white disabled:opacity-50"
        >
          {status === 'submitting' ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <Link href="/login" className="text-sm text-certified-navy underline">
        Back to sign in
      </Link>
    </main>
  );
}
