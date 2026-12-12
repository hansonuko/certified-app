import { renderEmailLayout, escapeHtml, emailButton } from './layout';

export function organizationSuspendedEmail(orgName: string, reason: string) {
  return {
    subject: `${orgName} has been suspended on Certified Africa`,
    html: renderEmailLayout({
      preheader: `${orgName} has been suspended — certificate issuance is paused.`,
      bodyHtml: `<p><strong>${escapeHtml(orgName)}</strong> has been suspended on Certified Africa:</p>
<blockquote style="margin:16px 0; padding:12px 16px; border-left:3px solid #C9992E; background-color:#F8F9FB; color:#0F172A;">${escapeHtml(reason)}</blockquote>
<p>Certificate issuance is paused until this is resolved. Contact support if you have questions.</p>`,
    }),
  };
}

export function organizationReinstatedEmail(orgName: string) {
  return {
    subject: `${orgName} has been reinstated on Certified Africa`,
    html: renderEmailLayout({
      preheader: `${orgName} has been reinstated — certificate issuance is available again.`,
      bodyHtml: `<p>Good news — <strong>${escapeHtml(orgName)}</strong> has been reinstated on Certified Africa. Certificate issuance is available again.</p>`,
    }),
  };
}

// Manual-entry path (app/staff/(console)/organizations/new) — a staff
// member added and approved this org directly, so unlike the applicant-
// submitted flow there's no "your application was approved" moment; this
// email doubles as both the welcome and the account-access email, same
// temp-password shape as lib/email/staff-templates.ts's staffInviteEmail.
export function organizationManuallyAddedEmail(ownerName: string, orgName: string, tempPassword: string, appUrl: string) {
  return {
    subject: `${orgName} is now on Certified Africa`,
    html: renderEmailLayout({
      preheader: `${orgName} is approved to issue certificates on Certified Africa.`,
      bodyHtml: `<p>Hi ${escapeHtml(ownerName)},</p>
<p><strong>${escapeHtml(orgName)}</strong> has been added to Certified Africa and is approved to issue certificates.</p>
<p>Sign in with this temporary password to set up your brand and start issuing:</p>
<p style="font-family:monospace; background-color:#F8F9FB; border:1px solid #E2E5EA; border-radius:6px; padding:10px 14px; display:inline-block;">${escapeHtml(tempPassword)}</p>
${emailButton(`${appUrl}/login`, 'Sign in')}
<p style="color:#6B7280; font-size:13px;">We'd recommend changing this temporary password via "Forgot password" once you're in.</p>`,
    }),
  };
}
