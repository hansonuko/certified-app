/**
 * Several certificate templates (block/frame/ribbon/angle/wave) paint a
 * solid or near-solid panel in the issuer's own brand.primaryColor — a
 * free-form hex color from the brand wizard, validated only as "is a hex
 * color" (app/dashboard/brand/actions.ts), never for contrast — and then
 * render the issuer name/tagline/signature on top of it in hardcoded
 * near-white text. An issuer who picks a light brand color (cream, pale
 * gold, white) makes that text unreadable. This picks white or dark ink
 * per-render based on the actual color, the same fix already applied to
 * the transactional email templates' logo-on-navy-header text.
 */

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

const INK = '#0F172A';
const inkLuminance = relativeLuminance(INK);

/** Primary text (issuer name, signature) on a brand.primaryColor panel. */
export function readableTextColor(backgroundHex: string): string {
  const bgLuminance = relativeLuminance(backgroundHex);
  const whiteContrast = (1 + 0.05) / (bgLuminance + 0.05);
  const inkContrast = (bgLuminance + 0.05) / (inkLuminance + 0.05);
  return whiteContrast >= inkContrast ? '#FFFFFF' : INK;
}

/** Secondary/muted text (tagline, signatory title) on the same panel — a softer
 * shade of whichever color readableTextColor picked, not a flat gray that could
 * itself go invisible against a light panel. */
export function readableMutedTextColor(backgroundHex: string): string {
  return readableTextColor(backgroundHex) === '#FFFFFF' ? '#E6E6E6' : '#475569';
}

/**
 * The inverse case: a few templates (frame's "CERTIFICATE OF COMPLETION"
 * heading, monogram's circle initials) use brand.primaryColor directly as
 * the text color against the certificate's own white/near-white page
 * background, rather than painting a panel. A light brand color (pale
 * gold, cream, white) is just as unreadable there as white text was on a
 * light panel — same unvalidated-arbitrary-color root cause, opposite
 * direction. Falls back to dark ink when the color doesn't meet a basic
 * 3:1 contrast floor against white (WCAG's bold/large-text minimum).
 */
export function readableAccentColor(colorOnWhitePage: string): string {
  const luminance = relativeLuminance(colorOnWhitePage);
  const contrastAgainstWhite = (1 + 0.05) / (luminance + 0.05);
  return contrastAgainstWhite >= 3 ? colorOnWhitePage : INK;
}
