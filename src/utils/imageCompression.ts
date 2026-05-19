/**
 * Image compression utility: ridimensiona e ricomprime un File caricato
 * dall'utente in un dataURL pronto per essere serializzato in JSON.
 *
 * Usato da:
 *  - MapBackgroundPanel (upload battlemap)
 *  - EntityCard / AddEntityForm (upload token immagine)
 *
 * Strategia: FileReader → <img> → <canvas> → toDataURL con quality/format.
 * Niente OffscreenCanvas per compat ampia (Safari pre-17).
 */

export interface CompressOptions {
  /** Lato lungo massimo in pixel (mantiene aspect ratio). */
  maxDimension: number;
  /** 0..1, applicato solo a image/jpeg e image/webp. */
  quality: number;
  /** Mime type di output. PNG preserva alpha. */
  outputFormat: 'image/jpeg' | 'image/png' | 'image/webp';
}

/**
 * Profilo per battlemap di sfondo: 2048px max, JPEG 0.85.
 * Output tipico: 300-800KB per battlemap fotorealistica.
 */
export const MAP_PROFILE: CompressOptions = {
  maxDimension: 2048,
  quality: 0.85,
  outputFormat: 'image/jpeg',
};

/**
 * Profilo per token entità: 256px max, PNG per preservare l'alpha
 * (i token sono tipicamente cerchi su sfondo trasparente).
 * Output tipico: 20-80KB.
 */
export const TOKEN_PROFILE: CompressOptions = {
  maxDimension: 256,
  quality: 0.92,
  outputFormat: 'image/png',
};

const ACCEPTED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('FileReader did not return a string'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image — file may be corrupted'));
    img.src = src;
  });
}

/**
 * Carica un File immagine, lo ridimensiona se eccede `maxDimension`,
 * e ritorna un dataURL nel formato desiderato.
 *
 * @throws Error se il file non è un'immagine supportata o non decodificabile.
 */
export async function compressImage(file: File, opts: CompressOptions): Promise<string> {
  if (!ACCEPTED_MIME_TYPES.has(file.type)) {
    throw new Error(`Unsupported image type: ${file.type || 'unknown'}`);
  }

  const sourceDataUrl = await readFileAsDataURL(file);
  const img = await loadImage(sourceDataUrl);

  const { width: srcW, height: srcH } = img;
  if (srcW === 0 || srcH === 0) {
    throw new Error('Image has invalid dimensions');
  }

  // Calcola dimensioni target mantenendo aspect ratio.
  const longest = Math.max(srcW, srcH);
  const ratio = longest > opts.maxDimension ? opts.maxDimension / longest : 1;
  const targetW = Math.round(srcW * ratio);
  const targetH = Math.round(srcH * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return canvas.toDataURL(opts.outputFormat, opts.quality);
}
