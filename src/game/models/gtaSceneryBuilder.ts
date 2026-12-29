import * as THREE from 'three';

let cachedWetRoughness: THREE.CanvasTexture | null = null;
let cachedTurfTex: THREE.CanvasTexture | null = null;
let cachedDesertTex: THREE.CanvasTexture | null = null;
let cachedSaltTex: THREE.CanvasTexture | null = null;
let cachedUrbanPlazaTex: THREE.CanvasTexture | null = null;
let cachedOceanTex: THREE.CanvasTexture | null = null;
let cachedBeachSandTex: THREE.CanvasTexture | null = null;
const cachedSkyscraperTextures = new Map<string, THREE.CanvasTexture>();
const cachedBillboardTextures = new Map<string, THREE.CanvasTexture>();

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
    ctx.fillStyle = '#1b3b1e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16000; i++) {
      const r = 18 + Math.floor(Math.random() * 28);
      const g = 52 + Math.floor(Math.random() * 48);
      const b = 18 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
    }
    cachedTurfTex = new THREE.CanvasTexture(c);
    cachedTurfTex.wrapS = THREE.RepeatWrapping;
    cachedTurfTex.wrapT = THREE.RepeatWrapping;
    cachedTurfTex.repeat.set(40, 40);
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
    bg.addColorStop(0.5, '#312e81');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    for (let x = 14; x < 242; x += 22) {
      for (let y = 14; y < 498; y += 26) {
        const rand = ((x * 31 + y * 17) % 100) / 100;
        if (rand > 0.28) {
          ctx.fillStyle =
            rand > 0.82
              ? 'rgba(244, 114, 182, 0.92)'
              : rand > 0.58
              ? 'rgba(34, 211, 238, 0.85)'
              : 'rgba(253, 224, 71, 0.88)';
          ctx.fillRect(x, y, 14, 18);
        } else {
          ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
          ctx.fillRect(x, y, 14, 18);
        }
      }
    }
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 480, 256, 8);
  } else if (variant === 'tokyo-night') {
    ctx.fillStyle = '#070a14';
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 14; x < 242; x += 22) {
      for (let y = 14; y < 498; y += 24) {
        const rand = ((x * 19 + y * 29) % 100) / 100;
        if (rand > 0.34) {
          ctx.fillStyle = rand > 0.62 ? 'rgba(254, 240, 138, 0.9)' : 'rgba(56, 189, 248, 0.88)';
          ctx.fillRect(x, y, 15, 16);
        }
      }
    }
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(0, 472, 256, 12);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 12; x < 244; x += 22) {
      for (let y = 12; y < 500; y += 24) {
        ctx.fillStyle = (x + y) % 44 === 0 ? 'rgba(186, 230, 253, 0.72)' : 'rgba(148, 163, 184, 0.45)';
        ctx.fillRect(x, y, 16, 17);
      }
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

export function addPalmTreeInstancedBatch(
  root: THREE.Group,
  positions: { x: number; z: number; scale: number; yaw: number }[]
) {
  if (positions.length === 0) return;

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 8.8, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.92 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);

  const crownGeo = new THREE.ConeGeometry(2.9, 1.4, 7);
  crownGeo.rotateX(Math.PI);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, positions.length);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    dummy.position.set(p.x, 4.4 * p.scale, p.z);
    dummy.rotation.set(0.05, p.yaw, 0.04);
    dummy.scale.set(p.scale, p.scale, p.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x + 0.25 * p.scale, 8.8 * p.scale, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.set(p.scale, p.scale, p.scale);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  root.add(trunkInst);
  root.add(crownInst);
}

export function addCitySkylineBatch(
  root: THREE.Group,
  placements: { x: number; z: number; w: number; h: number; d: number; yaw: number; colorHex?: number }[],
  variant: 'vice-sunset' | 'tokyo-night' | 'glass-day'
) {
  if (placements.length === 0) return;
  const tex = getSkyscraperFacadeTexture(variant);
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const towerMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: variant === 'glass-day' ? 0.22 : 0.78,
    roughness: 0.35,
    metalness: 0.55,
  });
  const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, placements.length);

  const neonCapGeo = new THREE.BoxGeometry(1.03, 1.0, 1.03);
  const neonCapMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const neonCapInst = new THREE.InstancedMesh(neonCapGeo, neonCapMat, placements.length);

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const capPalette = [0xf43f5e, 0x22d3ee, 0xfbbf24, 0xc084fc, 0x34d399];

  for (let i = 0; i < placements.length; i++) {
    const b = placements[i];
    dummy.position.set(b.x, b.h * 0.5, b.z);
    dummy.rotation.set(0, b.yaw, 0);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);

    if (b.colorHex !== undefined) {
      c.setHex(b.colorHex);
      towerInst.setColorAt(i, c);
    }

    dummy.position.set(b.x, b.h + 0.55, b.z);
    dummy.scale.set(b.w, 1.1, b.d);
    dummy.updateMatrix();
    neonCapInst.setMatrixAt(i, dummy.matrix);
    c.setHex(capPalette[i % capPalette.length]);
    neonCapInst.setColorAt(i, c);
  }
  towerInst.instanceMatrix.needsUpdate = true;
  if (towerInst.instanceColor) towerInst.instanceColor.needsUpdate = true;
  towerInst.computeBoundingSphere();

  neonCapInst.instanceMatrix.needsUpdate = true;
  if (neonCapInst.instanceColor) neonCapInst.instanceColor.needsUpdate = true;
  neonCapInst.computeBoundingSphere();

  root.add(towerInst);
  root.add(neonCapInst);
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

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lightCount);
  const armInst = new THREE.InstancedMesh(armGeo, poleMat, lightCount);
  const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, lightCount);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < lightCount; i++) {
    const t = i / lightCount;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const norm = new THREE.Vector3().crossVectors(tan, up).normalize();
    const side = i % 2 === 0 ? 1 : -1;
    const polePos = pt.clone().addScaledVector(norm, side * (trackWidth * 0.5 + 2.8));
    const yaw = Math.atan2(norm.x * -side, norm.z * -side);

    dummy.position.set(polePos.x, 4.3, polePos.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const armCenter = polePos.clone().addScaledVector(norm, -side * 1.15);
    dummy.position.set(armCenter.x, 8.5, armCenter.z);
    dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    dummy.updateMatrix();
    armInst.setMatrixAt(i, dummy.matrix);

    const lampCenter = polePos.clone().addScaledVector(norm, -side * 2.1);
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
