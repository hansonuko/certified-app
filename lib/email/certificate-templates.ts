import { renderEmailLayout, escapeHtml, emailButton } from './layout';

/**
 * Certificate-issued notification — sent once, right after a certificate is
 * successfully created, to whichever trainee email was on file (same
 * optional-email handling as claim-templates.ts's claimProfileEmail: most
 * bulk-issuance rows have none). Links to the public verification page
 * rather than a direct storage URL — that page is what actually offers the
 * PDF download, and it's the one link safe to hand to someone who has no
 * dashboard account of their own.
 */
export function certificateIssuedEmail({
  traineeName,
  orgName,
  programTitle,
  verifyUrl,
}: {
  traineeName: string;
  orgName: string;
  programTitle: string;
  verifyUrl: string;
}) {
  return {
    subject: `Your certificate from ${orgName} is ready`,
    html: renderEmailLayout({
      preheader: `${orgName} issued your certificate for ${programTitle}.`,
      bodyHtml: `<p>Hi ${escapeHtml(traineeName)},</p>
<p><strong>${escapeHtml(orgName)}</strong> has issued your certificate for <strong>${escapeHtml(programTitle)}</strong>.</p>
${emailButton(verifyUrl, 'View and download your certificate')}
<p style="color:#6B7280; font-size:13px;">This link is also how anyone can verify your certificate's authenticity — share it freely.</p>`,
    }),
  };
}
