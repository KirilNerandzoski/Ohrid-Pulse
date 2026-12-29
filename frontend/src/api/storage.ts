/**
 * Future-ready hook for direct photo uploads (v2: Supabase Storage).
 *
 * In v1, residents paste an optional public photo URL in the report modal.
 * To enable direct mobile camera uploads later:
 *   1. Install `@supabase/supabase-js` and add `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
 *   2. Upload `file` to a public `report-photos` bucket and return the public URL here.
 */
export interface PhotoUploadResult {
  publicUrl: string;
}

export const PHOTO_UPLOAD_ENABLED = false;

export async function uploadReportPhoto(_file: File): Promise<PhotoUploadResult> {
  throw new Error(
    'Direct file upload via Supabase Storage is planned for v2. Please paste an image URL for now.',
  );
}
