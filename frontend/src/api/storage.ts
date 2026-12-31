/**
 * Client-side photo optimization, EXIF metadata stripping, and optional Supabase Storage upload.
 *
 * Drawing the chosen image onto an HTMLCanvasElement strips all EXIF metadata (camera model,
 * personal GPS, timestamps) for citizen privacy and compresses to ~120–240 KB JPEG/WebP.
 *
 * If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured (public bucket `report-photos`),
 * the compressed blob is uploaded directly to Supabase Storage and its public URL is returned.
 * Otherwise, a clean compressed data URL is returned so mobile camera photos work immediately in v1.
 */
export interface ProcessedPhoto {
  photoUrl: string;
  sizeKb: number;
  uploadedToStorage: boolean;
}

const MAX_DIMENSION = 1200;
const JPEG_QUALITY = 0.78;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Image compression failed.'));
          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read compressed image.'));
    reader.readAsDataURL(blob);
  });
}

async function tryUploadToSupabaseStorage(blob: Blob): Promise<string | null> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, '');
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const fileName = `reports/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const uploadUrl = `${supabaseUrl}/storage/v1/object/report-photos/${fileName}`;

  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'image/jpeg',
      'x-upsert': 'false',
    },
    body: blob,
  });

  if (!response.ok) {
    return null;
  }

  return `${supabaseUrl}/storage/v1/object/public/report-photos/${fileName}`;
}

export async function processReportPhoto(file: File): Promise<ProcessedPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPEG, PNG, or WebP photo.');
  }

  const img = await loadImageElement(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for photo optimization.');
  }

  // Drawing onto canvas automatically strips all EXIF metadata
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
  // Step down quality once if still over ~260 KB so data-URL fallback stays lightweight
  if (blob.size > 260_000) {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.62);
  }

  const storageUrl = await tryUploadToSupabaseStorage(blob);
  if (storageUrl) {
    return {
      photoUrl: storageUrl,
      sizeKb: Math.max(1, Math.round(blob.size / 1024)),
      uploadedToStorage: true,
    };
  }

  const dataUrl = await blobToDataUrl(blob);
  return {
    photoUrl: dataUrl,
    sizeKb: Math.max(1, Math.round(blob.size / 1024)),
    uploadedToStorage: false,
  };
}
