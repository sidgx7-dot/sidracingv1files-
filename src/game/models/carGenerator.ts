import * as THREE from 'three';
import { CarSpec, CarColorPreset } from '../physics/carSpecs';
import {
  resolveCarBlueprint,
  BodyStation,
  CarBlueprint,
  CreaseStyle,
} from './carBlueprint';

export interface BuiltCarModel {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  brakeLightMeshes: THREE.Mesh[];
  headlightMeshes: THREE.Mesh[];
  brakeDiscMeshes: THREE.Mesh[];
  wheels: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  frontWheelSteerPivots: [THREE.Group, THREE.Group];
  spoilerPivot?: THREE.Group;
  exhaustPipes: THREE.Vector3[];
  backfireFlameMesh?: THREE.Mesh;
}

let cachedCarbonTexture: THREE.CanvasTexture | null = null;
let cachedShadowTexture: THREE.CanvasTexture | null = null;
let cachedTreadTexture: THREE.CanvasTexture | null = null;
let cachedVentTexture: THREE.CanvasTexture | null = null;
let cachedRotorTexture: THREE.CanvasTexture | null = null;
let cachedIntercoolerTexture: THREE.CanvasTexture | null = null;
let cachedStainlessTexture: THREE.CanvasTexture | null = null;

function getCarbonTexture(): THREE.CanvasTexture {
  if (cachedCarbonTexture) return cachedCarbonTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) {
    for (let y = 0; y < 64; y += 8) {
      ctx.fillStyle = (x / 8 + y / 8) % 2 === 0 ? '#1e293b' : '#111827';
      ctx.fillRect(x, y, 6, 4);
      ctx.fillStyle = '#2c3c56';
      ctx.fillRect(x + 2, y + 4, 4, 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 10);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedCarbonTexture = texture;
  return texture;
}

function getStainlessTexture(): THREE.CanvasTexture {
  if (cachedStainlessTexture) return cachedStainlessTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const shade = 192 + ((y * 17) % 18) - 9;
    ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
    ctx.fillRect(0, y, 128, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedStainlessTexture = texture;
  return texture;
}

function getVentTexture(): THREE.CanvasTexture {
  if (cachedVentTexture) return cachedVentTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#050609';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#2a2e37';
  for (let y = 2; y < 64; y += 6) {
    ctx.fillRect(2, y, 60, 2);
  }
  for (let x = 2; x < 64; x += 12) {
    ctx.fillRect(x, 0, 2, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedVentTexture = texture;
  return texture;
}

function getIntercoolerTexture(): THREE.CanvasTexture {
  if (cachedIntercoolerTexture) return cachedIntercoolerTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#475569';
  for (let y = 2; y < 64; y += 4) {
    ctx.fillRect(0, y, 128, 1.5);
  }
  ctx.fillStyle = '#334155';
  for (let x = 8; x < 128; x += 16) {
    ctx.fillRect(x, 0, 2, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedIntercoolerTexture = texture;
  return texture;
}

function getRotorTexture(): THREE.CanvasTexture {
  if (cachedRotorTexture) return cachedRotorTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  for (let r = 30; r < 60; r += 6) {
    ctx.beginPath();
    ctx.arc(64, 64, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#1e293b';
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    for (let ring = 0; ring < 3; ring++) {
      const r = 34 + ring * 10;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(ang + ring * 0.14) * r, 64 + Math.sin(ang + ring * 0.14) * r, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedRotorTexture = texture;
  return texture;
}

function getShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTexture) return cachedShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.56)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedShadowTexture = texture;
  return texture;
}

function getTreadTexture(): THREE.CanvasTexture {
  if (cachedTreadTexture) return cachedTreadTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#151518';
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = '#09090b';
  for (let y = 0; y < 128; y += 8) {
    ctx.fillRect(8, y, 14, 3);
    ctx.fillRect(42, y + 4, 14, 3);
    ctx.fillRect(28, y, 8, 5);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedTreadTexture = texture;
  return texture;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleRawStation(stations: BodyStation[], u: number, linear: boolean): BodyStation {
  const clamped = Math.max(stations[0].u, Math.min(stations[stations.length - 1].u, u));
  let idx = 0;
  for (let i = 0; i < stations.length - 1; i++) {
    if (clamped >= stations[i].u && clamped <= stations[i + 1].u) {
      idx = i;
      break;
    }
  }
  const s1 = stations[idx];
  const s2 = stations[Math.min(stations.length - 1, idx + 1)];
  const span = Math.max(1e-5, s2.u - s1.u);
  const t = (clamped - s1.u) / span;

  if (linear) {
    const lerp = (a: number, b: number) => a + (b - a) * t;
    return {
      u: clamped,
      yBot: lerp(s1.yBot, s2.yBot),
      yBelt: lerp(s1.yBelt, s2.yBelt),
      yCrown: lerp(s1.yCrown, s2.yCrown),
      wBot: lerp(s1.wBot, s2.wBot),
      wBelt: lerp(s1.wBelt, s2.wBelt),
      wCrown: lerp(s1.wCrown, s2.wCrown),
    };
  }

  const s0 = stations[Math.max(0, idx - 1)];
  const s3 = stations[Math.min(stations.length - 1, idx + 2)];
  return {
    u: clamped,
    yBot: Math.max(0.01, catmullRom(s0.yBot, s1.yBot, s2.yBot, s3.yBot, t)),
    yBelt: Math.max(0.05, catmullRom(s0.yBelt, s1.yBelt, s2.yBelt, s3.yBelt, t)),
    yCrown: Math.max(0.05, catmullRom(s0.yCrown, s1.yCrown, s2.yCrown, s3.yCrown, t)),
    wBot: Math.max(0.08, catmullRom(s0.wBot, s1.wBot, s2.wBot, s3.wBot, t)),
    wBelt: Math.max(0.09, catmullRom(s0.wBelt, s1.wBelt, s2.wBelt, s3.wBelt, t)),
    wCrown: Math.max(0.06, catmullRom(s0.wCrown, s1.wCrown, s2.wCrown, s3.wCrown, t)),
  };
}

interface WorldSample {
  z: number;
  yBot: number;
  yBelt: number;
  yCrown: number;
  wBot: number;
  wBelt: number;
  wCrown: number;
}

function sampleWorldSurface(
  bp: CarBlueprint,
  bodyLength: number,
  bodyWidth: number,
  rideHeight: number,
  heightScale: number,
  u: number
): WorldSample {
  const s = sampleRawStation(bp.bodyStations, u, bp.crease === 'faceted');
  return {
    z: s.u * bodyLength,
    yBot: rideHeight - 0.08 + s.yBot * heightScale,
    yBelt: rideHeight - 0.08 + s.yBelt * heightScale,
    yCrown: rideHeight - 0.08 + s.yCrown * heightScale,
    wBot: s.wBot * bodyWidth,
    wBelt: s.wBelt * bodyWidth,
    wCrown: s.wCrown * bodyWidth,
  };
}

function buildCrossSectionRing(ws: WorldSample, crease: CreaseStyle, lowDetail: boolean): [number, number][] {
  const { yBot, yBelt, yCrown, wBot, wBelt, wCrown } = ws;
  const hSide = Math.max(0.02, yBelt - yBot);

  if (crease === 'faceted') {
    return [
      [0, yBot],
      [wBot, yBot],
      [wBelt, yBot + hSide * 0.55],
      [wBelt * 0.99, yBelt],
      [wCrown, yCrown],
      [0, yCrown],
      [-wCrown, yCrown],
      [-wBelt * 0.99, yBelt],
      [-wBelt, yBot + hSide * 0.55],
      [-wBot, yBot],
    ];
  }

  const shoulderSoft = crease === 'smooth' ? 0.94 : crease === 'sculpted' ? 0.97 : 0.995;
  const doorMidIn = crease === 'smooth' ? 1.03 : crease === 'sculpted' ? 1.01 : 1.0;
  const beltDrop = crease === 'smooth' ? 0.96 : 0.99;

  if (lowDetail) {
    return [
      [0, yBot],
      [wBot * 0.96, yBot],
      [wBelt, yBot + hSide * 0.48],
      [wBelt * shoulderSoft, yBelt],
      [wCrown * 0.92, yCrown + (yBelt - yCrown) * 0.14],
      [0, yCrown],
      [-wCrown * 0.92, yCrown + (yBelt - yCrown) * 0.14],
      [-wBelt * shoulderSoft, yBelt],
      [-wBelt, yBot + hSide * 0.48],
      [-wBot * 0.96, yBot],
    ];
  }

  const crownLift = yCrown - yBelt;
  return [
    [0, yBot],
    [wBot * 0.88, yBot],
    [wBot, yBot + hSide * 0.12],
    [wBelt * doorMidIn, yBot + hSide * 0.52],
    [wBelt * shoulderSoft, yBelt * beltDrop + yBot * (1 - beltDrop)],
    [wBelt * 0.95, yBelt],
    [wCrown + (wBelt - wCrown) * 0.46, yBelt + crownLift * 0.36],
    [wCrown * 0.72, yCrown - crownLift * 0.08],
    [0, yCrown],
    [-wCrown * 0.72, yCrown - crownLift * 0.08],
    [-(wCrown + (wBelt - wCrown) * 0.46), yBelt + crownLift * 0.36],
    [-wBelt * 0.95, yBelt],
    [-wBelt * shoulderSoft, yBelt * beltDrop + yBot * (1 - beltDrop)],
    [-wBelt * doorMidIn, yBot + hSide * 0.52],
    [-wBot, yBot + hSide * 0.12],
    [-wBot * 0.88, yBot],
  ];
}

function buildLoftedHullGeometry(
  bp: CarBlueprint,
  bodyLength: number,
  bodyWidth: number,
  rideHeight: number,
  heightScale: number,
  lowDetail: boolean
): THREE.BufferGeometry {
  const sampleCount =
    bp.crease === 'faceted'
      ? bp.bodyStations.length
      : lowDetail
      ? 11
      : 23;

  const rings: [number, number][][] = [];
  const zs: number[] = [];

  for (let i = 0; i < sampleCount; i++) {
    const u =
      bp.crease === 'faceted'
        ? bp.bodyStations[i].u
        : -0.5 + i / (sampleCount - 1);
    const ws = sampleWorldSurface(bp, bodyLength, bodyWidth, rideHeight, heightScale, u);
    rings.push(buildCrossSectionRing(ws, bp.crease, lowDetail));
    zs.push(ws.z);
  }

  const ringLen = rings[0].length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < sampleCount; i++) {
    const vCoord = i / (sampleCount - 1);
    const z = zs[i];
    const ring = rings[i];
    for (let j = 0; j < ringLen; j++) {
      positions.push(ring[j][0], ring[j][1], z);
      uvs.push(j / ringLen, vCoord);
    }
  }

  for (let i = 0; i < sampleCount - 1; i++) {
    const row0 = i * ringLen;
    const row1 = (i + 1) * ringLen;
    for (let j = 0; j < ringLen; j++) {
      const jNext = (j + 1) % ringLen;
      const a = row0 + j;
      const b = row0 + jNext;
      const c = row1 + jNext;
      const d = row1 + j;
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const frontRing = rings[0];
  let fySum = 0;
  for (let j = 0; j < ringLen; j++) fySum += frontRing[j][1];
  const frontCenterIdx = positions.length / 3;
  positions.push(0, fySum / ringLen, zs[0] - (bp.crease === 'faceted' ? 0.01 : 0.03));
  uvs.push(0.5, 0);
  for (let j = 0; j < ringLen; j++) {
    const jNext = (j + 1) % ringLen;
    indices.push(frontCenterIdx, jNext, j);
  }

  const lastRow = (sampleCount - 1) * ringLen;
  const rearRing = rings[sampleCount - 1];
  let rySum = 0;
  for (let j = 0; j < ringLen; j++) rySum += rearRing[j][1];
  const rearCenterIdx = positions.length / 3;
  positions.push(0, rySum / ringLen, zs[sampleCount - 1] + (bp.crease === 'faceted' ? 0.005 : 0.02));
  uvs.push(0.5, 1);
  for (let j = 0; j < ringLen; j++) {
    const jNext = (j + 1) % ringLen;
    indices.push(rearCenterIdx, lastRow + j, lastRow + jNext);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildLoftedCanopyGeometry(
  bp: CarBlueprint,
  bodyLength: number,
  bodyWidth: number,
  rideHeight: number,
  heightScale: number,
  lowDetail: boolean
): {
  glassGeo: THREE.BufferGeometry;
  roofGeo: THREE.BufferGeometry;
  pillarCurves: THREE.Vector3[][];
  canopyTopY: number;
  canopyCenterZ: number;
  roofHalfW: number;
} {
  const c = bp.canopy;
  const segs = bp.crease === 'faceted' ? 4 : lowDetail ? 7 : 13;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const roofPositions: number[] = [];
  const roofIndices: number[] = [];

  const ringLen = 6;
  let canopyTopY = 0;
  let canopyCenterZ = ((c.startU + c.endU) * 0.5) * bodyLength;
  let roofHalfW = bodyWidth * c.widthTop * 0.45;

  const frontBase = sampleWorldSurface(bp, bodyLength, bodyWidth, rideHeight, heightScale, c.startU);
  const rearBase = sampleWorldSurface(bp, bodyLength, bodyWidth, rideHeight, heightScale, c.endU);
  const aPillarL: THREE.Vector3[] = [];
  const aPillarR: THREE.Vector3[] = [];
  const cPillarL: THREE.Vector3[] = [];
  const cPillarR: THREE.Vector3[] = [];

  const spanU = Math.max(0.05, c.endU - c.startU);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const u = c.startU + t * spanU;
    const base = sampleWorldSurface(bp, bodyLength, bodyWidth, rideHeight, heightScale, u);

    let arch = 0;
    if (bp.archetype === 'cybertruck') {
      arch = t < 0.54 ? t / 0.54 : 1 - (t - 0.54) / 0.46;
    } else if (c.isWedge) {
      if (t < 0.30) arch = t / 0.30;
      else if (t < 0.72) arch = 1.0 - (t - 0.30) * 0.08;
      else arch = Math.max(0, 0.966 * (1 - (t - 0.72) / 0.28));
    } else if (c.isFastback) {
      if (t < 0.32) arch = Math.sin((t / 0.32) * (Math.PI * 0.5));
      else if (t < 0.56) arch = 1.0 - (t - 0.32) * 0.06;
      else arch = Math.pow(Math.max(0, 1 - (t - 0.56) / 0.44), 0.72) * 0.985;
    } else {
      if (t < 0.24) arch = Math.sin((t / 0.24) * (Math.PI * 0.5));
      else if (t < 0.78) arch = 1.0;
      else arch = Math.cos(((t - 0.78) / 0.22) * (Math.PI * 0.5));
    }

    const baseFloor = Math.min(base.yCrown, base.yBelt) - 0.03;
    const roofY = Math.max(base.yCrown + 0.015, base.yCrown + (c.height * arch + c.baseYOffset * Math.min(1, arch * 3)) * heightScale);
    if (roofY > canopyTopY) {
      canopyTopY = roofY;
      canopyCenterZ = base.z;
    }

    const wBot = Math.min(base.wBelt * 0.92, bodyWidth * c.widthBot * 0.52);
    const wTop = Math.min(wBot * 0.95, bodyWidth * c.widthTop * 0.52) * (0.86 + 0.14 * arch);
    const midY = baseFloor + (roofY - baseFloor) * 0.55;
    const wMid = wBot * 0.52 + wTop * 0.48;

    if (t <= 0.34) {
      aPillarL.push(new THREE.Vector3(-wTop * 0.96, roofY - 0.01, base.z));
      aPillarR.push(new THREE.Vector3(wTop * 0.96, roofY - 0.01, base.z));
    }
    if (t >= 0.66) {
      cPillarL.push(new THREE.Vector3(-wTop * 0.96, roofY - 0.01, base.z));
      cPillarR.push(new THREE.Vector3(wTop * 0.96, roofY - 0.01, base.z));
    }

    const ringPts: [number, number][] = [
      [0, baseFloor],
      [wBot, baseFloor],
      [wMid, midY],
      [wTop, roofY],
      [-wTop, roofY],
      [-wMid, midY],
    ];
    for (let j = 0; j < ringLen; j++) {
      positions.push(ringPts[j][0], ringPts[j][1], base.z);
      uvs.push(j / ringLen, t);
    }

    const rx = Math.max(0.1, wTop * 0.93);
    const ry = roofY + 0.016;
    roofPositions.push(-rx, ry - 0.018, base.z, 0, ry, base.z, rx, ry - 0.018, base.z);
  }

  for (let i = 0; i < segs; i++) {
    const r0 = i * ringLen;
    const r1 = (i + 1) * ringLen;
    for (let j = 0; j < ringLen; j++) {
      const jn = (j + 1) % ringLen;
      indices.push(r0 + j, r0 + jn, r1 + jn);
      indices.push(r0 + j, r1 + jn, r1 + j);
    }
  }

  const fCenter = positions.length / 3;
  positions.push(0, frontBase.yCrown + 0.02, frontBase.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < ringLen; j++) {
    indices.push(fCenter, (j + 1) % ringLen, j);
  }

  const rLast = segs * ringLen;
  const bCenter = positions.length / 3;
  positions.push(0, rearBase.yCrown + 0.02, rearBase.z);
  uvs.push(0.5, 1);
  for (let j = 0; j < ringLen; j++) {
    indices.push(bCenter, rLast + j, rLast + ((j + 1) % ringLen));
  }

  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs;
    const onRoof =
      bp.archetype === 'hatchback' || bp.archetype === 'wagon' || bp.archetype === 'suv'
        ? t >= 0.24 && t <= 0.92
        : bp.archetype === 'pickup'
        ? t >= 0.22 && t <= 0.88
        : bp.archetype === 'cybertruck'
        ? t >= 0.42 && t <= 0.72
        : t >= 0.30 && t <= 0.68;
    if (!onRoof) continue;
    const a0 = i * 3;
    const a1 = (i + 1) * 3;
    roofIndices.push(a0 + 0, a1 + 0, a0 + 1);
    roofIndices.push(a0 + 1, a1 + 0, a1 + 1);
    roofIndices.push(a0 + 1, a1 + 1, a0 + 2);
    roofIndices.push(a0 + 2, a1 + 1, a1 + 2);
  }

  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  glassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  glassGeo.setIndex(indices);
  glassGeo.computeVertexNormals();

  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(roofPositions, 3));
  roofGeo.setIndex(roofIndices);
  roofGeo.computeVertexNormals();

  return {
    glassGeo,
    roofGeo,
    pillarCurves: [aPillarL, aPillarR, cPillarL, cPillarR],
    canopyTopY,
    canopyCenterZ,
    roofHalfW,
  };
}

function buildAirfoilGeometry(span: number, chord: number, thickness: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-chord * 0.5, 0);
  shape.quadraticCurveTo(-chord * 0.15, thickness * 1.1, chord * 0.5, thickness * 0.32);
  shape.lineTo(chord * 0.5, -thickness * 0.08);
  shape.quadraticCurveTo(-chord * 0.15, -thickness * 0.42, -chord * 0.5, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

function buildWheelTireProfile(radius: number, width: number, radialSegs: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 0.68, -hw * 0.90),
    new THREE.Vector2(radius * 0.84, -hw * 0.99),
    new THREE.Vector2(radius * 0.97, -hw * 0.96),
    new THREE.Vector2(radius, -hw * 0.80),
    new THREE.Vector2(radius, hw * 0.80),
    new THREE.Vector2(radius * 0.97, hw * 0.96),
    new THREE.Vector2(radius * 0.84, hw * 0.99),
    new THREE.Vector2(radius * 0.68, hw * 0.90),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function createHollowExhaustTip(
  outerR: number,
  length: number,
  shellMat: THREE.Material,
  boreMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR, outerR * 1.04, length, 14, 1, true).rotateX(Math.PI / 2),
    shellMat
  );
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(outerR * 0.93, outerR * 0.11, 6, 14),
    shellMat
  );
  rim.position.z = length * 0.49;
  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(outerR * 0.86, 12),
    boreMat
  );
  bore.position.z = length * 0.46;
  g.add(outer, rim, bore);
  return g;
}

function addPillarTube(
  parent: THREE.Object3D,
  pts: THREE.Vector3[],
  radius: number,
  mat: THREE.Material
) {
  if (pts.length < 2) return;
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, radius, 6, false), mat);
  parent.add(mesh);
}

export function generateCarModel(
  spec: CarSpec,
  colorPreset: CarColorPreset,
  isSoftwareGl: boolean = false,
  lowDetail: boolean = false
): BuiltCarModel {
  const root = new THREE.Group();
  root.name = `car_${spec.id}`;
  const useSimpleShaders = isSoftwareGl || lowDetail;

  const bp = resolveCarBlueprint(spec);

  const carbonMap = getCarbonTexture();
  const shadowMap = getShadowTexture();
  const treadMap = getTreadTexture();
  const ventMap = getVentTexture();
  const rotorMap = getRotorTexture();
  const intercoolerMap = getIntercoolerTexture();

  const paintColor =
    bp.paintFinishOverride === 'stainless'
      ? new THREE.Color('#cbd5e1')
      : new THREE.Color(colorPreset.bodyColor);
  const accentColor = new THREE.Color(colorPreset.accentColor);
  const rimColor = new THREE.Color(colorPreset.rimColor);
  const caliperColor = new THREE.Color(colorPreset.caliperColor);

  const isMatte = colorPreset.finish === 'matte' && bp.paintFinishOverride !== 'stainless';
  const isMetallic = colorPreset.finish === 'metallic' || bp.paintFinishOverride === 'stainless';

  const bodyMaterial = useSimpleShaders
    ? new THREE.MeshStandardMaterial({
        color: paintColor,
        roughness: bp.paintFinishOverride === 'stainless' ? 0.24 : isMatte ? 0.56 : isMetallic ? 0.14 : 0.18,
        metalness: bp.paintFinishOverride === 'stainless' ? 0.94 : isMatte ? 0.22 : isMetallic ? 0.82 : 0.44,
        envMapIntensity: isMatte ? 0.95 : 1.55,
        ...(bp.paintFinishOverride === 'stainless' ? { map: getStainlessTexture() } : {}),
      })
    : new THREE.MeshPhysicalMaterial({
        color: paintColor,
        roughness: bp.paintFinishOverride === 'stainless' ? 0.22 : isMatte ? 0.56 : isMetallic ? 0.10 : 0.14,
        metalness: bp.paintFinishOverride === 'stainless' ? 0.96 : isMatte ? 0.22 : isMetallic ? 0.88 : 0.46,
        clearcoat: bp.paintFinishOverride === 'stainless' ? 0.35 : isMatte ? 0.15 : 1.0,
        clearcoatRoughness: isMatte ? 0.48 : 0.035,
        envMapIntensity: isMatte ? 1.05 : 2.05,
        ...(bp.paintFinishOverride === 'stainless' ? { map: getStainlessTexture() } : {}),
      });

  const accentMaterial = useSimpleShaders
    ? new THREE.MeshStandardMaterial({
        color: accentColor,
        roughness: 0.24,
        metalness: 0.62,
      })
    : new THREE.MeshPhysicalMaterial({
        color: accentColor,
        roughness: 0.18,
        metalness: 0.70,
        clearcoat: 0.88,
        clearcoatRoughness: 0.08,
      });

  const carbonMaterial = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.44,
    map: carbonMap,
  });

  const ventMaterial = new THREE.MeshStandardMaterial({
    color: 0x12151a,
    roughness: 0.64,
    metalness: 0.28,
    map: ventMap,
  });

  const intercoolerMaterial = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.86,
    map: intercoolerMap,
  });

  const wheelWellMaterial = new THREE.MeshStandardMaterial({
    color: 0x050507,
    roughness: 0.96,
    metalness: 0.04,
  });

  const chromeMaterial = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.06,
    metalness: 0.98,
    side: THREE.DoubleSide,
  });

  const titaniumBurnMaterial = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.14,
    metalness: 0.94,
    side: THREE.DoubleSide,
  });

  const exhaustBoreMaterial = new THREE.MeshBasicMaterial({ color: 0x040406 });

  const interiorDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f1117,
    roughness: 0.88,
    metalness: 0.08,
  });

  const interiorTrimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.72,
    metalness: 0.15,
  });

  const glassMaterial = useSimpleShaders
    ? new THREE.MeshStandardMaterial({
        color: 0x13243b,
        roughness: 0.06,
        metalness: 0.78,
        envMapIntensity: 1.55,
        transparent: !lowDetail,
        opacity: lowDetail ? 1.0 : 0.70,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x081326,
        roughness: 0.03,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.1,
        transparent: true,
        opacity: 0.54,
        side: THREE.DoubleSide,
      });

  const brakeLightActiveMaterial = new THREE.MeshStandardMaterial({
    color: 0xff1414,
    emissive: new THREE.Color(0xff1414),
    emissiveIntensity: 3.6,
    roughness: 0.12,
  });

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(spec.year < 1994 ? 0xfef08a : 0xe0f2fe),
    emissiveIntensity: 3.4,
    roughness: 0.06,
  });

  const halfWheelbase = spec.wheelbaseM * 0.5;
  const halfTrack = spec.trackWidthM * 0.53;
  const bodyLength = spec.wheelbaseM * bp.lengthScale;
  const bodyWidth =
    bp.archetype === 'open-wheel-track'
      ? spec.trackWidthM * bp.widthScale
      : spec.trackWidthM * 1.08 * Math.min(1.03, bp.widthScale);
  const rideHeight = spec.tireRadiusM * bp.rideHeightMul;
  const heightScale = Math.max(0.98, Math.min(1.38, (spec.tireRadiusM / 0.34) * 1.14));

  const bodyGeometry = buildLoftedHullGeometry(
    bp,
    bodyLength,
    bodyWidth,
    rideHeight,
    heightScale,
    lowDetail
  );
  const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
  bodyMesh.castShadow = !isSoftwareGl;
  bodyMesh.receiveShadow = !isSoftwareGl;
  root.add(bodyMesh);

  const surfAt = (u: number) => sampleWorldSurface(bp, bodyLength, bodyWidth, rideHeight, heightScale, u);

  if (bp.archetype !== 'open-wheel-track') {
    const underTray = new THREE.Mesh(
      new THREE.BoxGeometry(bodyWidth * 0.90, 0.04, bodyLength * 0.92),
      carbonMaterial
    );
    underTray.position.set(0, rideHeight - 0.03, 0);
    root.add(underTray);
  }

  const archOuterR = spec.tireRadiusM * (bp.archetype === 'open-wheel-track' ? 1.12 : 1.21);
  const archInnerR = spec.tireRadiusM * 1.03;
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, archOuterR, -0.05, Math.PI + 0.05, false);
  archShape.absarc(0, 0, archInnerR, Math.PI + 0.05, -0.05, true);
  archShape.closePath();

  const archDepth = bp.archetype === 'open-wheel-track' ? 0.30 : 0.24;
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: archDepth,
    bevelEnabled: true,
    bevelSegments: bp.crease === 'sharp' || bp.crease === 'faceted' ? 1 : 2,
    bevelSize: bp.crease === 'smooth' ? 0.032 : 0.018,
    bevelThickness: bp.crease === 'smooth' ? 0.032 : 0.018,
    curveSegments: bp.crease === 'faceted' ? 4 : isSoftwareGl ? 10 : 18,
  });
  archGeo.translate(0, 0, -archDepth * 0.5);
  archGeo.rotateY(Math.PI / 2);

  const wellGeo = new THREE.CylinderGeometry(
    spec.tireRadiusM * 1.05,
    spec.tireRadiusM * 1.05,
    0.34,
    14,
    1,
    false,
    0,
    Math.PI
  );
  wellGeo.rotateZ(Math.PI / 2);

  const archSpots: [number, number][] = [
    [-(halfTrack + 0.02), -halfWheelbase],
    [halfTrack + 0.02, -halfWheelbase],
    [-(halfTrack + 0.02), halfWheelbase],
    [halfTrack + 0.02, halfWheelbase],
  ];

  const archMat =
    bp.archetype === 'suv' || bp.archetype === 'cybertruck'
      ? carbonMaterial
      : bodyMaterial;

  archSpots.forEach(([ax, az], idx) => {
    const fender = new THREE.Mesh(archGeo, archMat);
    fender.position.set(ax, spec.tireRadiusM * 0.96, az);
    if (bp.sideFeature === 'widebody') {
      fender.scale.set(1.38, 1.04, 1.06);
    }
    root.add(fender);

    if (bp.hasFenderLouvers && idx < 2) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.28), ventMaterial);
      louver.position.set(ax * 0.92, spec.tireRadiusM * 2.02, az);
      root.add(louver);
    }

    if (bp.archetype !== 'open-wheel-track') {
      const well = new THREE.Mesh(wellGeo, wheelWellMaterial);
      well.position.set(ax * 0.86, spec.tireRadiusM * 0.96, az);
      root.add(well);
    }
  });

  if (bp.archetype === 'open-wheel-track') {
    [-1, 1].forEach((side) => {
      const armF = new THREE.Mesh(new THREE.BoxGeometry(halfTrack * 0.95, 0.032, 0.045), carbonMaterial);
      armF.position.set(side * halfTrack * 0.50, spec.tireRadiusM * 0.96, -halfWheelbase);
      root.add(armF);
      const armR = new THREE.Mesh(new THREE.BoxGeometry(halfTrack * 0.95, 0.036, 0.05), carbonMaterial);
      armR.position.set(side * halfTrack * 0.50, spec.tireRadiusM * 0.96, halfWheelbase);
      root.add(armR);
    });
  }

  const cockpitCenterZ = ((bp.canopy.startU + bp.canopy.endU) * 0.5) * bodyLength;
  const cockpitBaseSample = surfAt((bp.canopy.startU + bp.canopy.endU) * 0.5);
  const canopyBaseY = cockpitBaseSample.yCrown;
  const cockpitW = bodyWidth * bp.canopy.widthBot * 0.72;

  if (!lowDetail) {
    const tub = new THREE.Mesh(
      new THREE.BoxGeometry(cockpitW, 0.10, Math.max(0.7, (bp.canopy.endU - bp.canopy.startU) * bodyLength * 0.72)),
      interiorDarkMat
    );
    tub.position.set(0, canopyBaseY - 0.04, cockpitCenterZ);
    root.add(tub);

    const seatPositions = bp.centerSeat ? [0] : [-0.20, 0.20];
    const seatGeo = new THREE.BoxGeometry(0.25, 0.18, 0.20);
    const headrestGeo = new THREE.BoxGeometry(0.15, 0.09, 0.07);
    seatPositions.forEach((sx) => {
      const seat = new THREE.Mesh(seatGeo, interiorDarkMat);
      seat.position.set(sx, canopyBaseY + 0.04, cockpitCenterZ + 0.10);
      seat.rotation.x = 0.22;
      root.add(seat);
      const bolster = new THREE.Mesh(headrestGeo, interiorTrimMat);
      bolster.position.set(sx, canopyBaseY + 0.15, cockpitCenterZ + 0.14);
      root.add(bolster);
    });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(cockpitW * 0.95, 0.08, 0.16), interiorDarkMat);
    dash.position.set(0, canopyBaseY + 0.05, cockpitCenterZ - 0.22);
    root.add(dash);

    const steerX = bp.centerSeat ? 0 : bp.isRhd ? 0.20 : -0.20;
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.015, 6, 14), carbonMaterial);
    steerWheel.position.set(steerX, canopyBaseY + 0.09, cockpitCenterZ - 0.14);
    steerWheel.rotation.x = -0.35;
    root.add(steerWheel);
  }

  let canopyTopY = canopyBaseY + 0.34;
  let canopyCenterZ = cockpitCenterZ;
  if (bp.hasOpenTop) {
    const wsStart = surfAt(bp.canopy.startU);
    const wsEnd = surfAt(bp.canopy.startU + 0.12);
    const wsW = Math.min(wsStart.wBelt * 0.88, bodyWidth * 0.72);
    const wsH = bp.archetype === 'open-wheel-track' ? 0.18 : 0.28;
    const wsGeo = new THREE.BoxGeometry(wsW, wsH, 0.028);
    const ws = new THREE.Mesh(wsGeo, glassMaterial);
    ws.position.set(0, wsStart.yCrown + wsH * 0.42, (wsStart.z + wsEnd.z) * 0.5);
    ws.rotation.x = -0.68;
    root.add(ws);

    const frameMat = bp.archetype === 'open-roadster' && spec.year < 1992 ? chromeMaterial : carbonMaterial;
    [-1, 1].forEach((side) => {
      addPillarTube(
        root,
        [
          new THREE.Vector3(side * wsW * 0.50, wsStart.yCrown + 0.01, wsStart.z),
          new THREE.Vector3(side * wsW * 0.45, wsStart.yCrown + wsH * 0.78, wsEnd.z),
        ],
        0.022,
        frameMat
      );
      const hump = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.22, 6, 10).rotateX(Math.PI / 2),
        bodyMaterial
      );
      hump.scale.set(1.0, 0.65, 1.0);
      hump.position.set(side * 0.21, canopyBaseY + 0.07, cockpitCenterZ + 0.36);
      root.add(hump);

      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.018, 6, 12, Math.PI),
        frameMat
      );
      hoop.position.set(side * 0.21, canopyBaseY + 0.08, cockpitCenterZ + 0.24);
      root.add(hoop);
    });
    canopyTopY = wsStart.yCrown + wsH * 0.78;
  } else {
    const canopyResult = buildLoftedCanopyGeometry(
      bp,
      bodyLength,
      bodyWidth,
      rideHeight,
      heightScale,
      lowDetail
    );
    canopyTopY = canopyResult.canopyTopY;
    canopyCenterZ = canopyResult.canopyCenterZ;

    const canopyMesh = new THREE.Mesh(canopyResult.glassGeo, glassMaterial);
    root.add(canopyMesh);

    const roofMat =
      bp.roofMaterial === 'carbon'
        ? carbonMaterial
        : bp.roofMaterial === 'glass'
        ? glassMaterial
        : bodyMaterial;
    if (bp.roofMaterial !== 'glass') {
      const roofMesh = new THREE.Mesh(canopyResult.roofGeo, roofMat);
      root.add(roofMesh);
    }

    if (!lowDetail) {
      const pillarMat = bp.archetype === 'cybertruck' ? bodyMaterial : carbonMaterial;
      canopyResult.pillarCurves.forEach((pts) => {
        addPillarTube(root, pts, bp.crease === 'sharp' ? 0.022 : 0.026, pillarMat);
      });
    }
  }

  if (bp.hasRacingStripes) {
    const stripeMat = accentMaterial;
    [-0.10, 0.10].forEach((ox) => {
      const fS = surfAt(-0.34);
      const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, bodyLength * 0.28), stripeMat);
      hoodStripe.position.set(ox, fS.yCrown + 0.024, -bodyLength * 0.30);
      hoodStripe.rotation.x = 0.14;
      root.add(hoodStripe);

      if (!bp.hasOpenTop) {
        const rStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, bodyLength * 0.24), stripeMat);
        rStripe.position.set(ox, canopyTopY + 0.019, canopyCenterZ);
        root.add(rStripe);
      }

      const tS = surfAt(0.36);
      const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, bodyLength * 0.20), stripeMat);
      tailStripe.position.set(ox, tS.yCrown + 0.022, bodyLength * 0.35);
      tailStripe.rotation.x = -0.10;
      root.add(tailStripe);
    });
  }

  const hoodSample = surfAt(-0.28);
  if (bp.hoodFeature === 'blower') {
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.48), chromeMaterial);
    blower.position.set(0, hoodSample.yCrown + 0.07, hoodSample.z + 0.06);
    root.add(blower);
    const butterfly = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.09, 0.06), brakeLightActiveMaterial);
    butterfly.position.set(0, hoodSample.yCrown + 0.10, hoodSample.z - 0.18);
    root.add(butterfly);
  } else if (bp.hoodFeature === 'subaru-scoop') {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.34), bodyMaterial);
    scoop.position.set(0, hoodSample.yCrown + 0.04, hoodSample.z + 0.06);
    scoop.rotation.x = 0.08;
    root.add(scoop);
    const inlet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.05), ventMaterial);
    inlet.position.set(0, hoodSample.yCrown + 0.045, hoodSample.z - 0.11);
    root.add(inlet);
  } else if (bp.hoodFeature === 'bulge') {
    const bulge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, bodyLength * 0.20, 6, 12).rotateX(Math.PI / 2),
      bodyMaterial
    );
    bulge.scale.set(1.35, 0.34, 1.0);
    bulge.position.set(0, hoodSample.yCrown + 0.015, hoodSample.z + 0.08);
    bulge.rotation.x = 0.12;
    root.add(bulge);
  } else if (bp.hoodFeature === 'duct') {
    const duct = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.38, 0.025, bodyLength * 0.15), ventMaterial);
    duct.position.set(0, hoodSample.yCrown + 0.008, hoodSample.z);
    duct.rotation.x = 0.18;
    root.add(duct);
  } else if (bp.hoodFeature === 'vent' || bp.hoodFeature === 'naca') {
    [-0.22, 0.22].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.02, 0.30), ventMaterial);
      vent.position.set(vx, hoodSample.yCrown + 0.008, hoodSample.z);
      vent.rotation.x = 0.12;
      root.add(vent);
    });
  }

  if (bp.roofFeature === 'snorkel' || bp.roofFeature === 'scoop') {
    const sW = bp.roofFeature === 'snorkel' ? 0.14 : 0.20;
    const sL = bp.roofFeature === 'snorkel' ? 0.56 : 0.64;
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(sW, 0.075, sL), carbonMaterial);
    scoop.position.set(0, canopyTopY + 0.032, canopyCenterZ + 0.14);
    scoop.rotation.x = -0.08;
    root.add(scoop);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(sW * 0.82, 0.05, 0.04), exhaustBoreMaterial);
    mouth.position.set(0, canopyTopY + 0.04, canopyCenterZ - sL * 0.45 + 0.14);
    root.add(mouth);
  } else if (bp.roofFeature === 'rally-pod') {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.44), carbonMaterial);
    pod.position.set(0, canopyTopY + 0.035, canopyCenterZ - 0.10);
    root.add(pod);
  } else if (bp.roofFeature === 'rails') {
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, bodyLength * 0.40), chromeMaterial);
      rail.position.set(side * cockpitW * 0.42, canopyTopY + 0.022, canopyCenterZ + 0.06);
      root.add(rail);
    });
  } else if (bp.roofFeature === 'buttress') {
    const bRear = surfAt(0.36);
    [-1, 1].forEach((side) => {
      addPillarTube(
        root,
        [
          new THREE.Vector3(side * cockpitW * 0.42, canopyTopY - 0.04, canopyCenterZ + 0.18),
          new THREE.Vector3(side * bRear.wBelt * 0.72, bRear.yCrown + 0.02, bRear.z - 0.05),
        ],
        0.042,
        bodyMaterial
      );
    });
  }

  if (bp.hasBugattiSpine) {
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, bodyLength * 0.46), chromeMaterial);
    spine.position.set(0, canopyTopY + 0.015, canopyCenterZ + bodyLength * 0.16);
    root.add(spine);
  }

  const mirSample = surfAt(-0.18);
  const mirrorMat =
    bp.archetype === 'classic-gt' || bp.archetype === 'open-roadster'
      ? chromeMaterial
      : bp.crease === 'smooth'
      ? bodyMaterial
      : carbonMaterial;
  [-1, 1].forEach((side) => {
    const mx = side * (mirSample.wBelt * 0.94);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.035), carbonMaterial);
    stalk.position.set(mx, mirSample.yBelt + 0.04, mirSample.z);
    root.add(stalk);

    const mirrorCap = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.10, 5, 8).rotateZ(Math.PI / 2),
      mirrorMat
    );
    mirrorCap.scale.set(1.0, 0.72, 1.35);
    mirrorCap.position.set(mx + side * 0.08, mirSample.yBelt + 0.06, mirSample.z + 0.02);
    mirrorCap.rotation.y = side * -0.18;
    root.add(mirrorCap);

    if (!lowDetail) {
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.044), chromeMaterial);
      mirrorGlass.position.set(mx + side * 0.08, mirSample.yBelt + 0.06, mirSample.z + 0.062);
      mirrorGlass.rotation.y = side * -0.18;
      root.add(mirrorGlass);
    }
  });

  if (bp.archetype !== 'open-wheel-track') {
    const midS = surfAt(0.04);
    [-1, 1].forEach((side) => {
      const skirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.06, bodyLength * 0.44),
        bp.archetype === 'classic-gt' ? chromeMaterial : carbonMaterial
      );
      skirt.position.set(side * (midS.wBot * 0.99), rideHeight - 0.01, 0);
      root.add(skirt);

      if (!lowDetail) {
        const sillCrease = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.016, bodyLength * 0.41),
          accentMaterial
        );
        sillCrease.position.set(side * (midS.wBot * 1.015), rideHeight + 0.035, 0);
        root.add(sillCrease);

        const doorHandle = new THREE.Mesh(
          new THREE.BoxGeometry(0.028, 0.024, 0.13),
          bp.archetype === 'classic-gt' ? chromeMaterial : carbonMaterial
        );
        doorHandle.position.set(side * (midS.wBelt * 0.995), midS.yBelt - 0.075, bodyLength * 0.05);
        root.add(doorHandle);

        const frontSeam = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, Math.max(0.24, midS.yBelt - midS.yBot - 0.08), 0.014),
          exhaustBoreMaterial
        );
        frontSeam.position.set(side * (midS.wBelt * 0.985), (midS.yBelt + midS.yBot) * 0.5, -bodyLength * 0.15);
        root.add(frontSeam);

        const rearSeam = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, Math.max(0.24, midS.yBelt - midS.yBot - 0.08), 0.014),
          exhaustBoreMaterial
        );
        rearSeam.position.set(side * (midS.wBelt * 0.985), (midS.yBelt + midS.yBot) * 0.5, bodyLength * 0.14);
        root.add(rearSeam);
      }

      if (bp.sideFeature === 'bugatti-c') {
        const cArc = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.032, 8, 20, Math.PI),
          chromeMaterial
        );
        cArc.position.set(side * (midS.wBelt * 0.98), midS.yBelt - 0.08, bodyLength * 0.04);
        cArc.rotation.y = side * (Math.PI / 2);
        cArc.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        root.add(cArc);
      } else if (bp.sideFeature === 'testarossa-strakes') {
        for (let k = 0; k < 5; k++) {
          const strake = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.68), bodyMaterial);
          strake.position.set(side * (midS.wBelt * 0.98), midS.yBot + 0.16 + k * 0.055, bodyLength * 0.08);
          root.add(strake);
        }
      } else if (bp.sideFeature === 'r8-blade') {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.44), carbonMaterial);
        blade.position.set(side * (midS.wBelt * 0.97), midS.yBelt - 0.04, bodyLength * 0.13);
        blade.rotation.x = -0.18;
        root.add(blade);
      } else if (bp.sideFeature === 'mclaren-tunnel' || bp.sideFeature === 'intake-blade') {
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.48), ventMaterial);
        scoop.position.set(side * (midS.wBelt * 0.96), midS.yBelt - 0.10, bodyLength * 0.11);
        root.add(scoop);
      } else if (bp.sideFeature === 'gills') {
        for (let k = 0; k < 3; k++) {
          const gill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.18), ventMaterial);
          gill.position.set(side * (midS.wBelt * 0.98), midS.yBelt - 0.08 - k * 0.045, -bodyLength * 0.18);
          root.add(gill);
        }
      } else if (bp.sideFeature === 'side-exhaust') {
        const sidePipe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.042, bodyLength * 0.34, 10).rotateX(Math.PI / 2),
          chromeMaterial
        );
        sidePipe.position.set(side * (midS.wBot * 1.03), rideHeight + 0.05, 0.05);
        root.add(sidePipe);
      }
    });
  }

  const deckSample = surfAt(0.28);
  if (bp.rearDeck === 'slatted-louver') {
    const deckMat = ventMaterial;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.54, 0.032, bodyLength * 0.24), deckMat);
    deck.position.set(0, deckSample.yCrown + 0.012, deckSample.z);
    deck.rotation.x = -0.06;
    root.add(deck);
    for (let k = -2; k <= 2; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.50, 0.018, 0.065), carbonMaterial);
      slat.position.set(0, deckSample.yCrown + 0.026, deckSample.z + k * 0.14);
      slat.rotation.x = -0.22;
      root.add(slat);
    }
  } else if (bp.rearDeck === 'glass-engine') {
    const win = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.44, 0.022, bodyLength * 0.22), glassMaterial);
    win.position.set(0, deckSample.yCrown + 0.014, deckSample.z);
    root.add(win);
    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.28, 0.05, bodyLength * 0.16), accentMaterial);
    engineBlock.position.set(0, deckSample.yCrown - 0.015, deckSample.z);
    root.add(engineBlock);
  } else if (bp.rearDeck === 'turbine-fan') {
    const rearTail = surfAt(0.50);
    const fanRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 20), chromeMaterial);
    fanRim.position.set(0, (rearTail.yBot + rearTail.yBelt) * 0.52, rearTail.z + 0.02);
    root.add(fanRim);
    const fanCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16).rotateX(Math.PI / 2), ventMaterial);
    fanCore.position.copy(fanRim.position);
    root.add(fanCore);
  }

  const nose = surfAt(-0.50);
  const noseZ = nose.z;
  const noseMidY = (nose.yBot + nose.yBelt) * 0.52;

  if (bp.hasSuperbirdNose) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(bodyWidth * 0.42, 0.68, 12).rotateX(-Math.PI / 2),
      bodyMaterial
    );
    cone.scale.set(1.0, 0.36, 1.0);
    cone.position.set(0, nose.yBot + 0.14, noseZ - 0.30);
    root.add(cone);
  }

  if (bp.hasChromeBumpers) {
    const frontBumper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.038, nose.wBelt * 1.9, 6, 10).rotateZ(Math.PI / 2),
      chromeMaterial
    );
    frontBumper.position.set(0, nose.yBot + 0.08, noseZ - 0.03);
    root.add(frontBumper);

    const rearB = surfAt(0.50);
    const rearBumper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.038, rearB.wBelt * 1.9, 6, 10).rotateZ(Math.PI / 2),
      chromeMaterial
    );
    rearBumper.position.set(0, rearB.yBot + 0.08, rearB.z + 0.03);
    root.add(rearBumper);
  }

  if (bp.hasFrontSplitter) {
    const splitter = new THREE.Mesh(
      new THREE.BoxGeometry(bodyWidth * 1.02, 0.035, 0.40),
      carbonMaterial
    );
    splitter.position.set(0, nose.yBot - 0.015, noseZ + 0.08);
    root.add(splitter);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.00, 0.015, 0.06), accentMaterial);
    lip.position.set(0, nose.yBot - 0.004, noseZ - 0.11);
    root.add(lip);
  }

  if (bp.hasCanards) {
    const cS = surfAt(-0.44);
    [-1, 1].forEach((side) => {
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.18), carbonMaterial);
      canard.position.set(side * (cS.wBelt * 0.99), cS.yBot + 0.13, cS.z);
      canard.rotation.z = side * -0.24;
      root.add(canard);
    });
  }

  if (bp.grille === 'bugatti-horseshoe') {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.03, 8, 20, Math.PI * 1.15),
      chromeMaterial
    );
    arch.position.set(0, noseMidY + 0.02, noseZ - 0.025);
    arch.rotation.z = -Math.PI * 0.075;
    root.add(arch);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.20, 0.06, 16).rotateX(Math.PI / 2),
      ventMaterial
    );
    core.position.set(0, noseMidY + 0.02, noseZ - 0.005);
    root.add(core);
  } else if (bp.grille === 'bmw-kidney-classic' || bp.grille === 'bmw-kidney-tall') {
    const kh = bp.grille === 'bmw-kidney-tall' ? 0.26 : 0.12;
    const kw = bp.grille === 'bmw-kidney-tall' ? 0.15 : 0.20;
    [-0.14, 0.14].forEach((kx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(kw + 0.03, kh + 0.03, 0.04), chromeMaterial);
      frame.position.set(kx, noseMidY, noseZ - 0.018);
      root.add(frame);
      const core = new THREE.Mesh(new THREE.BoxGeometry(kw, kh, 0.05), ventMaterial);
      core.position.set(kx, noseMidY, noseZ - 0.022);
      root.add(core);
    });
  } else if (bp.grille === 'alfa-scudetto') {
    const tri = new THREE.Shape();
    tri.moveTo(0, -0.14);
    tri.lineTo(0.14, 0.11);
    tri.lineTo(-0.14, 0.11);
    tri.closePath();
    const scudetto = new THREE.Mesh(
      new THREE.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01 }),
      chromeMaterial
    );
    scudetto.position.set(0, noseMidY, noseZ - 0.04);
    root.add(scudetto);
  } else if (bp.grille === 'mercedes-panamericana') {
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(nose.wBelt * 1.15, 0.16, 0.06), ventMaterial);
    mouth.position.set(0, noseMidY, noseZ - 0.012);
    root.add(mouth);
    for (let k = -4; k <= 4; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.14, 0.07), chromeMaterial);
      slat.position.set(k * (nose.wBelt * 0.11), noseMidY, noseZ - 0.016);
      root.add(slat);
    }
  } else if (bp.grille === 'jdm-intercooler') {
    const ic = new THREE.Mesh(new THREE.BoxGeometry(nose.wBelt * 1.12, 0.15, 0.07), intercoolerMaterial);
    ic.position.set(0, nose.yBot + 0.10, noseZ - 0.01);
    root.add(ic);
  } else if (bp.grille === 'rally-pod') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.12), carbonMaterial);
    bar.position.set(0, nose.yBelt + 0.02, noseZ - 0.02);
    root.add(bar);
    [-0.31, -0.10, 0.10, 0.31].forEach((fx) => {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.06, 12).rotateX(Math.PI / 2), headlightMaterial);
      lamp.position.set(fx, nose.yBelt + 0.02, noseZ - 0.06);
      root.add(lamp);
    });
  } else if (bp.grille === 'lamborghini-hex' || bp.grille === 'audi-singleframe' || bp.grille === 'lexus-spindle' || bp.grille === 'aston-wings') {
    const gw = bp.grille === 'aston-wings' ? nose.wBelt * 1.32 : nose.wBelt * 1.18;
    const gh = bp.grille === 'lexus-spindle' ? 0.22 : 0.14;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.06), ventMaterial);
    mouth.position.set(0, noseMidY - 0.02, noseZ - 0.012);
    root.add(mouth);
    if (bp.grille === 'aston-wings' || bp.grille === 'audi-singleframe') {
      const surround = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.05, gh + 0.03, 0.04), chromeMaterial);
      surround.position.set(0, noseMidY - 0.02, noseZ - 0.006);
      root.add(surround);
    }
  } else if (bp.grille !== 'none' && bp.grille !== 'ev-smooth') {
    const gMat = bp.grille === 'classic-chrome' ? chromeMaterial : ventMaterial;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(nose.wBelt * 1.24, 0.13, 0.06), gMat);
    grille.position.set(0, noseMidY, noseZ - 0.012);
    root.add(grille);
  }

  const headlightMeshes: THREE.Mesh[] = [];
  const hlY = nose.yBelt - 0.01;
  const hlW = nose.wBelt * 0.68;

  if (bp.headlight === 'porsche-oval' || bp.headlight === 'classic-round') {
    const rGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.06, 16).rotateX(Math.PI / 2);
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(rGeo, headlightMaterial);
      hl.position.set(side * hlW, hlY + 0.05, noseZ + 0.02);
      hl.rotation.x = bp.headlight === 'porsche-oval' ? 0.36 : 0.08;
      root.add(hl);
      headlightMeshes.push(hl);
    });
  } else if (bp.headlight === 'classic-quad') {
    const rGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.05, 12).rotateX(Math.PI / 2);
    [-1, 1].forEach((side) => {
      [0.86, 0.62].forEach((wf, k) => {
        const hl = new THREE.Mesh(rGeo, headlightMaterial);
        hl.position.set(side * nose.wBelt * wf, hlY, noseZ - 0.01);
        root.add(hl);
        if (k === 0) headlightMeshes.push(hl);
      });
    });
  } else if (bp.headlight === 'ev-lightbar') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(nose.wBelt * 1.82, 0.036, 0.06), headlightMaterial);
    bar.position.set(0, nose.yBelt + 0.02, noseZ - 0.018);
    root.add(bar);
    headlightMeshes.push(bar);
  } else if (bp.headlight === 'lamborghini-y') {
    [-1, 1].forEach((side) => {
      const main = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.06), headlightMaterial);
      main.position.set(side * hlW, hlY, noseZ - 0.018);
      main.rotation.z = side * 0.28;
      root.add(main);
      headlightMeshes.push(main);
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.06), headlightMaterial);
      fork.position.set(side * (hlW + 0.11), hlY + 0.04, noseZ + 0.01);
      fork.rotation.z = side * -0.46;
      root.add(fork);
    });
  } else if (bp.headlight === 'bugatti-quad') {
    const pod = new THREE.BoxGeometry(0.068, 0.036, 0.055);
    [-1, 1].forEach((side) => {
      for (let p = 0; p < 4; p++) {
        const hl = new THREE.Mesh(pod, headlightMaterial);
        hl.position.set(side * (nose.wBelt * 0.44 + p * 0.07), hlY + 0.02, noseZ - 0.015);
        root.add(hl);
        if (p === 0) headlightMeshes.push(hl);
      }
    });
  } else if (bp.headlight === 'bmw-angel') {
    const haloGeo = new THREE.TorusGeometry(0.052, 0.012, 6, 16);
    [-1, 1].forEach((side) => {
      [0.64, 0.82].forEach((wf, k) => {
        const halo = new THREE.Mesh(haloGeo, headlightMaterial);
        halo.position.set(side * nose.wBelt * wf, hlY, noseZ - 0.022);
        root.add(halo);
        if (k === 0) headlightMeshes.push(halo);
      });
    });
  } else if (bp.headlight === 'mclaren-boomerang') {
    [-1, 1].forEach((side) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.038, 0.06), headlightMaterial);
      blade.position.set(side * hlW, hlY + 0.01, noseZ - 0.015);
      blade.rotation.z = side * 0.34;
      root.add(blade);
      headlightMeshes.push(blade);
    });
  } else if (bp.headlight === 'popup') {
    [-1, 1].forEach((side) => {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.22), bodyMaterial);
      lid.position.set(side * hlW, hlY + 0.06, noseZ + 0.14);
      root.add(lid);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.04, 0.04), headlightMaterial);
      lens.position.set(side * hlW, hlY + 0.015, noseZ - 0.01);
      root.add(lens);
      headlightMeshes.push(lens);
    });
  } else {
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.042, 0.06), headlightMaterial);
      hl.position.set(side * hlW, hlY + 0.01, noseZ - 0.015);
      hl.rotation.z = side * (bp.headlight === 'ferrari-blade' || bp.headlight === 'koenigsegg-drop' ? 0.24 : 0.08);
      root.add(hl);
      headlightMeshes.push(hl);
    });
  }

  const tail = surfAt(0.50);
  const tailZ = tail.z;
  const tailY = (tail.yBot + tail.yBelt) * 0.62;

  if (bp.hasRearDiffuser) {
    const diff = new THREE.Mesh(new THREE.BoxGeometry(tail.wBot * 1.92, 0.16, 0.28), carbonMaterial);
    diff.position.set(0, tail.yBot + 0.02, tailZ - 0.03);
    root.add(diff);
    [-0.44, -0.22, 0, 0.22, 0.44].forEach((xf) => {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.14, 0.30),
        xf === 0 ? accentMaterial : carbonMaterial
      );
      fin.position.set(xf * tail.wBot * 1.78, tail.yBot + 0.01, tailZ + 0.01);
      root.add(fin);
    });
  }

  const brakeLightMeshes: THREE.Mesh[] = [];
  if (bp.taillight === 'full-lightbar') {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(tail.wBelt * 1.88, 0.044, 0.06),
      brakeLightActiveMaterial.clone()
    );
    bar.position.set(0, tailY, tailZ + 0.022);
    root.add(bar);
    brakeLightMeshes.push(bar);
  } else if (bp.taillight === 'quad-round' || bp.taillight === 'supra-bubbles') {
    const r = bp.taillight === 'supra-bubbles' ? 0.056 : 0.082;
    const rGeo = new THREE.CylinderGeometry(r, r, 0.05, 14).rotateX(Math.PI / 2);
    [-0.78, -0.52, 0.52, 0.78].forEach((wf) => {
      const lamp = new THREE.Mesh(rGeo, brakeLightActiveMaterial.clone());
      lamp.position.set(wf * tail.wBelt, tailY, tailZ + 0.022);
      root.add(lamp);
      brakeLightMeshes.push(lamp);
    });
  } else if (bp.taillight === 'triple-bar') {
    const triGeo = new THREE.BoxGeometry(0.055, 0.14, 0.06);
    [-0.84, -0.68, -0.52, 0.52, 0.68, 0.84].forEach((wf) => {
      const lamp = new THREE.Mesh(triGeo, brakeLightActiveMaterial.clone());
      lamp.position.set(wf * tail.wBelt, tailY, tailZ + 0.022);
      root.add(lamp);
      brakeLightMeshes.push(lamp);
    });
  } else if (bp.taillight === 'lamborghini-y') {
    [-1, 1].forEach((side) => {
      const yBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.06), brakeLightActiveMaterial.clone());
      yBar.position.set(side * tail.wBelt * 0.68, tailY, tailZ + 0.022);
      root.add(yBar);
      brakeLightMeshes.push(yBar);
      [-0.12, 0.12].forEach((aOff) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.06), brakeLightActiveMaterial.clone());
        wing.position.set(side * tail.wBelt * 0.68, tailY + aOff * 0.45, tailZ + 0.024);
        wing.rotation.z = side * (aOff > 0 ? 0.52 : -0.52);
        root.add(wing);
      });
    });
  } else if (bp.taillight === 'dodge-racetrack') {
    const topB = new THREE.Mesh(new THREE.BoxGeometry(tail.wBelt * 1.72, 0.03, 0.06), brakeLightActiveMaterial.clone());
    topB.position.set(0, tailY + 0.065, tailZ + 0.022);
    const botB = new THREE.Mesh(new THREE.BoxGeometry(tail.wBelt * 1.72, 0.03, 0.06), brakeLightActiveMaterial.clone());
    botB.position.set(0, tailY - 0.065, tailZ + 0.022);
    root.add(topB, botB);
    brakeLightMeshes.push(topB, botB);
    [-1, 1].forEach((side) => {
      const endC = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.15, 0.06), brakeLightActiveMaterial.clone());
      endC.position.set(side * tail.wBelt * 0.85, tailY, tailZ + 0.022);
      root.add(endC);
    });
  } else if (bp.taillight === 'corvette-quad') {
    const qGeo = new THREE.BoxGeometry(0.15, 0.085, 0.06);
    [-0.82, -0.58, 0.58, 0.82].forEach((wf) => {
      const lamp = new THREE.Mesh(qGeo, brakeLightActiveMaterial.clone());
      lamp.position.set(wf * tail.wBelt, tailY, tailZ + 0.022);
      lamp.rotation.z = wf < 0 ? -0.18 : 0.18;
      root.add(lamp);
      brakeLightMeshes.push(lamp);
    });
  } else if (bp.taillight === 'classic-twin') {
    const bezelGeo = new THREE.TorusGeometry(0.072, 0.015, 6, 16);
    const lensGeo = new THREE.CylinderGeometry(0.066, 0.066, 0.05, 14).rotateX(Math.PI / 2);
    [-1, 1].forEach((side) => {
      const bezel = new THREE.Mesh(bezelGeo, chromeMaterial);
      bezel.position.set(side * tail.wBelt * 0.68, tailY, tailZ + 0.024);
      root.add(bezel);
      const lens = new THREE.Mesh(lensGeo, brakeLightActiveMaterial.clone());
      lens.position.set(side * tail.wBelt * 0.68, tailY, tailZ + 0.015);
      root.add(lens);
      brakeLightMeshes.push(lens);
    });
  } else {
    [-1, 1].forEach((side) => {
      const bl = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, bp.taillight === 'mclaren-ribbon' ? 0.035 : 0.068, 0.06),
        brakeLightActiveMaterial.clone()
      );
      bl.position.set(side * tail.wBelt * 0.64, tailY, tailZ + 0.022);
      root.add(bl);
      brakeLightMeshes.push(bl);
    });
  }

  let spoilerPivot: THREE.Group | undefined;
  const wingMount = surfAt(0.43);
  if (spec.spoilerType !== 'none' || bp.hasTwinFin || bp.hasTallWing) {
    spoilerPivot = new THREE.Group();
    spoilerPivot.position.set(0, wingMount.yCrown, wingMount.z);

    if (bp.hasTwinFin) {
      [-1, 1].forEach((side) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.56), accentMaterial);
        fin.position.set(side * bodyWidth * 0.22, 0.15, -0.10);
        fin.rotation.x = -0.12;
        spoilerPivot!.add(fin);
      });
    } else if (spec.spoilerType === 'gt-wing' || spec.spoilerType === 'active' || bp.hasTallWing) {
      const wingSpan = bodyWidth * (bp.hasTallWing ? 1.12 : spec.spoilerType === 'gt-wing' ? 1.18 : 1.04);
      const wingHeight = bp.hasTallWing ? 0.48 : spec.spoilerType === 'gt-wing' ? 0.36 : 0.22;
      const chord = bp.hasTallWing ? 0.34 : spec.spoilerType === 'gt-wing' ? 0.32 : 0.24;

      const airfoil = new THREE.Mesh(buildAirfoilGeometry(wingSpan, chord, 0.044), carbonMaterial);
      airfoil.position.set(0, wingHeight, 0.04);
      airfoil.rotation.x = 0.08;
      spoilerPivot.add(airfoil);

      [-0.36, 0.36].forEach((sx) => {
        addPillarTube(
          spoilerPivot!,
          [
            new THREE.Vector3(sx, 0, -0.04),
            new THREE.Vector3(sx, wingHeight * 0.72, -0.02),
            new THREE.Vector3(sx, wingHeight + 0.02, 0.08),
          ],
          0.022,
          carbonMaterial
        );
      });

      if (spec.downforceCoefficient > 1.0) {
        const flap = new THREE.Mesh(buildAirfoilGeometry(wingSpan * 0.96, chord * 0.42, 0.024), accentMaterial);
        flap.position.set(0, wingHeight + 0.055, 0.13);
        flap.rotation.x = 0.26;
        spoilerPivot.add(flap);
      }

      const epGeo = new THREE.BoxGeometry(0.024, 0.19, chord * 1.25);
      [-1, 1].forEach((side) => {
        const ep = new THREE.Mesh(epGeo, accentMaterial);
        ep.position.set(side * (wingSpan * 0.50), wingHeight, 0.04);
        spoilerPivot!.add(ep);
      });
    } else if (spec.spoilerType === 'ducktail' || spec.spoilerType === 'lip') {
      const duck = new THREE.Mesh(buildAirfoilGeometry(tail.wBelt * 1.88, 0.16, 0.065), accentMaterial);
      duck.position.set(0, 0.06, 0.08);
      duck.rotation.x = -0.34;
      spoilerPivot.add(duck);
    } else if (spec.spoilerType === 'prototype-fin') {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.40, bodyLength * 0.42), accentMaterial);
      fin.position.set(0, 0.20, -bodyLength * 0.16);
      spoilerPivot.add(fin);
      const wing = new THREE.Mesh(buildAirfoilGeometry(bodyWidth * 1.15, 0.34, 0.042), carbonMaterial);
      wing.position.set(0, 0.40, 0.02);
      spoilerPivot.add(wing);
    } else if (spec.spoilerType === 'rally-wing') {
      const upper = new THREE.Mesh(buildAirfoilGeometry(bodyWidth * 0.98, 0.32, 0.054), bodyMaterial);
      upper.position.set(0, 0.38, 0.02);
      spoilerPivot.add(upper);
      const lower = new THREE.Mesh(buildAirfoilGeometry(bodyWidth * 0.92, 0.20, 0.032), carbonMaterial);
      lower.position.set(0, 0.24, 0.06);
      spoilerPivot.add(lower);
      [-1, 1].forEach((side) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.26), bodyMaterial);
        st.position.set(side * bodyWidth * 0.46, 0.19, 0.02);
        spoilerPivot!.add(st);
      });
    }

    root.add(spoilerPivot);
  }

  if (bp.hasMudflaps) {
    [-halfTrack, halfTrack].forEach((mx) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.028), accentMaterial);
      flap.position.set(mx, 0.16, halfWheelbase + spec.tireRadiusM * 0.96);
      root.add(flap);
    });
  }

  const exhaustPipes: THREE.Vector3[] = [];
  let backfireFlameMesh: THREE.Mesh | undefined;
  if (bp.exhaust !== 'none' && bp.exhaust !== 'side-pipes') {
    const tipMat = spec.bodyStyle === 'jdm' ? titaniumBurnMaterial : chromeMaterial;
    const baseY = bp.hasHighExhaust ? tailY + 0.05 : tail.yBot + 0.07;
    let layoutPts: [number, number][] = [[-0.26, baseY], [0.26, baseY]];
    let pipeR = 0.052;

    if (bp.exhaust === 'pagani-quad-center') {
      layoutPts = [[-0.08, baseY + 0.06], [0.08, baseY + 0.06], [-0.08, baseY - 0.04], [0.08, baseY - 0.04]];
      pipeR = 0.044;
    } else if (bp.exhaust === 'triple-triangle') {
      layoutPts = [[0, baseY + 0.06], [-0.09, baseY - 0.02], [0.09, baseY - 0.02]];
      pipeR = 0.046;
    } else if (bp.exhaust === 'triple-center') {
      layoutPts = [[-0.10, baseY], [0, baseY], [0.10, baseY]];
      pipeR = 0.044;
    } else if (bp.exhaust === 'twin-center') {
      layoutPts = [[-0.10, baseY], [0.10, baseY]];
      pipeR = 0.056;
    } else if (bp.exhaust === 'quad-wide') {
      layoutPts = [[-0.44, baseY], [-0.30, baseY], [0.30, baseY], [0.44, baseY]];
      pipeR = 0.046;
    } else if (bp.exhaust === 'single-cannon') {
      layoutPts = [[0.32, baseY]];
      pipeR = 0.068;
    }

    layoutPts.forEach(([px, py]) => {
      const tip = createHollowExhaustTip(pipeR, 0.22, tipMat, exhaustBoreMaterial);
      tip.position.set(px, py, tailZ + 0.04);
      root.add(tip);
      exhaustPipes.push(new THREE.Vector3(px, py, tailZ + 0.14));
    });

    const flameGeo = new THREE.ConeGeometry(0.095, 0.54, 8);
    flameGeo.rotateX(-Math.PI / 2);
    backfireFlameMesh = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
    );
    backfireFlameMesh.position.set(exhaustPipes[0].x, exhaustPipes[0].y, tailZ + 0.30);
    root.add(backfireFlameMesh);
  }

  const tireRadius = spec.tireRadiusM;
  const frontWidth = bp.archetype === 'open-wheel-track' ? 0.24 : 0.30;
  const rearWidth = bp.archetype === 'open-wheel-track' ? 0.29 : 0.37;
  const tireSegs = lowDetail ? 12 : isSoftwareGl ? 16 : 26;

  const frontTireGeo = buildWheelTireProfile(tireRadius, frontWidth, tireSegs);
  const rearTireGeo = buildWheelTireProfile(tireRadius, rearWidth, tireSegs);

  const tireMat = new THREE.MeshStandardMaterial(
    lowDetail
      ? { color: 0x18181b, roughness: 0.86, metalness: 0.08 }
      : { color: 0x18181b, roughness: 0.86, metalness: 0.08, map: treadMap }
  );
  const rimMat = new THREE.MeshStandardMaterial({
    color: lowDetail ? rimColor.clone().lerp(new THREE.Color(0xe2e8f0), 0.3) : rimColor,
    roughness: lowDetail ? 0.24 : 0.14,
    metalness: lowDetail ? 0.65 : 0.92,
  });
  const barrelMat = lowDetail
    ? rimMat
    : new THREE.MeshStandardMaterial({
        color: rimColor,
        roughness: 0.18,
        metalness: 0.92,
        side: THREE.DoubleSide,
      });
  const caliperMat = new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.24, metalness: 0.55 });
  const caliperGeo = new THREE.BoxGeometry(0.11, 0.19, 0.15);

  const brakeDiscMeshes: THREE.Mesh[] = [];
  const sharedFrontRimGeo = new THREE.CylinderGeometry(tireRadius * 0.70, tireRadius * 0.70, frontWidth * 1.02, lowDetail ? 10 : 18).rotateZ(Math.PI / 2);
  const sharedRearRimGeo = new THREE.CylinderGeometry(tireRadius * 0.70, tireRadius * 0.70, rearWidth * 1.02, lowDetail ? 10 : 18).rotateZ(Math.PI / 2);
  const sharedFrontCapGeo = lowDetail ? new THREE.CylinderGeometry(tireRadius * 0.28, tireRadius * 0.28, frontWidth * 1.06, 8).rotateZ(Math.PI / 2) : null;
  const sharedRearCapGeo = lowDetail ? new THREE.CylinderGeometry(tireRadius * 0.28, tireRadius * 0.28, rearWidth * 1.06, 8).rotateZ(Math.PI / 2) : null;

  const sharedFrontBarrelGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.72, tireRadius * 0.72, frontWidth * 0.94, 18, 1, true).rotateZ(Math.PI / 2);
  const sharedRearBarrelGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.72, tireRadius * 0.72, rearWidth * 0.94, 18, 1, true).rotateZ(Math.PI / 2);
  const sharedLipGeo = lowDetail ? null : new THREE.TorusGeometry(tireRadius * 0.71, 0.022, 6, 18).rotateY(Math.PI / 2);
  const sharedFrontHubGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.17, tireRadius * 0.17, frontWidth * 0.98, 10).rotateZ(Math.PI / 2);
  const sharedRearHubGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.17, tireRadius * 0.17, rearWidth * 0.98, 10).rotateZ(Math.PI / 2);
  const spokeCount =
    bp.wheelStyle === 'wire-classic'
      ? 12
      : bp.wheelStyle === 'mesh-bbs'
      ? 10
      : bp.wheelStyle === 'seven-blade'
      ? 7
      : bp.wheelStyle === 'six-rally'
      ? 6
      : 5;
  const sharedSpokeGeo = lowDetail
    ? null
    : new THREE.BoxGeometry(0.036, tireRadius * 1.38, bp.wheelStyle === 'turbofan' ? 0.13 : bp.wheelStyle === 'wire-classic' ? 0.02 : 0.038);
  const sharedRotorGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.56, tireRadius * 0.56, 0.04, 14).rotateZ(Math.PI / 2);
  const sharedRotorMat = lowDetail
    ? null
    : new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: new THREE.Color(0xff4500),
        emissiveIntensity: 0,
        roughness: 0.30,
        metalness: 0.88,
        map: rotorMap,
      });

  function buildWheel(isRear: boolean, sideSign: -1 | 1): { wheelGroup: THREE.Group; spinPivot: THREE.Group } {
    const w = isRear ? rearWidth : frontWidth;
    const wheelGroup = new THREE.Group();
    const spinPivot = new THREE.Group();

    spinPivot.add(new THREE.Mesh(isRear ? rearTireGeo : frontTireGeo, tireMat));

    if (lowDetail) {
      spinPivot.add(new THREE.Mesh(isRear ? sharedRearRimGeo : sharedFrontRimGeo, rimMat));
      spinPivot.add(new THREE.Mesh(isRear ? sharedRearCapGeo! : sharedFrontCapGeo!, accentMaterial));
      wheelGroup.add(spinPivot);
      return { wheelGroup, spinPivot };
    }

    spinPivot.add(new THREE.Mesh(isRear ? sharedRearBarrelGeo! : sharedFrontBarrelGeo!, barrelMat));

    const rimLip = new THREE.Mesh(sharedLipGeo!, rimMat);
    rimLip.position.x = sideSign * (w * 0.44);
    spinPivot.add(rimLip);

    const machinedOuterLip = new THREE.Mesh(sharedLipGeo!, chromeMaterial);
    machinedOuterLip.scale.set(1.03, 1.03, 1.03);
    machinedOuterLip.position.x = sideSign * (w * 0.455);
    spinPivot.add(machinedOuterLip);

    const hubMat = bp.hasCenterLock ? accentMaterial : rimMat;
    spinPivot.add(new THREE.Mesh(isRear ? sharedRearHubGeo! : sharedFrontHubGeo!, hubMat));

    const hubCapRing = new THREE.Mesh(
      new THREE.TorusGeometry(tireRadius * 0.14, 0.012, 6, 12).rotateY(Math.PI / 2),
      chromeMaterial
    );
    hubCapRing.position.x = sideSign * (w * 0.485);
    spinPivot.add(hubCapRing);

    const spokeMat = bp.wheelStyle === 'wire-classic' ? chromeMaterial : rimMat;
    if (bp.wheelStyle === 'turbofan') {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(tireRadius * 0.66, 18).rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2),
        rimMat
      );
      disc.position.x = sideSign * (w * 0.42);
      spinPivot.add(disc);
    } else {
      for (let i = 0; i < spokeCount; i++) {
        const spoke = new THREE.Mesh(sharedSpokeGeo!, spokeMat);
        spoke.position.x = sideSign * (w * 0.40);
        spoke.rotation.x = (i * Math.PI) / spokeCount;
        spinPivot.add(spoke);
        if (bp.wheelStyle === 'twin-five' || bp.wheelStyle === 'y-spoke') {
          const twin = new THREE.Mesh(sharedSpokeGeo!, spokeMat);
          twin.position.x = sideSign * (w * 0.40);
          twin.rotation.x = (i * Math.PI) / spokeCount + (bp.wheelStyle === 'y-spoke' ? 0.16 : 0.08);
          spinPivot.add(twin);
        }
      }
    }

    wheelGroup.add(spinPivot);

    const rotor = new THREE.Mesh(sharedRotorGeo!, sharedRotorMat!);
    rotor.position.x = sideSign * (w * 0.12);
    wheelGroup.add(rotor);
    brakeDiscMeshes.push(rotor);

    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(sideSign * (w * 0.17), tireRadius * 0.36, 0.08);
    wheelGroup.add(caliper);

    return { wheelGroup, spinPivot };
  }

  const flSteerPivot = new THREE.Group();
  flSteerPivot.position.set(-halfTrack, tireRadius, -halfWheelbase);
  const flWheel = buildWheel(false, -1);
  flSteerPivot.add(flWheel.wheelGroup);
  root.add(flSteerPivot);

  const frSteerPivot = new THREE.Group();
  frSteerPivot.position.set(halfTrack, tireRadius, -halfWheelbase);
  const frWheel = buildWheel(false, 1);
  frSteerPivot.add(frWheel.wheelGroup);
  root.add(frSteerPivot);

  const rlWheelGroup = new THREE.Group();
  rlWheelGroup.position.set(-halfTrack, tireRadius, halfWheelbase);
  const rlWheel = buildWheel(true, -1);
  rlWheelGroup.add(rlWheel.wheelGroup);
  root.add(rlWheelGroup);

  const rrWheelGroup = new THREE.Group();
  rrWheelGroup.position.set(halfTrack, tireRadius, halfWheelbase);
  const rrWheel = buildWheel(true, 1);
  rrWheelGroup.add(rrWheel.wheelGroup);
  root.add(rrWheelGroup);

  if (bp.archetype !== 'open-wheel-track') {
    const wellRadius = tireRadius * 1.15;
    const wellLinerMat = new THREE.MeshStandardMaterial({
      color: 0x050507,
      roughness: 0.96,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const wellCoords: [number, number, number][] = [
      [-1, -halfWheelbase, frontWidth],
      [1, -halfWheelbase, frontWidth],
      [-1, halfWheelbase, rearWidth],
      [1, halfWheelbase, rearWidth],
    ];
    const flareGeo = new THREE.TorusGeometry(wellRadius, 0.036, 7, 18, Math.PI).rotateY(Math.PI / 2);
    wellCoords.forEach(([side, wz, ww]) => {
      const linerGeo = new THREE.CylinderGeometry(wellRadius, wellRadius, ww * 1.12, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
      const liner = new THREE.Mesh(linerGeo, wellLinerMat);
      liner.position.set(side * (halfTrack - ww * 0.14), tireRadius + 0.015, wz);
      root.add(liner);

      const archBacking = new THREE.Mesh(
        new THREE.CircleGeometry(wellRadius * 1.02, 16, 0, Math.PI).rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2),
        wellLinerMat
      );
      archBacking.position.set(side * (halfTrack - ww * 0.62), tireRadius + 0.015, wz);
      root.add(archBacking);

      if (!lowDetail) {
        const flare = new THREE.Mesh(flareGeo, bodyMaterial);
        flare.scale.set(1.0, 0.98, 1.02);
        flare.position.set(side * (halfTrack + ww * 0.44), tireRadius + 0.025, wz);
        root.add(flare);
      }
    });
  }

  const shadowGeo = new THREE.PlaneGeometry(bodyWidth * 1.48, bodyLength * 1.24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, opacity: 0.84, depthWrite: false })
  );
  shadowMesh.position.set(0, 0.025, 0);
  root.add(shadowMesh);

  return {
    root,
    bodyMesh,
    brakeLightMeshes,
    headlightMeshes,
    brakeDiscMeshes,
    wheels: [flWheel.spinPivot, frWheel.spinPivot, rlWheel.spinPivot, rrWheel.spinPivot],
    frontWheelSteerPivots: [flSteerPivot, frSteerPivot],
    spoilerPivot,
    exhaustPipes,
    backfireFlameMesh,
  };
}
