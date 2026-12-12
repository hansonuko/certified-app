/**
 * Shared branded HTML shell for every transactional email this app sends
 * (lib/email/*-templates.ts). Table-based layout with inline styles only —
 * no <style> blocks, no external stylesheet/font loading — because email
 * clients (Outlook/Gmail especially) strip or ignore both unreliably.
 * Colors/fonts match docs/design-system.md's tokens; Georgia is used
 * directly instead of loading "Playfair Display" since email can't reliably
 * fetch webfonts.
 *
 * NEXT_PUBLIC_APP_URL must be an absolute, publicly reachable URL for the
 * logo image to render in a recipient's inbox — relative paths don't work
 * in email.
 */

const COLORS = {
  navy: '#0F2340',
  navy2: '#1E3A5F',
  gold: '#C9992E',
  ink: '#0F172A',
  surface: '#FFFFFF',
  surface2: '#F8F9FB',
  border: '#E2E5EA',
  muted: '#6B7280',
};

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
}

/**
 * Wraps body HTML (already-trusted/escaped by the caller, same as every
 * existing template in this directory) in the branded shell. `preheader` is
 * the short hidden preview text some inbox clients show next to the
 * subject — pass a one-sentence summary.
 */
export function renderEmailLayout({ bodyHtml, preheader }: { bodyHtml: string; preheader?: string }): string {
  return `<!doctype html>
<html>
  <body style="margin:0; padding:0; background-color:${COLORS.surface2}; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    ${preheader ? `<div style="display:none; max-height:0; overflow:hidden; opacity:0;">${preheader}</div>` : ''}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${COLORS.surface2}; padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background-color:${COLORS.surface}; border:1px solid ${COLORS.border}; border-radius:12px; overflow:hidden;">
            <tr>
              <td style="background:linear-gradient(135deg, ${COLORS.navy}, ${COLORS.navy2}); padding:24px 32px;">
                <img src="${appUrl()}/brand/certified-logo.png" alt="Certified Africa" height="28" style="display:block; height:28px; width:auto; color:${COLORS.surface}; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif; font-size:16px; font-weight:600;" />
              </td>
            </tr>
            <tr>
              <td style="height:4px; background-color:${COLORS.gold}; font-size:0; line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:32px; color:${COLORS.ink}; font-size:15px; line-height:1.6;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px; border-top:1px solid ${COLORS.border}; color:${COLORS.muted}; font-size:12px; line-height:1.5;">
                Certified Africa — branded, verifiable training certificates.<br />
                This is a transactional email sent because of activity on your account.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** Shared escaper — every *-templates.ts file had its own identical copy of this. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** A button-styled link — the one piece of visual design every template repeats. */
export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0;"><tr><td style="background-color:${COLORS.navy}; border-radius:8px;"><a href="${href}" style="display:inline-block; padding:12px 24px; color:${COLORS.surface}; font-size:14px; font-weight:600; text-decoration:none;">${label}</a></td></tr></table>`;
}
