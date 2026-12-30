import * as THREE from 'three';

interface CachedPhotoTexture {
  map: THREE.CanvasTexture;
  sampledBodyHex: string;
  sampledAccentHex: string;
}

const textureCache = new Map<string, CachedPhotoTexture>();
const inflightMap = new Map<string, Promise<CachedPhotoTexture | null>>();

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function buildAutomotiveBodyCanvasTexture(
  primary: [number, number, number],
  secondary: [number, number, number],
  accent: [number, number, number]
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 256, 256);
  baseGrad.addColorStop(0, toHex(primary[0] * 1.06, primary[1] * 1.06, primary[2] * 1.06));
  baseGrad.addColorStop(0.5, toHex(primary[0], primary[1], primary[2]));
  baseGrad.addColorStop(1, toHex(secondary[0] * 0.88, secondary[1] * 0.88, secondary[2] * 0.88));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6; i++) {
    const y = i * 44 + 8;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, y, 256, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(0, y + 2, 256, 1);
  }

  ctx.fillStyle = toHex(accent[0], accent[1], accent[2]);
  ctx.globalAlpha = 0.24;
  ctx.fillRect(0, 108, 256, 12);
  ctx.fillRect(0, 128, 256, 24);
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.fillRect(42, 34, 68, 4);
  ctx.fillRect(146, 34, 68, 4);
  ctx.fillRect(42, 214, 68, 4);
  ctx.fillRect(146, 214, 68, 4);
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function sampleCarPhotoPalette(img: HTMLImageElement): {
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
} {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, 48, 48);
  const data = ctx.getImageData(8, 12, 32, 26).data;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let wSum = 0;
  let bestSat = -1;
  let accent: [number, number, number] = [239, 68, 68];

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    const weight = 0.4 + sat * 1.4;
    if (luma > 18 && luma < 245) {
      rSum += r * weight;
      gSum += g * weight;
      bSum += b * weight;
      wSum += weight;
    }
    if (sat > bestSat && luma > 40 && luma < 220) {
      bestSat = sat;
      accent = [r, g, b];
    }
  }

  const primary: [number, number, number] =
    wSum > 0 ? [rSum / wSum, gSum / wSum, bSum / wSum] : [180, 190, 205];
  const secondary = mixRgb(primary, [20, 28, 42], 0.35);
  return { primary, secondary, accent };
}

export async function fetchCarPhotoBodyTexture(
  carId: string,
  carName: string,
  brand: string
): Promise<CachedPhotoTexture | null> {
  const existing = textureCache.get(carId);
  if (existing) return existing;

  const inflight = inflightMap.get(carId);
  if (inflight) return inflight;

  const promise = (async (): Promise<CachedPhotoTexture | null> => {
    try {
      const metaRes = await fetch(
        `/api/car-photo?q=${encodeURIComponent(carName)}&brand=${encodeURIComponent(brand)}`
      );
      if (!metaRes.ok) return null;
      const meta = (await metaRes.json()) as { url?: string | null };
      if (!meta.url) return null;

      const proxyUrl = `/api/car-photo-proxy?url=${encodeURIComponent(meta.url)}`;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const loaded = await new Promise<boolean>((resolve) => {
        const timer = window.setTimeout(() => resolve(false), 5000);
        img.onload = () => {
          window.clearTimeout(timer);
          resolve(true);
        };
        img.onerror = () => {
          window.clearTimeout(timer);
          resolve(false);
        };
        img.src = proxyUrl;
      });
      if (!loaded) return null;

      const { primary, secondary, accent } = sampleCarPhotoPalette(img);
      const map = buildAutomotiveBodyCanvasTexture(
        mixRgb([255, 255, 255], primary, 0.35),
        mixRgb([220, 226, 236], secondary, 0.35),
        accent
      );
      const entry: CachedPhotoTexture = {
        map,
        sampledBodyHex: toHex(primary[0], primary[1], primary[2]),
        sampledAccentHex: toHex(accent[0], accent[1], accent[2]),
      };
      textureCache.set(carId, entry);
      return entry;
    } catch {
      return null;
    } finally {
      inflightMap.delete(carId);
    }
  })();

  inflightMap.set(carId, promise);
  return promise;
}
