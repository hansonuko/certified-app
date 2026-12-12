import sharp from 'sharp';
import { uploadBuffer } from '@/lib/storage/cloudinary';

/**
 * Logo and signature image uploads (docs/build-phases.md Phase 3), served to
 * certificates and the public directory — so, same as before the move to
 * Cloudinary, this always needs a public URL, never a gated Storage path.
 *
 * Every upload is re-encoded server-side via sharp — stripped of EXIF and
 * re-saved as a clean PNG, which preserves transparency (important for a
 * signature image or a logo that isn't a solid rectangle) — CLAUDE.md rule
 * #8 — *before* the re-encoded buffer ever reaches Cloudinary, same
 * reasoning as lib/storage/application-documents.ts.
 */

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function uploadBrandAsset({
  userId,
  file,
  label,
}: {
  userId: string;
  file: File;
  label: string;
}): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(`Unsupported file type for ${label}: ${file.type || 'unknown'}. Upload a JPEG, PNG, or WebP.`);
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`${label} is too large (max 5MB).`);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const reencoded = await sharp(bytes).rotate().png().toBuffer();

  return uploadBuffer({
    buffer: reencoded,
    folder: `org-brand-assets/${userId}`,
    publicId: `${label}-${Date.now()}`,
    format: 'png',
  });
}
