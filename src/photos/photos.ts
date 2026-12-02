import { useEffect, useState } from 'react';
import { db, type Photo } from '../db/db';

/**
 * Photos are shrunk in the browser before they are stored, so 200 recipes stay at about 40 MB
 * instead of several GB of camera images:
 * - full: longest side at most 1280 px, about 100 to 250 KB, for the recipe page;
 * - thumb: 320 px square, about 15 to 25 KB, for lists.
 * WebP where the browser can encode it (smaller), otherwise JPEG.
 */
export const FULL_MAX = 1280;
export const THUMB_SIZE = 320;
export const TARGET_BYTES = 250_000;

export type PhotoData = Omit<Photo, 'recipeId'>;

export class PhotoError extends Error {}

/** Scales width and height down so the longer side is at most `max`; never enlarges. */
export function fitSize(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Centered square crop of an image, as source rectangle. */
export function squareCrop(width: number, height: number): { sx: number; sy: number; size: number } {
  const size = Math.min(width, height);
  return { sx: Math.round((width - size) / 2), sy: Math.round((height - size) / 2), size };
}

type Source = ImageBitmap | HTMLImageElement;
const sizeOf = (s: Source) => ('naturalWidth' in s ? { width: s.naturalWidth, height: s.naturalHeight } : { width: s.width, height: s.height });

async function decode(file: Blob): Promise<Source> {
  if (typeof createImageBitmap === 'function') {
    try {
      // from-image: phone photos are stored sideways with a rotation flag; this applies it.
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Older Safari: fall back to an <img>, which also respects the rotation flag.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** WebP if the browser can write it, else JPEG (Safari before 17 silently returns PNG for WebP). */
async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const webp = await canvasBlob(canvas, 'image/webp', quality);
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await canvasBlob(canvas, 'image/jpeg', quality);
  if (!jpeg) throw new PhotoError('Das Foto konnte nicht verkleinert werden.');
  return jpeg;
}

function draw(source: Source, sx: number, sy: number, sw: number, sh: number, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new PhotoError('Das Foto konnte nicht verkleinert werden.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
  return canvas;
}

/** Shrinks a picked image to the full and thumb versions that are stored. */
export async function compressPhoto(file: Blob): Promise<PhotoData> {
  if (!file.type.startsWith('image/')) throw new PhotoError('Bitte ein Bild wählen (JPG, PNG, WebP oder HEIC).');
  let source: Source;
  try {
    source = await decode(file);
  } catch {
    throw new PhotoError('Dieses Bild kann der Browser nicht öffnen. Bitte als JPG oder PNG wählen.');
  }
  const { width, height } = sizeOf(source);

  // Full image: lower the quality step by step, then the size once, until it is small enough.
  let full: Blob | undefined;
  for (const max of [FULL_MAX, 1024]) {
    const fit = fitSize(width, height, max);
    const canvas = draw(source, 0, 0, width, height, fit.width, fit.height);
    for (const quality of [0.82, 0.72, 0.62]) {
      full = await encode(canvas, quality);
      if (full.size <= TARGET_BYTES) break;
    }
    if (full!.size <= TARGET_BYTES) break;
  }

  const crop = squareCrop(width, height);
  const thumb = await encode(draw(source, crop.sx, crop.sy, crop.size, crop.size, THUMB_SIZE, THUMB_SIZE), 0.75);
  if ('close' in source) source.close();
  // Both use the same encoder, so they share one type.
  return { type: full!.type, full: await full!.arrayBuffer(), thumb: await thumb.arrayBuffer() };
}

export async function savePhoto(recipeId: number, data: PhotoData): Promise<void> {
  await db.transaction('rw', db.photos, db.recipes, async () => {
    await db.photos.put({ recipeId, ...data });
    await db.recipes.update(recipeId, { photo: Date.now() });
  });
}

export async function removePhoto(recipeId: number): Promise<void> {
  await db.transaction('rw', db.photos, db.recipes, async () => {
    await db.photos.delete(recipeId);
    await db.recipes.where('id').equals(recipeId).modify((r) => {
      delete r.photo;
    });
  });
}

/** Total stored photo size in bytes, for the data page. */
export async function photoBytes(): Promise<{ count: number; bytes: number }> {
  let count = 0;
  let bytes = 0;
  await db.photos.each((p) => {
    count++;
    bytes += p.full.byteLength + p.thumb.byteLength;
  });
  return { count, bytes };
}

/**
 * Object URL of a recipe's photo, or undefined while loading and without a photo.
 * `stamp` is recipe.photo: a new photo gives a new stamp and the image reloads.
 */
export function usePhotoUrl(recipeId: number, stamp: number | undefined, kind: 'full' | 'thumb'): string | undefined {
  const [url, setUrl] = useState<{ key: string; url: string }>();
  const key = `${recipeId}:${stamp}:${kind}`;
  useEffect(() => {
    if (!stamp || typeof URL.createObjectURL !== 'function') return;
    let made: string | undefined;
    let live = true;
    void db.photos.get(recipeId).then((p) => {
      if (!p || !live) return;
      made = URL.createObjectURL(new Blob([p[kind]], { type: p.type }));
      setUrl({ key, url: made });
    });
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [recipeId, stamp, kind, key]);
  // An outdated URL is never shown, e.g. right after the photo was removed.
  return stamp && url?.key === key ? url.url : undefined;
}

/** Bytes as base64 data URL, for share files. */
export function toDataUrl(type: string, buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(binary)}`;
}

const DATA_URL = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/;
/** Largest accepted image in a share file (base64 of about 1.5 MB), against broken or hostile files. */
const MAX_DATA_URL = 2_000_000;

/** Data URL back to type and bytes; undefined for anything that is not a sane image. */
export function fromDataUrl(url: unknown): { type: string; buffer: ArrayBuffer } | undefined {
  if (typeof url !== 'string' || url.length > MAX_DATA_URL) return undefined;
  const m = DATA_URL.exec(url);
  if (!m) return undefined;
  const binary = atob(m[2]!);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { type: m[1]!, buffer: bytes.buffer };
}
