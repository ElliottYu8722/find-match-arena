/**
 * Client-side background removal & sticker cutout engine.
 * - Preserves existing alpha channel if the user uploads a transparent PNG/WebP
 * - Performs corner-seeded BFS flood-fill background removal with smooth edge feathering
 * - Auto-crops transparent bounding box and resizes to crisp <= 180px PNG/WebP sticker
 */

export interface CutoutOptions {
  removeBackground: boolean;
  tolerance: number; // 0..100
  feather: number; // 0..30
  maxSize?: number;
}

export async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function processStickerCutout(
  img: HTMLImageElement,
  options: CutoutOptions
): { dataUrl: string; hasTransparency: boolean } {
  const maxDim = options.maxSize ?? 180;
  const workMax = 360;

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > workMax || h > workMax) {
    const ratio = Math.min(workMax / w, workMax / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Detect if image already has meaningful transparency
  let transparentPixels = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 240) transparentPixels++;
  }
  const alreadyTransparent = transparentPixels > w * h * 0.03;

  if (options.removeBackground) {
    // Sample 4 corners as background reference seeds
    const corners = [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ];

    // Flood-fill from all 4 edges using BFS
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    // Average corner color from non-transparent corners
    const refColors: Array<[number, number, number]> = [];
    for (const [cx, cy] of corners) {
      const idx = (cy * w + cx) * 4;
      if (data[idx + 3] > 20) {
        refColors.push([data[idx], data[idx + 1], data[idx + 2]]);
      }
      const flat = cy * w + cx;
      if (!visited[flat]) {
        visited[flat] = 1;
        queue[tail++] = flat;
      }
    }

    // Also seed border pixels every 4px so disconnected border areas get cleaned
    for (let x = 0; x < w; x += 4) {
      for (const y of [0, h - 1]) {
        const flat = y * w + x;
        if (!visited[flat]) {
          visited[flat] = 1;
          queue[tail++] = flat;
        }
      }
    }
    for (let y = 0; y < h; y += 4) {
      for (const x of [0, w - 1]) {
        const flat = y * w + x;
        if (!visited[flat]) {
          visited[flat] = 1;
          queue[tail++] = flat;
        }
      }
    }

    const tolDist = (options.tolerance / 100) * 180 + 12;
    const featherDist = tolDist + (options.feather / 30) * 48;

    const minDistToRef = (r: number, g: number, b: number) => {
      if (refColors.length === 0) return 999;
      let best = 999;
      for (const [rr, rg, rb] of refColors) {
        const d = colorDistance(r, g, b, rr, rg, rb);
        if (d < best) best = d;
      }
      return best;
    };

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (head < tail) {
      const flat = queue[head++];
      const x = flat % w;
      const y = (flat - x) / w;
      const idx = flat * 4;
      const alpha = data[idx + 3];
      if (alpha === 0) {
        // Continue flood through transparent pixels
      } else {
        const dist = minDistToRef(data[idx], data[idx + 1], data[idx + 2]);
        if (dist <= tolDist) {
          data[idx + 3] = 0;
        } else if (dist <= featherDist) {
          const factor = (dist - tolDist) / (featherDist - tolDist);
          data[idx + 3] = Math.round(alpha * factor);
          continue; // Do not propagate past feathered boundary
        } else {
          continue;
        }
      }

      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nFlat = ny * w + nx;
          if (!visited[nFlat]) {
            visited[nFlat] = 1;
            queue[tail++] = nFlat;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // Auto-crop to non-transparent bounding box
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let hasContent = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 16) {
        hasContent = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasContent) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const pad = Math.round(Math.max(cropW, cropH) * 0.04);
  const squareSide = Math.max(cropW, cropH) + pad * 2;
  const outSize = Math.min(maxDim, squareSide);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Output canvas unavailable');

  const scale = (outSize - 4) / Math.max(cropW, cropH);
  const drawW = cropW * scale;
  const drawH = cropH * scale;
  const offsetX = (outSize - drawW) / 2;
  const offsetY = (outSize - drawH) / 2;

  outCtx.clearRect(0, 0, outSize, outSize);
  outCtx.drawImage(canvas, minX, minY, cropW, cropH, offsetX, offsetY, drawW, drawH);

  // Prefer webp for compact payload over RTDB, fallback to png
  let dataUrl = outCanvas.toDataURL('image/webp', 0.86);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = outCanvas.toDataURL('image/png');
  }

  return {
    dataUrl,
    hasTransparency: alreadyTransparent || options.removeBackground,
  };
}
