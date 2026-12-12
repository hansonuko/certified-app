import { v2 as cloudinary } from 'cloudinary';

/**
 * Server-only Cloudinary client (CLAUDE.md rule #3/#12 discipline — same as
 * the Supabase service-role client and payment provider secrets): config is
 * read from process.env here and nowhere else, never sent to the client
 * bundle. Import this only from server actions / route handlers, never from
 * a 'use client' file.
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Uploads an already re-encoded buffer (sharp has already stripped EXIF and
 * re-saved it — CLAUDE.md rule #8 happens in the caller, before this runs)
 * to the given folder and returns the public `secure_url`. `public_id` omits
 * the extension — Cloudinary infers format from the buffer content.
 */
export function uploadBuffer({
  buffer,
  folder,
  publicId,
  format,
}: {
  buffer: Buffer;
  folder: string;
  publicId: string;
  format: 'png' | 'jpg';
}): Promise<string> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, public_id: publicId, format, overwrite: false, resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Cloudinary upload returned no result'));
          return;
        }
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}
