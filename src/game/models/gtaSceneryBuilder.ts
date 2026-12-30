import * as THREE from 'three';

let cachedWetRoughness: THREE.CanvasTexture | null = null;
let cachedTurfTex: THREE.CanvasTexture | null = null;
let cachedDesertTex: THREE.CanvasTexture | null = null;
let cachedSaltTex: THREE.CanvasTexture | null = null;
let cachedUrbanPlazaTex: THREE.CanvasTexture | null = null;
let cachedOceanTex: THREE.CanvasTexture | null = null;
let cachedBeachSandTex: THREE.CanvasTexture | null = null;
let cachedSnowTex: THREE.CanvasTexture | null = null;
const cachedSkyscraperTextures = new Map<string, THREE.CanvasTexture>();
const cachedBillboardTextures = new Map<string, THREE.CanvasTexture>();

export function computeLoopSignedArea(points: { x: number; z: number }[]): number {
  let area = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    area += a.x * b.z - b.x * a.z;
  }
  return area * 0.5;
}

export function getOutwardNormal(tangent: THREE.Vector3, signedArea: number): THREE.Vector3 {
  const n = new THREE.Vector3(-tangent.z, 0, tangent.x);
  if (n.lengthSq() > 1e-8) n.normalize();
  return signedArea >= 0 ? n.negate() : n;
}

export function isPointInsideLoop(x: number, z: number, points: { x: number; z: number }[]): boolean {
  let inside = false;
  const n = points.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = points[i].x;
    const zi = points[i].z;
    const xj = points[j].x;
    const zj = points[j].z;
    const intersect =
      zi > z !== zj > z &&
      x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function minDistanceToLoop(x: number, z: number, points: { x: number; z: number }[]): number {
  let minSq = Infinity;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const abLenSq = abx * abx + abz * abz;
    let t = 0;
    if (abLenSq > 1e-8) {
      t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / abLenSq));
    }
    const px = a.x + t * abx;
    const pz = a.z + t * abz;
    const dx = x - px;
    const dz = z - pz;
    const sq = dx * dx + dz * dz;
    if (sq < minSq) minSq = sq;
  }
  return Math.sqrt(minSq);
}

export function isOutsideTrackSafe(
  x: number,
  z: number,
  points: { x: number; z: number }[],
  minClearance: number
): boolean {
  if (points.length < 3) return true;
  if (isPointInsideLoop(x, z, points)) return false;
  return minDistanceToLoop(x, z, points) >= minClearance;
}

export function isBuildingOutsideTrackSafe(
  x: number,
  z: number,
  w: number,
  d: number,
  yaw: number,
  points: { x: number; z: number }[],
  roadClearance: number,
  footprintScale = 1.12
): boolean {
  if (points.length < 3) return true;
  const hw = w * footprintScale * 0.5;
  const hd = d * footprintScale * 0.5;
  const halfDiag = Math.hypot(hw, hd);
  if (isPointInsideLoop(x, z, points)) return false;
  if (minDistanceToLoop(x, z, points) < roadClearance + halfDiag) return false;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ];
  for (let i = 0; i < corners.length; i++) {
    const lx = corners[i][0];
    const lz = corners[i][1];
    const wx = x + lx * cosY + lz * sinY;
    const wz = z - lx * sinY + lz * cosY;
    if (!isOutsideTrackSafe(wx, wz, points, roadClearance)) return false;
  }
  return true;
}

export function findSafeOuterPosition(
  basePt: THREE.Vector3,
  outwardNorm: THREE.Vector3,
  points: { x: number; z: number }[],
  minDist: number,
  minClearance: number,
  maxExtraDist = 140
): THREE.Vector3 | null {
  for (let extra = 0; extra <= maxExtraDist; extra += 14) {
    const x = basePt.x + outwardNorm.x * (minDist + extra);
    const z = basePt.z + outwardNorm.z * (minDist + extra);
    if (isOutsideTrackSafe(x, z, points, minClearance)) {
      return new THREE.Vector3(x, 0, z);
    }
  }
  return null;
}

export function findSafeOuterBuildingPosition(
  basePt: THREE.Vector3,
  outwardNorm: THREE.Vector3,
  points: { x: number; z: number }[],
  w: number,
  d: number,
  yaw: number,
  minDist: number,
  roadClearance: number,
  maxExtraDist = 220,
  footprintScale = 1.12
): THREE.Vector3 | null {
  const halfDiag = Math.hypot(w * footprintScale * 0.5, d * footprintScale * 0.5);
  const startDist = Math.max(minDist, roadClearance + halfDiag + 4);
  for (let extra = 0; extra <= maxExtraDist; extra += 14) {
    const x = basePt.x + outwardNorm.x * (startDist + extra);
    const z = basePt.z + outwardNorm.z * (startDist + extra);
    if (isBuildingOutsideTrackSafe(x, z, w, d, yaw, points, roadClearance, footprintScale)) {
      return new THREE.Vector3(x, 0, z);
    }
  }
  return null;
}

export function getLoopBounds(points: { x: number; z: number }[]): {
  cx: number;
  cz: number;
  maxRadius: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  let maxR = 120;
  for (let i = 0; i < points.length; i++) {
    const r = Math.hypot(points[i].x - cx, points[i].z - cz);
    if (r > maxR) maxR = r;
  }
  return { cx, cz, maxRadius: maxR };
}

export function getWetRoughnessMap(): THREE.CanvasTexture {
  if (cachedWetRoughness) return cachedWetRoughness;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6000; i++) {
    const v = 135 + Math.floor(Math.random() * 95);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  for (let i = 0; i < 18; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rx = 22 + Math.random() * 55;
    const ry = 35 + Math.random() * 85;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(38, 38, 38, 0.72)');
    grad.addColorStop(0.65, 'rgba(72, 72, 72, 0.45)');
    grad.addColorStop(1, 'rgba(180, 180, 180, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, Math.random() * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedWetRoughness = tex;
  return tex;
}

export function getTexturedBiomeGround(biome: string): THREE.MeshStandardMaterial {
  if (biome === 'canyon') {
    if (!cachedDesertTex) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 14000; i++) {
        const r = 135 + Math.floor(Math.random() * 55);
        const g = 50 + Math.floor(Math.random() * 35);
        const b = 15 + Math.floor(Math.random() * 20);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
      }
      ctx.strokeStyle = 'rgba(124, 45, 18, 0.35)';
      ctx.lineWidth = 4;
      for (let y = 0; y < 512; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(160, y + 12, 340, y - 12, 512, y);
        ctx.stroke();
      }
      cachedDesertTex = new THREE.CanvasTexture(c);
      cachedDesertTex.wrapS = THREE.RepeatWrapping;
      cachedDesertTex.wrapT = THREE.RepeatWrapping;
      cachedDesertTex.repeat.set(36, 36);
      cachedDesertTex.colorSpace = THREE.SRGBColorSpace;
    }
    return new THREE.MeshStandardMaterial({ map: cachedDesertTex, roughness: 0.94, metalness: 0.02 });
  }

  if (biome === 'snow') {
    if (!cachedSnowTex) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#dbe7f3';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 10000; i++) {
        const v = 210 + Math.floor(Math.random() * 42);
        ctx.fillStyle = `rgb(${v - 6},${v},${Math.min(255, v + 8)})`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
      cachedSnowTex = new THREE.CanvasTexture(c);
      cachedSnowTex.wrapS = THREE.RepeatWrapping;
      cachedSnowTex.wrapT = THREE.RepeatWrapping;
      cachedSnowTex.repeat.set(32, 32);
      cachedSnowTex.colorSpace = THREE.SRGBColorSpace;
    }
    return new THREE.MeshStandardMaterial({ map: cachedSnowTex, roughness: 0.88, metalness: 0.03 });
  }

  if (biome === 'salt') {
    if (!cachedSaltTex) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ebe8de';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(205, 198, 180, 0.65)';
      ctx.lineWidth = 2;
      for (let y = 0; y < 512; y += 44) {
        for (let x = 0; x < 512; x += 44) {
          ctx.strokeRect(x + ((y / 44) % 2) * 22, y, 42, 42);
        }
      }
      for (let i = 0; i < 6000; i++) {
        const v = 220 + Math.floor(Math.random() * 35);
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
      cachedSaltTex = new THREE.CanvasTexture(c);
      cachedSaltTex.wrapS = THREE.RepeatWrapping;
      cachedSaltTex.wrapT = THREE.RepeatWrapping;
      cachedSaltTex.repeat.set(42, 42);
      cachedSaltTex.colorSpace = THREE.SRGBColorSpace;
    }
    return new THREE.MeshStandardMaterial({ map: cachedSaltTex, roughness: 0.85, metalness: 0.05 });
  }

  if (biome === 'night-city' || biome === 'coastal') {
    if (!cachedUrbanPlazaTex) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = biome === 'night-city' ? '#111827' : '#334155';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      for (let i = 0; i < 5000; i++) {
        const g = 28 + Math.floor(Math.random() * 30);
        ctx.fillStyle = `rgb(${g},${g + 4},${g + 12})`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
      cachedUrbanPlazaTex = new THREE.CanvasTexture(c);
      cachedUrbanPlazaTex.wrapS = THREE.RepeatWrapping;
      cachedUrbanPlazaTex.wrapT = THREE.RepeatWrapping;
      cachedUrbanPlazaTex.repeat.set(50, 50);
      cachedUrbanPlazaTex.colorSpace = THREE.SRGBColorSpace;
    }
    return new THREE.MeshStandardMaterial({
      map: cachedUrbanPlazaTex,
      roughnessMap: getWetRoughnessMap(),
      roughness: 0.72,
      metalness: 0.14,
    });
  }

  if (!cachedTurfTex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1d4420';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? 'rgba(42, 92, 38, 0.25)' : 'rgba(20, 52, 22, 0.22)';
      ctx.fillRect(x, 0, 32, 512);
    }
    for (let i = 0; i < 18000; i++) {
      const r = 20 + Math.floor(Math.random() * 30);
      const g = 58 + Math.floor(Math.random() * 52);
      const b = 18 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
    }
    cachedTurfTex = new THREE.CanvasTexture(c);
    cachedTurfTex.wrapS = THREE.RepeatWrapping;
    cachedTurfTex.wrapT = THREE.RepeatWrapping;
    cachedTurfTex.repeat.set(42, 42);
    cachedTurfTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({ map: cachedTurfTex, roughness: 0.92, metalness: 0.02 });
}

export function getOceanWaterTexture(): THREE.CanvasTexture {
  if (cachedOceanTex) return cachedOceanTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(186, 230, 253, 0.25)' : 'rgba(12, 74, 110, 0.3)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 16 + Math.random() * 24, 2);
  }
  cachedOceanTex = new THREE.CanvasTexture(c);
  cachedOceanTex.wrapS = THREE.RepeatWrapping;
  cachedOceanTex.wrapT = THREE.RepeatWrapping;
  cachedOceanTex.repeat.set(16, 48);
  cachedOceanTex.colorSpace = THREE.SRGBColorSpace;
  return cachedOceanTex;
}

export function getBeachSandTexture(): THREE.CanvasTexture {
  if (cachedBeachSandTex) return cachedBeachSandTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e7cf9d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8000; i++) {
    const shade = 200 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgb(${shade},${shade - 24},${shade - 70})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  cachedBeachSandTex = new THREE.CanvasTexture(c);
  cachedBeachSandTex.wrapS = THREE.RepeatWrapping;
  cachedBeachSandTex.wrapT = THREE.RepeatWrapping;
  cachedBeachSandTex.repeat.set(8, 38);
  cachedBeachSandTex.colorSpace = THREE.SRGBColorSpace;
  return cachedBeachSandTex;
}

export function getSkyscraperFacadeTexture(variant: 'vice-sunset' | 'tokyo-night' | 'glass-day'): THREE.CanvasTexture {
  const existing = cachedSkyscraperTextures.get(variant);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (variant === 'vice-sunset') {
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.5, '#272b4e');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    for (let x = 12; x < 244; x += 20) {
      for (let y = 12; y < 498; y += 22) {
        const rand = ((x * 31 + y * 17) % 100) / 100;
        if (rand > 0.34) {
          ctx.fillStyle =
            rand > 0.85
              ? 'rgba(244, 114, 182, 0.85)'
              : rand > 0.62
              ? 'rgba(103, 232, 249, 0.78)'
              : 'rgba(253, 224, 71, 0.82)';
          ctx.fillRect(x, y, 13, 14);
        } else {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.58)';
          ctx.fillRect(x, y, 13, 14);
        }
      }
    }
    ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
    for (let x = 0; x < 256; x += 64) {
      ctx.fillRect(x, 0, 4, 512);
    }
  } else if (variant === 'tokyo-night') {
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 12; x < 244; x += 18) {
      for (let y = 10; y < 502; y += 20) {
        const rand = ((x * 19 + y * 29) % 100) / 100;
        if (rand > 0.38) {
          ctx.fillStyle = rand > 0.65 ? 'rgba(254, 240, 138, 0.88)' : 'rgba(125, 211, 252, 0.84)';
          ctx.fillRect(x, y, 12, 13);
        } else {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
          ctx.fillRect(x, y, 12, 13);
        }
      }
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(0, 0, 256, 6);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.35)';
    ctx.fillRect(0, 476, 256, 8);
  } else {
    ctx.fillStyle = '#2a3647';
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 12; x < 244; x += 22) {
      for (let y = 12; y < 500; y += 24) {
        ctx.fillStyle = (x + y) % 44 === 0 ? 'rgba(186, 230, 253, 0.75)' : 'rgba(148, 163, 184, 0.42)';
        ctx.fillRect(x, y, 16, 16);
      }
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (let y = 0; y < 512; y += 96) {
      ctx.fillRect(0, y, 256, 5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSkyscraperTextures.set(variant, tex);
  return tex;
}

export function getNeonBillboardTexture(label: string, accent: string): THREE.CanvasTexture {
  const key = `${label}__${accent}`;
  const existing = cachedBillboardTextures.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBillboardTextures.set(key, tex);
  return tex;
}

export function addRealisticForestBatch(
  root: THREE.Group,
  placements: { x: number; z: number; scale: number; yaw: number; variant?: 'pine' | 'broadleaf' }[],
  biome: string = 'gp'
) {
  if (placements.length === 0) return;

  const count = placements.length;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 4.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.94, metalness: 0.02 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);

  const tier1Geo =
    biome === 'gp'
      ? new THREE.DodecahedronGeometry(2.85, 0)
      : new THREE.ConeGeometry(3.0, 4.4, 7);
  const tier2Geo =
    biome === 'gp'
      ? new THREE.DodecahedronGeometry(2.15, 0)
      : new THREE.ConeGeometry(2.2, 4.0, 7);
  const tier3Geo =
    biome === 'gp'
      ? new THREE.DodecahedronGeometry(1.45, 0)
      : new THREE.ConeGeometry(1.4, 3.2, 7);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
  });

  const tier1Inst = new THREE.InstancedMesh(tier1Geo, leafMat, count);
  const tier2Inst = new THREE.InstancedMesh(tier2Geo, leafMat, count);
  const tier3Inst = new THREE.InstancedMesh(tier3Geo, leafMat, count);

  const palette =
    biome === 'snow'
      ? [0xdbe7f3, 0xc7d7e6, 0x335c50, 0x476b5f]
      : biome === 'canyon'
      ? [0x5c6f3e, 0x4a5d32, 0x6b7f44, 0x3d4d2a]
      : biome === 'alpine'
      ? [0x14452f, 0x1b543a, 0x0f3b26, 0x245e3d]
      : [0x1f5c2d, 0x276e35, 0x1b4f26, 0x367335, 0x2e642d];

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const p = placements[i];
    const s = p.scale;
    const tiltX = Math.sin(p.yaw * 1.7) * 0.04;
    const tiltZ = Math.cos(p.yaw * 1.3) * 0.04;

    dummy.position.set(p.x, 2.15 * s, p.z);
    dummy.rotation.set(tiltX, p.yaw, tiltZ);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    const isBroad = biome === 'gp' || p.variant === 'broadleaf';
    const baseColor = palette[i % palette.length];
    color.setHex(baseColor);

    if (isBroad) {
      dummy.position.set(p.x, 5.2 * s, p.z);
      dummy.rotation.set(0.1, p.yaw, 0.05);
      dummy.scale.set(s * 1.05, s * 0.88, s * 1.0);
      dummy.updateMatrix();
      tier1Inst.setMatrixAt(i, dummy.matrix);
      tier1Inst.setColorAt(i, color);

      dummy.position.set(p.x + 0.75 * s * Math.cos(p.yaw), 6.2 * s, p.z + 0.75 * s * Math.sin(p.yaw));
      dummy.rotation.set(-0.08, p.yaw + 1.1, 0.08);
      dummy.scale.set(s * 0.92, s * 0.84, s * 0.92);
      dummy.updateMatrix();
      tier2Inst.setMatrixAt(i, dummy.matrix);
      tier2Inst.setColorAt(i, color.clone().offsetHSL(0.01, 0.03, 0.04));

      dummy.position.set(p.x - 0.5 * s * Math.cos(p.yaw), 7.2 * s, p.z - 0.5 * s * Math.sin(p.yaw));
      dummy.rotation.set(0.05, p.yaw + 2.2, -0.06);
      dummy.scale.set(s * 0.85, s * 0.8, s * 0.85);
      dummy.updateMatrix();
      tier3Inst.setMatrixAt(i, dummy.matrix);
      tier3Inst.setColorAt(i, color.clone().offsetHSL(0.01, 0.02, 0.08));
    } else {
      dummy.position.set(p.x, 4.3 * s, p.z);
      dummy.rotation.set(tiltX, p.yaw, tiltZ);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      tier1Inst.setMatrixAt(i, dummy.matrix);
      tier1Inst.setColorAt(i, color);

      dummy.position.set(p.x, 6.6 * s, p.z);
      dummy.rotation.set(tiltX, p.yaw + 0.5, tiltZ);
      dummy.scale.set(s * 0.96, s, s * 0.96);
      dummy.updateMatrix();
      tier2Inst.setMatrixAt(i, dummy.matrix);
      tier2Inst.setColorAt(i, color.clone().offsetHSL(0, 0, 0.04));

      dummy.position.set(p.x, 8.7 * s, p.z);
      dummy.rotation.set(tiltX, p.yaw + 1.0, tiltZ);
      dummy.scale.set(s * 0.9, s, s * 0.9);
      dummy.updateMatrix();
      tier3Inst.setMatrixAt(i, dummy.matrix);
      tier3Inst.setColorAt(i, biome === 'snow' ? new THREE.Color(0xeaf2f8) : color.clone().offsetHSL(0, 0, 0.07));
    }
  }

  for (const inst of [trunkInst, tier1Inst, tier2Inst, tier3Inst]) {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  }
}

export function addPalmTreeInstancedBatch(
  root: THREE.Group,
  positions: { x: number; z: number; scale: number; yaw: number }[]
) {
  if (positions.length === 0) return;

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 9.2, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c593c, roughness: 0.92, metalness: 0.02 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);

  const frondGeo = new THREE.BoxGeometry(0.65, 0.08, 4.2);
  frondGeo.translate(0, 0, 2.0);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.02 });
  const frondsPerTree = 6;
  const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, positions.length * frondsPerTree);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palmPalette = [0x15803d, 0x1e8f46, 0x2a7a34, 0x166534];

  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    const leanX = Math.sin(p.yaw) * 0.08;
    const leanZ = Math.cos(p.yaw) * 0.06;
    dummy.position.set(p.x, 4.5 * p.scale, p.z);
    dummy.rotation.set(leanX, p.yaw, leanZ);
    dummy.scale.set(p.scale, p.scale, p.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    const topX = p.x + Math.sin(leanZ) * -4.2 * p.scale;
    const topZ = p.z + Math.sin(leanX) * 4.2 * p.scale;
    const topY = 9.0 * p.scale;

    color.setHex(palmPalette[i % palmPalette.length]);
    for (let f = 0; f < frondsPerTree; f++) {
      const fYaw = p.yaw + (f / frondsPerTree) * Math.PI * 2;
      const droop = 0.28 + (f % 2) * 0.22;
      dummy.position.set(topX, topY, topZ);
      dummy.rotation.set(droop, fYaw, 0);
      dummy.scale.set(p.scale, p.scale, p.scale * (0.9 + (f % 2) * 0.18));
      dummy.updateMatrix();
      const idx = i * frondsPerTree + f;
      frondInst.setMatrixAt(idx, dummy.matrix);
      frondInst.setColorAt(idx, color.clone().offsetHSL(0, 0, (f % 2) * 0.05));
    }
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  frondInst.instanceMatrix.needsUpdate = true;
  if (frondInst.instanceColor) frondInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  frondInst.computeBoundingSphere();
  root.add(trunkInst);
  root.add(frondInst);
}

export function addCitySkylineBatch(
  root: THREE.Group,
  placements: { x: number; z: number; w: number; h: number; d: number; yaw: number; colorHex?: number }[],
  variant: 'vice-sunset' | 'tokyo-night' | 'glass-day'
) {
  if (placements.length === 0) return;
  const tex = getSkyscraperFacadeTexture(variant);
  const podiumGeo = new THREE.BoxGeometry(1.12, 1, 1.12);
  const podiumMat = new THREE.MeshStandardMaterial({
    color: variant === 'glass-day' ? 0x334155 : 0x161d2e,
    roughness: 0.72,
    metalness: 0.2,
  });
  const podiumInst = new THREE.InstancedMesh(podiumGeo, podiumMat, placements.length);

  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const towerMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: variant === 'glass-day' ? 0.18 : 0.74,
    roughness: 0.3,
    metalness: 0.6,
  });
  const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, placements.length);

  const roofGeo = new THREE.BoxGeometry(0.62, 1, 0.62);
  const roofMat = new THREE.MeshStandardMaterial({
    color: variant === 'glass-day' ? 0x475569 : 0x1e293b,
    roughness: 0.58,
    metalness: 0.42,
  });
  const roofInst = new THREE.InstancedMesh(roofGeo, roofMat, placements.length);

  const accentGeo = new THREE.BoxGeometry(1.02, 0.55, 1.02);
  const accentMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const accentInst = new THREE.InstancedMesh(accentGeo, accentMat, placements.length);

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const accentPalette =
    variant === 'glass-day'
      ? [0x94a3b8, 0x64748b, 0x38bdf8]
      : [0x38bdf8, 0xf43f5e, 0xfbbf24, 0x67e8f9];

  for (let i = 0; i < placements.length; i++) {
    const b = placements[i];
    const podiumH = Math.min(9, Math.max(4.5, b.h * 0.14));
    const upperH = Math.max(6, b.h - podiumH);
    const roofH = Math.min(5, Math.max(2.2, b.h * 0.08));

    dummy.position.set(b.x, podiumH * 0.5, b.z);
    dummy.rotation.set(0, b.yaw, 0);
    dummy.scale.set(b.w, podiumH, b.d);
    dummy.updateMatrix();
    podiumInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, podiumH + upperH * 0.5, b.z);
    dummy.scale.set(b.w, upperH, b.d);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);
    if (b.colorHex !== undefined) {
      c.setHex(b.colorHex);
      towerInst.setColorAt(i, c);
    }

    dummy.position.set(b.x, podiumH + upperH + roofH * 0.5, b.z);
    dummy.scale.set(b.w, roofH, b.d);
    dummy.updateMatrix();
    roofInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, podiumH + upperH + 0.25, b.z);
    dummy.scale.set(b.w, 1, b.d);
    dummy.updateMatrix();
    accentInst.setMatrixAt(i, dummy.matrix);
    c.setHex(accentPalette[i % accentPalette.length]);
    accentInst.setColorAt(i, c);
  }

  for (const inst of [podiumInst, towerInst, roofInst, accentInst]) {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  }
}

export function addHorizonMountainRing(
  root: THREE.Group,
  cx: number,
  cz: number,
  radius: number,
  biome: string
) {
  const segs = 28;
  const peakColor =
    biome === 'canyon'
      ? 0x7c2d12
      : biome === 'snow'
      ? 0x94a3b8
      : biome === 'night-city'
      ? 0x0f172a
      : biome === 'salt'
      ? 0xcbd5e1
      : biome === 'coastal'
      ? 0x334155
      : 0x243b2a;

  const capColor = biome === 'snow' || biome === 'alpine' ? 0xe2e8f0 : biome === 'canyon' ? 0xb45309 : 0x334f38;
  const peakGeo = new THREE.ConeGeometry(radius * 0.24, radius * 0.22, 6);
  const capGeo = new THREE.ConeGeometry(radius * 0.11, radius * 0.085, 6);
  const peakMat = new THREE.MeshStandardMaterial({ color: peakColor, roughness: 0.96, metalness: 0.02 });
  const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.94, metalness: 0.02 });

  const peakInst = new THREE.InstancedMesh(peakGeo, peakMat, segs);
  const capInst = new THREE.InstancedMesh(capGeo, capMat, segs);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const hMul = 0.65 + Math.abs(Math.sin(i * 2.3 + 0.7)) * 0.95;
    const wMul = 0.85 + Math.abs(Math.cos(i * 1.7)) * 0.5;
    const rDist = radius + (i % 3) * 48;
    const x = cx + Math.cos(a) * rDist;
    const z = cz + Math.sin(a) * rDist;
    const h = radius * 0.22 * hMul;

    dummy.position.set(x, h * 0.42 - 4, z);
    dummy.rotation.set(0, a + i * 0.4, 0);
    dummy.scale.set(wMul, hMul, wMul * 0.9);
    dummy.updateMatrix();
    peakInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, h * 0.84 - 4, z);
    dummy.scale.set(wMul * 0.92, hMul * 0.92, wMul * 0.84);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  peakInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  peakInst.computeBoundingSphere();
  capInst.computeBoundingSphere();
  root.add(peakInst);
  root.add(capInst);
}

export function addOuterGrandstand(
  root: THREE.Group,
  pos: THREE.Vector3,
  yaw: number,
  length = 84,
  label = 'SID RACING CIRCUIT',
  accent = '#ef4444'
) {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = yaw;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.12 });
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.1 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.28 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, length), baseMat);
  foundation.position.set(0, 1.1, 0);
  g.add(foundation);

  for (let tier = 0; tier < 4; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(13 - tier * 2.2, 1.6, length - 2), tier % 2 === 0 ? tierMat : seatMat);
    step.position.set(tier * 1.15, 2.8 + tier * 1.55, 0);
    g.add(step);
  }

  for (let z = -length * 0.42; z <= length * 0.42; z += length * 0.21) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 11.4, 8), steelMat);
    col.position.set(5.8, 5.7, z);
    g.add(col);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.7, length + 4), roofMat);
  roof.position.set(1.2, 11.2, 0);
  roof.rotation.z = -0.1;
  g.add(roof);

  const fascia = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(length - 8, 58), 3.1),
    new THREE.MeshBasicMaterial({ map: getNeonBillboardTexture(label, accent) })
  );
  fascia.rotation.y = -Math.PI / 2;
  fascia.position.set(-8.1, 10.6, 0);
  g.add(fascia);

  root.add(g);
}

export function addStreetLightsSpline(
  root: THREE.Group,
  spline: THREE.CatmullRomCurve3,
  trackWidth: number,
  lightCount: number,
  lampHex: number
) {
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.6, 6);
  const armGeo = new THREE.BoxGeometry(2.6, 0.14, 0.14);
  const lampGeo = new THREE.BoxGeometry(0.85, 0.18, 0.36);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const lampMat = new THREE.MeshBasicMaterial({ color: lampHex });

  const samplePts = spline.getPoints(180);
  const signedArea = computeLoopSignedArea(samplePts);

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lightCount);
  const armInst = new THREE.InstancedMesh(armGeo, poleMat, lightCount);
  const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, lightCount);

  const dummy = new THREE.Object3D();

  for (let i = 0; i < lightCount; i++) {
    const t = i / lightCount;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const outNorm = getOutwardNormal(tan, signedArea);
    const polePos = pt.clone().addScaledVector(outNorm, trackWidth * 0.5 + 3.2);
    const yaw = Math.atan2(-outNorm.x, -outNorm.z);

    dummy.position.set(polePos.x, 4.3, polePos.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const armCenter = polePos.clone().addScaledVector(outNorm, -1.15);
    dummy.position.set(armCenter.x, 8.5, armCenter.z);
    dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    dummy.updateMatrix();
    armInst.setMatrixAt(i, dummy.matrix);

    const lampCenter = polePos.clone().addScaledVector(outNorm, -2.1);
    dummy.position.set(lampCenter.x, 8.38, lampCenter.z);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);
  }

  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  lampInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  lampInst.computeBoundingSphere();

  root.add(poleInst);
  root.add(armInst);
  root.add(lampInst);
}
