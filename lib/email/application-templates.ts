import { renderEmailLayout, escapeHtml } from './layout';

export function applicationApprovedEmail(orgName: string) {
  return {
    subject: `${orgName} is approved on Certified Africa`,
    html: renderEmailLayout({
      preheader: `${orgName} is approved — sign in to set up your brand and start issuing certificates.`,
      bodyHtml: `<p>Good news — <strong>${escapeHtml(orgName)}</strong> has been approved on Certified Africa.</p>
<p>Sign in to set up your brand and start issuing certificates.</p>`,
    }),
  };
}

export function applicationMoreInfoEmail(orgName: string, reason: string) {
  return {
    subject: `Certified Africa needs more information about ${orgName}`,
    html: renderEmailLayout({
      preheader: `We need a bit more information before we can approve ${orgName}.`,
      bodyHtml: `<p>We need a bit more information before we can approve <strong>${escapeHtml(orgName)}</strong>:</p>
<blockquote style="margin:16px 0; padding:12px 16px; border-left:3px solid #C9992E; background-color:#F8F9FB; color:#0F172A;">${escapeHtml(reason)}</blockquote>
<p>Sign in and update your application to continue.</p>`,
    }),
  };
}

export function applicationRejectedEmail(orgName: string, reason: string) {
  return {
    subject: `Update on your Certified Africa application for ${orgName}`,
    html: renderEmailLayout({
      preheader: `An update on your Certified Africa application for ${orgName}.`,
      bodyHtml: `<p>We're not able to approve <strong>${escapeHtml(orgName)}</strong> at this time:</p>
<blockquote style="margin:16px 0; padding:12px 16px; border-left:3px solid #C9992E; background-color:#F8F9FB; color:#0F172A;">${escapeHtml(reason)}</blockquote>
<p>You're welcome to reapply immediately — there's no cooldown period.</p>`,
    }),
  };
}
