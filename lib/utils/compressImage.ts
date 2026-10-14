export interface CompressedImage {
  blob: Blob;
  extension: "webp" | "jpg";
  width: number;
  height: number;
}

interface CompressOptions {
  /** Longest side in pixels after resizing. */
  maxDimension?: number;
  /** Encoder quality, 0–1. */
  quality?: number;
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  // createImageBitmap applies the EXIF orientation, so phone photos stay upright.
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Fall through to <img> decoding (older Safari).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

let webpSupported: boolean | null = null;

// Safari can't encode WebP and silently falls back to a (large, slow) PNG, so probe
// once with a 1×1 canvas instead of finding out on the full-size photo.
function canEncodeWebp(): boolean {
  if (webpSupported === null) {
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    webpSupported = probe.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupported;
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Resizes and re-encodes a photo in the browser before upload.
 *
 * Re-drawing through a canvas also drops all metadata, including the GPS location
 * phones embed in photos.
 */
export async function compressImage(
  file: File,
  { maxDimension = 1600, quality = 0.8 }: CompressOptions = {}
): Promise<CompressedImage> {
  const source = await decode(file);
  const srcWidth = "naturalWidth" in source ? source.naturalWidth : source.width;
  const srcHeight = "naturalHeight" in source ? source.naturalHeight : source.height;
  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  if ("close" in source) source.close();

  if (canEncodeWebp()) {
    const webp = await encode(canvas, "image/webp", quality);
    if (webp && webp.type === "image/webp") {
      return { blob: webp, extension: "webp", width, height };
    }
  }

  // JPEG has no transparency: paint white under transparent PNGs instead of black.
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  const jpeg = await encode(canvas, "image/jpeg", quality);
  if (!jpeg) throw new Error("Could not compress the photo");
  return { blob: jpeg, extension: "jpg", width, height };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
