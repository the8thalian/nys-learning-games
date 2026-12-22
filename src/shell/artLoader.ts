export interface ArtAsset {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
}

const cache = new Map<string, ArtAsset>();

/**
 * Loads and caches an art image from /art/<filename> with instant synchronous lookup
 * for 60fps canvas render loops.
 */
export function getArtImage(url: string): ArtAsset {
  const existing = cache.get(url);
  if (existing) return existing;

  const img = new Image();
  const entry: ArtAsset = { img, loaded: false, failed: false };
  cache.set(url, entry);

  img.onload = () => {
    entry.loaded = true;
  };
  img.onerror = () => {
    entry.failed = true;
    console.warn(`Failed to load artwork asset: ${url}`);
  };
  img.src = url;
  return entry;
}

/**
 * Draws an image covering (dx, dy, dw, dh) without distortion (object-fit: cover).
 */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const targetRatio = dw / dh;
  const srcRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (srcRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) * 0.5;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}
