import * as THREE from 'three';
import { build95ExtraTracks } from './trackCatalog100';
import {
  addCitySkylineBatch,
  addHorizonMountainRing,
  addOuterGrandstand,
  addPalmTreeInstancedBatch,
  addRealisticForestBatch,
  addStreetLightsSpline,
  computeLoopSignedArea,
  findSafeOuterBuildingPosition,
  findSafeOuterPosition,
  getBeachSandTexture,
  getLoopBounds,
  getNeonBillboardTexture,
  getOceanWaterTexture,
  getOutwardNormal,
  getTexturedBiomeGround,
  getWetRoughnessMap,
  isOutsideTrackSafe,
} from './gtaSceneryBuilder';

export interface TrackCheckpoint {
  index: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  width: number;
  isFinishLine: boolean;
  sector: 1 | 2 | 3;
}

export interface TrafficCarCollider {
  x: number;
  z: number;
  headingRad: number;
  speedMs: number;
}

export interface BuiltTrack {
  id: string;
  name: string;
  root: THREE.Group;
  checkpoints: TrackCheckpoint[];
  splinePoints: THREE.Vector3[];
  startPosition: THREE.Vector3;
  startHeading: number;
  totalLengthM: number;
  isInfinite?: boolean;
  isFreeDrive?: boolean;
  freeDriveBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  barrierHalfWidthM?: number;
  updateInfinite?: (x: number, z: number) => void;
  updateTraffic?: (dt: number, camX?: number, camZ?: number, fwdX?: number, fwdZ?: number, maxDist?: number) => void;
  getTrafficObstacles?: () => TrafficCarCollider[];
  checkSurface: (x: number, z: number) => { friction: number; onTrack: boolean; onCurbs: boolean; distFromCenter: number };
}

export interface TrackSpec {
  id: string;
  name: string;
  location: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Technical' | 'High-Speed';
  lengthM: number;
  turns: number;
  tagline: string;
  isInfinite?: boolean;
  isFreeDrive?: boolean;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  builder: (isSoftwareGl: boolean) => BuiltTrack;
}

let cachedAsphaltTexture: THREE.CanvasTexture | null = null;
let cachedNightHighwayTexture: THREE.CanvasTexture | null = null;
let cachedCurbTexture: THREE.CanvasTexture | null = null;
let cachedTokyoNeonTexture: THREE.CanvasTexture | null = null;

function getAsphaltTexture(): THREE.CanvasTexture {
  if (cachedAsphaltTexture) return cachedAsphaltTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 20000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const gray = Math.floor(18 + Math.random() * 55);
    ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(18, 0, 14, 512);
  ctx.fillRect(480, 0, 14, 512);

  ctx.fillStyle = '#fbbf24';
  for (let y = 0; y < 512; y += 48) {
    ctx.fillRect(250, y, 12, 28);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedAsphaltTexture = texture;
  return texture;
}

function getNightHighwayTexture(): THREE.CanvasTexture {
  if (cachedNightHighwayTexture) return cachedNightHighwayTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const gray = Math.floor(15 + Math.random() * 30);
    ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(20, 0, 12, 512);
  ctx.fillRect(480, 0, 12, 512);

  ctx.fillStyle = '#fbbf24';
  for (let y = 0; y < 512; y += 72) {
    ctx.fillRect(170, y, 8, 42);
    ctx.fillRect(334, y, 8, 42);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedNightHighwayTexture = texture;
  return texture;
}

function getCurbTexture(): THREE.CanvasTexture {
  if (cachedCurbTexture) return cachedCurbTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 64, 128, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedCurbTexture = texture;
  return texture;
}

function getTokyoBuildingTexture(): THREE.CanvasTexture {
  if (cachedTokyoNeonTexture) return cachedTokyoNeonTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 256, 512);

  for (let x = 16; x < 240; x += 24) {
    for (let y = 16; y < 500; y += 28) {
      if (Math.random() > 0.35) {
        const isWarm = Math.random() > 0.4;
        ctx.fillStyle = isWarm ? 'rgba(254, 240, 138, 0.85)' : 'rgba(56, 189, 248, 0.85)';
        ctx.fillRect(x, y, 16, 18);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedTokyoNeonTexture = texture;
  return texture;
}

function buildTrackMeshFromSpline(
  spline: THREE.CatmullRomCurve3,
  trackWidth: number,
  curbWidth: number,
  asphaltTex: THREE.CanvasTexture,
  curbTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): { root: THREE.Group; splinePoints: THREE.Vector3[]; checkpoints: TrackCheckpoint[]; totalLengthM: number } {
  const root = new THREE.Group();
  const splineSegments = isSoftwareGl ? 200 : 320;
  const splinePoints = spline.getPoints(splineSegments);
  const totalLengthM = spline.getLength();

  const trackGeo = new THREE.BufferGeometry();
  const curbGeo = new THREE.BufferGeometry();

  const trackVertices: number[] = [];
  const trackNormals: number[] = [];
  const trackUvs: number[] = [];
  const trackIndices: number[] = [];

  const curbVertices: number[] = [];
  const curbNormals: number[] = [];
  const curbUvs: number[] = [];
  const curbIndices: number[] = [];

  const tileRepeatsRoad = Math.max(24, Math.round(totalLengthM / 22));
  const tileRepeatsCurb = Math.max(70, Math.round(totalLengthM / 8));

  for (let i = 0; i <= splineSegments; i++) {
    const t = i / splineSegments;
    const pt = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const leftPt = new THREE.Vector3().copy(pt).addScaledVector(normal, -trackWidth * 0.5);
    const rightPt = new THREE.Vector3().copy(pt).addScaledVector(normal, trackWidth * 0.5);

    trackVertices.push(leftPt.x, leftPt.y + 0.02, leftPt.z);
    trackNormals.push(0, 1, 0);
    trackUvs.push(0, t * tileRepeatsRoad);

    trackVertices.push(rightPt.x, rightPt.y + 0.02, rightPt.z);
    trackNormals.push(0, 1, 0);
    trackUvs.push(1, t * tileRepeatsRoad);

    const leftCurbOuter = new THREE.Vector3().copy(leftPt).addScaledVector(normal, -curbWidth);
    const rightCurbOuter = new THREE.Vector3().copy(rightPt).addScaledVector(normal, curbWidth);

    curbVertices.push(leftCurbOuter.x, leftCurbOuter.y + 0.04, leftCurbOuter.z);
    curbNormals.push(0, 1, 0);
    curbUvs.push(0, t * tileRepeatsCurb);

    curbVertices.push(leftPt.x, leftPt.y + 0.025, leftPt.z);
    curbNormals.push(0, 1, 0);
    curbUvs.push(1, t * tileRepeatsCurb);

    curbVertices.push(rightPt.x, rightPt.y + 0.025, rightPt.z);
    curbNormals.push(0, 1, 0);
    curbUvs.push(0, t * tileRepeatsCurb);

    curbVertices.push(rightCurbOuter.x, rightCurbOuter.y + 0.04, rightCurbOuter.z);
    curbNormals.push(0, 1, 0);
    curbUvs.push(1, t * tileRepeatsCurb);

    if (i < splineSegments) {
      const baseIdx = i * 2;
      trackIndices.push(baseIdx, baseIdx + 1, baseIdx + 2);
      trackIndices.push(baseIdx + 1, baseIdx + 3, baseIdx + 2);

      const curbBaseIdx = i * 4;
      curbIndices.push(curbBaseIdx, curbBaseIdx + 1, curbBaseIdx + 4);
      curbIndices.push(curbBaseIdx + 1, curbBaseIdx + 5, curbBaseIdx + 4);
      curbIndices.push(curbBaseIdx + 2, curbBaseIdx + 3, curbBaseIdx + 6);
      curbIndices.push(curbBaseIdx + 3, curbBaseIdx + 7, curbBaseIdx + 6);
    }
  }

  trackGeo.setAttribute('position', new THREE.Float32BufferAttribute(trackVertices, 3));
  trackGeo.setAttribute('normal', new THREE.Float32BufferAttribute(trackNormals, 3));
  trackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(trackUvs, 2));
  trackGeo.setIndex(trackIndices);

  asphaltTex.repeat.set(1, 1);
  const trackMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughnessMap: getWetRoughnessMap(),
    roughness: 0.68,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.receiveShadow = !isSoftwareGl;
  root.add(trackMesh);

  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbVertices, 3));
  curbGeo.setAttribute('normal', new THREE.Float32BufferAttribute(curbNormals, 3));
  curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
  curbGeo.setIndex(curbIndices);

  curbTex.repeat.set(1, 1);
  const curbMat = new THREE.MeshStandardMaterial({
    map: curbTex,
    roughness: 0.65,
    metalness: 0.1,
  });
  const curbMesh = new THREE.Mesh(curbGeo, curbMat);
  curbMesh.receiveShadow = !isSoftwareGl;
  root.add(curbMesh);

  const barrierOffset = trackWidth * 0.5 + curbWidth + 3.4;
  const postCount = 110;
  const railPostGeo = new THREE.BoxGeometry(0.42, 1.05, 3.0);
  const railPostMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.4 });
  const railInst = new THREE.InstancedMesh(railPostGeo, railPostMat, postCount * 2);
  const pDummy = new THREE.Object3D();
  for (let i = 0; i < postCount; i++) {
    const t = i / postCount;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const norm = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
    const rotY = Math.atan2(tan.x, tan.z);
    [-1, 1].forEach((side, si) => {
      const pos = pt.clone().addScaledVector(norm, side * barrierOffset);
      pDummy.position.set(pos.x, 0.52, pos.z);
      pDummy.rotation.set(0, rotY, 0);
      pDummy.updateMatrix();
      railInst.setMatrixAt(i * 2 + si, pDummy.matrix);
    });
  }
  railInst.instanceMatrix.needsUpdate = true;
  railInst.computeBoundingSphere();
  root.add(railInst);

  const checkpoints: TrackCheckpoint[] = [];
  const checkCount = 18;
  for (let i = 0; i < checkCount; i++) {
    const t = i / checkCount;
    const pos = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const sector = i < checkCount / 3 ? 1 : (i < (checkCount * 2) / 3 ? 2 : 3);
    checkpoints.push({
      index: i,
      position: pos,
      tangent,
      width: trackWidth + 4,
      isFinishLine: i === 0,
      sector,
    });
  }

  return { root, splinePoints, checkpoints, totalLengthM };
}

export function generateApexCircuit(isSoftwareGl: boolean = false): BuiltTrack {
  const waypoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -180),
    new THREE.Vector3(45, 0, -260),
    new THREE.Vector3(120, 0, -280),
    new THREE.Vector3(200, 0, -220),
    new THREE.Vector3(240, 0, -120),
    new THREE.Vector3(220, 0, -30),
    new THREE.Vector3(180, 0, 10),
    new THREE.Vector3(210, 0, 50),
    new THREE.Vector3(230, 0, 140),
    new THREE.Vector3(190, 0, 240),
    new THREE.Vector3(120, 0, 310),
    new THREE.Vector3(50, 0, 270),
    new THREE.Vector3(30, 0, 180),
    new THREE.Vector3(-40, 0, 120),
    new THREE.Vector3(-80, 0, 40),
    new THREE.Vector3(-60, 0, -40),
    new THREE.Vector3(-20, 0, -8),
  ];

  const trackSpline = new THREE.CatmullRomCurve3(waypoints, true, 'centripetal');
  const trackWidth = 14;
  const curbWidth = 1.4;

  const { root, splinePoints, checkpoints, totalLengthM } = buildTrackMeshFromSpline(
    trackSpline,
    trackWidth,
    curbWidth,
    getAsphaltTexture(),
    getCurbTexture(),
    isSoftwareGl
  );
  root.name = 'circuit_apex_gp';

  const terrainGeo = new THREE.PlaneGeometry(1400, 1400);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(terrainGeo, getTexturedBiomeGround('gp'));
  terrain.position.y = -0.02;
  root.add(terrain);

  const signedArea = computeLoopSignedArea(splinePoints);
  const bounds = getLoopBounds(splinePoints);
  const minClearance = trackWidth * 0.5 + curbWidth + 16;

  const standT = 0.06;
  const standBasePt = trackSpline.getPointAt(standT);
  const standTan = trackSpline.getTangentAt(standT).normalize();
  const standOut = getOutwardNormal(standTan, signedArea);
  const standYaw = Math.atan2(-standOut.z, standOut.x);
  const standRoadClear = trackWidth * 0.5 + curbWidth + 12;
  const standPos = findSafeOuterBuildingPosition(
    standBasePt,
    standOut,
    splinePoints,
    18.5,
    100,
    standYaw,
    trackWidth * 0.5 + 22,
    standRoadClear,
    220,
    1.05
  );
  if (standPos) {
    addOuterGrandstand(root, standPos, standYaw, 96, 'SILVERSTONE APEX GP', '#ef4444');
  }

  const towerT = 0.012;
  const towerBasePt = trackSpline.getPointAt(towerT);
  const towerTan = trackSpline.getTangentAt(towerT).normalize();
  const towerOut = getOutwardNormal(towerTan, signedArea);
  const towerYaw = Math.atan2(-towerOut.z, towerOut.x);
  const towerPos = findSafeOuterBuildingPosition(
    towerBasePt,
    towerOut,
    splinePoints,
    10.4,
    12.4,
    towerYaw,
    trackWidth * 0.5 + 20,
    standRoadClear,
    220,
    1.05
  );
  if (towerPos) {
    const pitTower = new THREE.Mesh(
      new THREE.BoxGeometry(10, 26, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 })
    );
    pitTower.position.set(towerPos.x, 13, towerPos.z);
    pitTower.rotation.y = Math.atan2(-towerOut.z, towerOut.x);
    root.add(pitTower);
    const towerGlass = new THREE.Mesh(
      new THREE.BoxGeometry(10.3, 4.2, 12.3),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.85 })
    );
    towerGlass.position.set(towerPos.x, 21.5, towerPos.z);
    towerGlass.rotation.y = Math.atan2(-towerOut.z, towerOut.x);
    root.add(towerGlass);
  }

  addStreetLightsSpline(root, trackSpline, trackWidth, isSoftwareGl ? 22 : 44, 0xfff7ed);

  const treePlacements: { x: number; z: number; scale: number; yaw: number; variant?: 'pine' | 'broadleaf' }[] = [];
  const outerRingCount = isSoftwareGl ? 72 : 168;
  for (let i = 0; i < outerRingCount; i++) {
    const t = ((i + 0.23) / outerRingCount) % 1;
    const pt = trackSpline.getPointAt(t);
    const tan = trackSpline.getTangentAt(t).normalize();
    const outNorm = getOutwardNormal(tan, signedArea);
    const dist = trackWidth * 0.5 + 24 + (i % 6) * 14;
    const safe = findSafeOuterPosition(pt, outNorm, splinePoints, dist, minClearance, 160);
    if (safe) {
      treePlacements.push({
        x: safe.x + Math.sin(i * 3.1) * 4,
        z: safe.z + Math.cos(i * 2.7) * 4,
        scale: 0.85 + (i % 5) * 0.2,
        yaw: i * 1.13,
        variant: i % 4 === 0 ? 'pine' : 'broadleaf',
      });
    }
  }
  const safeForest = treePlacements.filter((t) => isOutsideTrackSafe(t.x, t.z, splinePoints, minClearance));
  addRealisticForestBatch(root, safeForest, 'gp');
  addHorizonMountainRing(root, bounds.cx, bounds.cz, bounds.maxRadius + 240, 'gp');

  const gantryGeo = new THREE.BoxGeometry(trackWidth + 6, 1.4, 1.0);
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const gantry = new THREE.Mesh(gantryGeo, gantryMat);
  gantry.position.set(0, 6.6, 0);
  root.add(gantry);
  const gantryBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(trackWidth + 2, 2.2),
    new THREE.MeshBasicMaterial({ map: getNeonBillboardTexture('SID RACING GRAND PRIX', '#ef4444') })
  );
  gantryBanner.position.set(0, 6.8, -0.55);
  root.add(gantryBanner);

  const finishGeo = new THREE.PlaneGeometry(trackWidth, 2.0);
  finishGeo.rotateX(-Math.PI / 2);
  const finishMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const finish = new THREE.Mesh(finishGeo, finishMat);
  finish.position.set(0, 0.04, 0);
  root.add(finish);

  const checkSurface = (x: number, z: number) => {
    let minSqDist = Infinity;
    for (let i = 0; i < splinePoints.length; i++) {
      const p = splinePoints[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const sq = dx * dx + dz * dz;
      if (sq < minSqDist) minSqDist = sq;
    }
    const dist = Math.sqrt(minSqDist);
    if (dist <= trackWidth * 0.5) return { friction: 1.0, onTrack: true, onCurbs: false, distFromCenter: dist };
    if (dist <= trackWidth * 0.5 + curbWidth) return { friction: 0.94, onTrack: true, onCurbs: true, distFromCenter: dist };
    if (dist <= trackWidth * 0.5 + 7.0) return { friction: 0.58, onTrack: false, onCurbs: false, distFromCenter: dist };
    return { friction: 0.42, onTrack: false, onCurbs: false, distFromCenter: dist };
  };

  const startT = 0.025;
  const startPt = trackSpline.getPointAt(startT);
  const startTan = trackSpline.getTangentAt(startT).normalize();
  const startHeading = Math.atan2(-startTan.x, -startTan.z);

  return {
    id: 'apex-gp',
    name: 'Silverstone Apex Grand Prix',
    root,
    checkpoints,
    splinePoints,
    startPosition: new THREE.Vector3(startPt.x, 0, startPt.z),
    startHeading,
    totalLengthM,
    barrierHalfWidthM: trackWidth * 0.5 + curbWidth + 5.8,
    checkSurface,
  };
}

export function generateTokyoWanganCircuit(isSoftwareGl: boolean = false): BuiltTrack {
  const waypoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -240),
    new THREE.Vector3(30, 0, -380),
    new THREE.Vector3(120, 0, -450),
    new THREE.Vector3(260, 0, -420),
    new THREE.Vector3(340, 0, -320),
    new THREE.Vector3(320, 0, -140),
    new THREE.Vector3(280, 0, 20),
    new THREE.Vector3(220, 0, 180),
    new THREE.Vector3(140, 0, 310),
    new THREE.Vector3(30, 0, 360),
    new THREE.Vector3(-90, 0, 290),
    new THREE.Vector3(-140, 0, 160),
    new THREE.Vector3(-120, 0, 20),
    new THREE.Vector3(-60, 0, -40),
    new THREE.Vector3(-20, 0, -10),
  ];

  const trackSpline = new THREE.CatmullRomCurve3(waypoints, true, 'centripetal');
  const trackWidth = 15;
  const curbWidth = 1.0;

  const { root, splinePoints, checkpoints, totalLengthM } = buildTrackMeshFromSpline(
    trackSpline,
    trackWidth,
    curbWidth,
    getNightHighwayTexture(),
    getCurbTexture(),
    isSoftwareGl
  );
  root.name = 'circuit_tokyo_wangan';

  const waterGeo = new THREE.PlaneGeometry(1600, 1600);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    map: getOceanWaterTexture(),
    color: 0x0c2440,
    roughness: 0.14,
    metalness: 0.85,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.55;
  root.add(water);

  const signedArea = computeLoopSignedArea(splinePoints);
  const bounds = getLoopBounds(splinePoints);
  const roadClearance = trackWidth * 0.5 + curbWidth + 14;

  const buildingCount = isSoftwareGl ? 56 : 120;
  const skylinePlacements: { x: number; z: number; w: number; h: number; d: number; yaw: number; colorHex?: number }[] = [];
  for (let i = 0; i < buildingCount; i++) {
    const t = ((i + 0.15) / buildingCount) % 1;
    const pt = trackSpline.getPointAt(t);
    const tan = trackSpline.getTangentAt(t).normalize();
    const outNorm = getOutwardNormal(tan, signedArea);
    const w = 20 + (i % 3) * 8;
    const d = 20 + ((i + 1) % 3) * 8;
    const yaw = Math.atan2(tan.x, tan.z);
    const dist = trackWidth * 0.5 + 34 + (i % 6) * 20;
    const pos = findSafeOuterBuildingPosition(pt, outNorm, splinePoints, w, d, yaw, dist, roadClearance, 240, 1.12);
    if (pos) {
      skylinePlacements.push({
        x: pos.x,
        z: pos.z,
        w,
        h: 48 + (i % 7) * 22,
        d,
        yaw,
      });
    }
  }
  addCitySkylineBatch(root, skylinePlacements, 'tokyo-night');
  addHorizonMountainRing(root, bounds.cx, bounds.cz, bounds.maxRadius + 300, 'night-city');
  addStreetLightsSpline(root, trackSpline, trackWidth, isSoftwareGl ? 24 : 52, 0x38bdf8);

  const tokyoBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(trackWidth + 2, 2.4),
    new THREE.MeshBasicMaterial({ map: getNeonBillboardTexture('TOKYO WANGAN EXPRESSWAY', '#22d3ee') })
  );
  tokyoBanner.position.set(0, 7.6, -24);
  root.add(tokyoBanner);

  const checkSurface = (x: number, z: number) => {
    let minSqDist = Infinity;
    for (let i = 0; i < splinePoints.length; i++) {
      const p = splinePoints[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const sq = dx * dx + dz * dz;
      if (sq < minSqDist) minSqDist = sq;
    }
    const dist = Math.sqrt(minSqDist);
    if (dist <= trackWidth * 0.5) return { friction: 1.05, onTrack: true, onCurbs: false, distFromCenter: dist };
    if (dist <= trackWidth * 0.5 + curbWidth) return { friction: 0.95, onTrack: true, onCurbs: true, distFromCenter: dist };
    return { friction: 0.35, onTrack: false, onCurbs: false, distFromCenter: dist };
  };

  const startT = 0.025;
  const startPt = trackSpline.getPointAt(startT);
  const startTan = trackSpline.getTangentAt(startT).normalize();
  const startHeading = Math.atan2(-startTan.x, -startTan.z);

  return {
    id: 'tokyo-wangan',
    name: 'Tokyo Wangan Expressway',
    root,
    checkpoints,
    splinePoints,
    startPosition: new THREE.Vector3(startPt.x, 0, startPt.z),
    startHeading,
    totalLengthM,
    barrierHalfWidthM: trackWidth * 0.5 + curbWidth + 2.2,
    checkSurface,
  };
}

export function generateAlpineTougeCircuit(isSoftwareGl: boolean = false): BuiltTrack {
  const waypoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -120),
    new THREE.Vector3(60, 0, -180),
    new THREE.Vector3(140, 0, -170),
    new THREE.Vector3(120, 0, -80),
    new THREE.Vector3(40, 0, -20),
    new THREE.Vector3(80, 0, 80),
    new THREE.Vector3(160, 0, 110),
    new THREE.Vector3(220, 0, 200),
    new THREE.Vector3(170, 0, 290),
    new THREE.Vector3(90, 0, 260),
    new THREE.Vector3(-20, 0, 220),
    new THREE.Vector3(-90, 0, 140),
    new THREE.Vector3(-70, 0, 40),
    new THREE.Vector3(-30, 0, -10),
  ];

  const trackSpline = new THREE.CatmullRomCurve3(waypoints, true, 'centripetal');
  const trackWidth = 11;
  const curbWidth = 1.0;

  const { root, splinePoints, checkpoints, totalLengthM } = buildTrackMeshFromSpline(
    trackSpline,
    trackWidth,
    curbWidth,
    getAsphaltTexture(),
    getCurbTexture(),
    isSoftwareGl
  );
  root.name = 'circuit_alpine_touge';

  const terrainGeo = new THREE.PlaneGeometry(1400, 1400);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(terrainGeo, getTexturedBiomeGround('alpine'));
  terrain.position.y = -0.02;
  root.add(terrain);
  addStreetLightsSpline(root, trackSpline, trackWidth, isSoftwareGl ? 18 : 36, 0xfef08a);

  const signedArea = computeLoopSignedArea(splinePoints);
  const bounds = getLoopBounds(splinePoints);
  const minClearance = trackWidth * 0.5 + curbWidth + 14;

  const forestList: { x: number; z: number; scale: number; yaw: number; variant?: 'pine' | 'broadleaf' }[] = [];
  const edgePines = isSoftwareGl ? 70 : 160;
  for (let i = 0; i < edgePines; i++) {
    const t = ((i + 0.17) / edgePines) % 1;
    const pt = trackSpline.getPointAt(t);
    const tan = trackSpline.getTangentAt(t).normalize();
    const outNorm = getOutwardNormal(tan, signedArea);
    const dist = trackWidth * 0.5 + 16 + (i % 6) * 13;
    const safe = findSafeOuterPosition(pt, outNorm, splinePoints, dist, minClearance, 160);
    if (safe) {
      forestList.push({
        x: safe.x,
        z: safe.z,
        scale: 0.85 + (i % 5) * 0.18,
        yaw: i * 0.91,
        variant: 'pine',
      });
    }
  }
  const scatterCount = isSoftwareGl ? 40 : 110;
  for (let i = 0; i < scatterCount * 2 && forestList.length < edgePines + scatterCount; i++) {
    const ang = (i / (scatterCount * 2)) * Math.PI * 2 + (i % 7) * 0.19;
    const rad = bounds.maxRadius + 30 + (i % 10) * 28;
    const rx = bounds.cx + Math.cos(ang) * rad;
    const rz = bounds.cz + Math.sin(ang) * rad;
    if (isOutsideTrackSafe(rx, rz, splinePoints, minClearance + 12)) {
      forestList.push({
        x: rx,
        z: rz,
        scale: 1.0 + (i % 5) * 0.24,
        yaw: i * 1.37,
        variant: 'pine',
      });
    }
  }
  addRealisticForestBatch(root, forestList, 'alpine');
  addHorizonMountainRing(root, bounds.cx, bounds.cz, bounds.maxRadius + 240, 'alpine');

  const checkSurface = (x: number, z: number) => {
    let minSqDist = Infinity;
    for (let i = 0; i < splinePoints.length; i++) {
      const p = splinePoints[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const sq = dx * dx + dz * dz;
      if (sq < minSqDist) minSqDist = sq;
    }
    const dist = Math.sqrt(minSqDist);
    if (dist <= trackWidth * 0.5) return { friction: 1.0, onTrack: true, onCurbs: false, distFromCenter: dist };
    if (dist <= trackWidth * 0.5 + curbWidth) return { friction: 0.92, onTrack: true, onCurbs: true, distFromCenter: dist };
    return { friction: 0.38, onTrack: false, onCurbs: false, distFromCenter: dist };
  };

  const startT = 0.025;
  const startPt = trackSpline.getPointAt(startT);
  const startTan = trackSpline.getTangentAt(startT).normalize();
  const startHeading = Math.atan2(-startTan.x, -startTan.z);

  return {
    id: 'alpine-touge',
    name: 'Alpine Mountain Touge',
    root,
    checkpoints,
    splinePoints,
    startPosition: new THREE.Vector3(startPt.x, 0, startPt.z),
    startHeading,
    totalLengthM,
    barrierHalfWidthM: trackWidth * 0.5 + curbWidth + 3.2,
    checkSurface,
  };
}

export function generateCanyonDriftCircuit(isSoftwareGl: boolean = false): BuiltTrack {
  const waypoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -200),
    new THREE.Vector3(90, 0, -320),
    new THREE.Vector3(220, 0, -280),
    new THREE.Vector3(290, 0, -150),
    new THREE.Vector3(260, 0, 10),
    new THREE.Vector3(200, 0, 160),
    new THREE.Vector3(120, 0, 270),
    new THREE.Vector3(0, 0, 310),
    new THREE.Vector3(-140, 0, 230),
    new THREE.Vector3(-210, 0, 90),
    new THREE.Vector3(-160, 0, -70),
    new THREE.Vector3(-70, 0, -12),
  ];

  const trackSpline = new THREE.CatmullRomCurve3(waypoints, true, 'centripetal');
  const trackWidth = 16;
  const curbWidth = 1.6;

  const { root, splinePoints, checkpoints, totalLengthM } = buildTrackMeshFromSpline(
    trackSpline,
    trackWidth,
    curbWidth,
    getAsphaltTexture(),
    getCurbTexture(),
    isSoftwareGl
  );
  root.name = 'circuit_canyon_drift';

  const sandGeo = new THREE.PlaneGeometry(1400, 1400);
  sandGeo.rotateX(-Math.PI / 2);
  const sand = new THREE.Mesh(sandGeo, getTexturedBiomeGround('canyon'));
  sand.position.y = -0.02;
  root.add(sand);
  addStreetLightsSpline(root, trackSpline, trackWidth, isSoftwareGl ? 18 : 36, 0xfdba74);

  const signedArea = computeLoopSignedArea(splinePoints);
  const bounds = getLoopBounds(splinePoints);
  const minClearance = trackWidth * 0.5 + curbWidth + 24;

  const rockCount = isSoftwareGl ? 24 : 52;
  const rockPlacements: { x: number; z: number; s: number; rot: number }[] = [];
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2;
    const rad = bounds.maxRadius + 75 + (i % 5) * 32;
    const rx = bounds.cx + Math.cos(angle) * rad;
    const rz = bounds.cz + Math.sin(angle) * rad;
    if (isOutsideTrackSafe(rx, rz, splinePoints, minClearance + 28)) {
      rockPlacements.push({ x: rx, z: rz, s: 0.72 + (i % 5) * 0.16, rot: i * 0.87 });
    }
  }
  if (rockPlacements.length > 0) {
    const rockGeo = new THREE.CylinderGeometry(26, 46, 56, 6);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.94 });
    const rockInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockPlacements.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockPlacements.length; i++) {
      const r = rockPlacements[i];
      dummy.position.set(r.x, 24 * r.s, r.z);
      dummy.scale.set(r.s, r.s, r.s);
      dummy.rotation.y = r.rot;
      dummy.updateMatrix();
      rockInstanced.setMatrixAt(i, dummy.matrix);
    }
    rockInstanced.instanceMatrix.needsUpdate = true;
    rockInstanced.computeBoundingSphere();
    root.add(rockInstanced);
  }

  const desertTrees: { x: number; z: number; scale: number; yaw: number; variant?: 'pine' | 'broadleaf' }[] = [];
  const scrubCount = isSoftwareGl ? 32 : 72;
  for (let i = 0; i < scrubCount; i++) {
    const t = ((i + 0.31) / scrubCount) % 1;
    const pt = trackSpline.getPointAt(t);
    const tan = trackSpline.getTangentAt(t).normalize();
    const outNorm = getOutwardNormal(tan, signedArea);
    const safe = findSafeOuterPosition(pt, outNorm, splinePoints, trackWidth * 0.5 + 22 + (i % 5) * 12, minClearance, 160);
    if (safe) {
      desertTrees.push({ x: safe.x, z: safe.z, scale: 0.72 + (i % 4) * 0.16, yaw: i * 1.4, variant: 'broadleaf' });
    }
  }
  addRealisticForestBatch(root, desertTrees, 'canyon');
  addHorizonMountainRing(root, bounds.cx, bounds.cz, bounds.maxRadius + 240, 'canyon');

  const checkSurface = (x: number, z: number) => {
    let minSqDist = Infinity;
    for (let i = 0; i < splinePoints.length; i++) {
      const p = splinePoints[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const sq = dx * dx + dz * dz;
      if (sq < minSqDist) minSqDist = sq;
    }
    const dist = Math.sqrt(minSqDist);
    if (dist <= trackWidth * 0.5) return { friction: 1.0, onTrack: true, onCurbs: false, distFromCenter: dist };
    if (dist <= trackWidth * 0.5 + curbWidth) return { friction: 0.94, onTrack: true, onCurbs: true, distFromCenter: dist };
    if (dist <= trackWidth * 0.5 + 9.0) return { friction: 0.62, onTrack: false, onCurbs: false, distFromCenter: dist };
    return { friction: 0.45, onTrack: false, onCurbs: false, distFromCenter: dist };
  };

  const startT = 0.025;
  const startPt = trackSpline.getPointAt(startT);
  const startTan = trackSpline.getTangentAt(startT).normalize();
  const startHeading = Math.atan2(-startTan.x, -startTan.z);

  return {
    id: 'canyon-drift',
    name: 'Mojave Canyon Drift',
    root,
    checkpoints,
    splinePoints,
    startPosition: new THREE.Vector3(startPt.x, 0, startPt.z),
    startHeading,
    totalLengthM,
    barrierHalfWidthM: trackWidth * 0.5 + curbWidth + 6.5,
    checkSurface,
  };
}

let cachedRunwayTexture: THREE.CanvasTexture | null = null;

function getRunwayTexture(): THREE.CanvasTexture {
  if (cachedRunwayTexture) return cachedRunwayTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2432';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = Math.floor(20 + Math.random() * 34);
    ctx.fillStyle = `rgb(${g},${g + 3},${g + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const groove = (cx: number, w: number) => {
    const grad = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
    grad.addColorStop(0, 'rgba(6, 8, 12, 0)');
    grad.addColorStop(0.5, 'rgba(6, 8, 12, 0.34)');
    grad.addColorStop(1, 'rgba(6, 8, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - w, 0, w * 2, 512);
  };
  groove(176, 30);
  groove(226, 22);
  groove(286, 22);
  groove(336, 30);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, 0, 12, 512);
  ctx.fillRect(490, 0, 12, 512);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.fillRect(28, 0, 4, 512);
  ctx.fillRect(480, 0, 4, 512);

  ctx.fillStyle = '#fbbf24';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(249, y, 5, 76);
    ctx.fillRect(258, y, 5, 76);
  }

  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(132, y, 6, 60);
    ctx.fillRect(374, y, 6, 60);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  cachedRunwayTexture = texture;
  return texture;
}

export function generateSpeedStrip(isSoftwareGl: boolean = false): BuiltTrack {
  const root = new THREE.Group();
  root.name = 'circuit_speed_strip';

  const TRACK_WIDTH = 26;
  const CURB_WIDTH = 1.5;
  const CHUNK_LEN = 120;
  const NUM_CHUNKS = 8;

  const saltGeo = new THREE.PlaneGeometry(2400, 2400);
  saltGeo.rotateX(-Math.PI / 2);
  const saltPlane = new THREE.Mesh(saltGeo, getTexturedBiomeGround('salt'));
  saltPlane.position.y = -0.02;
  root.add(saltPlane);

  const roadGeo = new THREE.PlaneGeometry(TRACK_WIDTH, CHUNK_LEN);
  roadGeo.rotateX(-Math.PI / 2);
  const roadTex = getRunwayTexture();
  roadTex.repeat.set(1, 5);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughnessMap: getWetRoughnessMap(),
    roughness: 0.62,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const curbGeo = new THREE.PlaneGeometry(CURB_WIDTH, CHUNK_LEN);
  curbGeo.rotateX(-Math.PI / 2);
  const curbTex = getCurbTexture().clone();
  curbTex.needsUpdate = true;
  curbTex.repeat.set(1, 20);
  const curbMat = new THREE.MeshStandardMaterial({
    map: curbTex,
    roughness: 0.65,
    metalness: 0.08,
  });

  const railGeo = new THREE.BoxGeometry(0.45, 0.85, CHUNK_LEN);
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.45,
    metalness: 0.4,
  });

  const railSupportGeo = new THREE.BoxGeometry(0.24, 1.05, 0.24);
  const railSupportMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
  const pylonPostGeo = new THREE.BoxGeometry(0.42, 3.6, 0.42);
  const pylonTopGeo = new THREE.BoxGeometry(0.75, 0.75, 0.75);
  const pylonPostMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const pylonTopMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const gantryPillarGeo = new THREE.BoxGeometry(0.8, 8.5, 0.8);
  const gantryBeamGeo = new THREE.BoxGeometry(TRACK_WIDTH + 6.8, 1.1, 1.1);
  const gantryLedGeo = new THREE.BoxGeometry(TRACK_WIDTH + 4, 0.25, 1.25);
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 });
  const gantryLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const chunks: { group: THREE.Group; gantry: THREE.Group; idx: number }[] = [];
  for (let i = 0; i < NUM_CHUNKS; i++) {
    const g = new THREE.Group();

    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.02;
    road.receiveShadow = !isSoftwareGl;
    g.add(road);

    [-1, 1].forEach((side) => {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH * 0.5), 0.03, 0);
      g.add(curb);

      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 2.8), 0.42, 0);
      g.add(rail);

      for (let zOff = -54; zOff <= 54; zOff += 12) {
        const sup = new THREE.Mesh(railSupportGeo, railSupportMat);
        sup.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 3.05), 0.5, zOff);
        g.add(sup);
      }

      [-45, -15, 15, 45].forEach((zOff) => {
        const post = new THREE.Mesh(pylonPostGeo, pylonPostMat);
        post.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 4.2), 1.8, zOff);
        g.add(post);

        const cap = new THREE.Mesh(pylonTopGeo, pylonTopMat);
        cap.position.set(side * (TRACK_WIDTH * 0.5 + CURB_WIDTH + 4.2), 3.9, zOff);
        g.add(cap);
      });
    });

    const gantry = new THREE.Group();
    [-1, 1].forEach((side) => {
      const pillar = new THREE.Mesh(gantryPillarGeo, gantryMat);
      pillar.position.set(side * (TRACK_WIDTH * 0.5 + 3.0), 4.25, 0);
      gantry.add(pillar);
    });
    const beam = new THREE.Mesh(gantryBeamGeo, gantryMat);
    beam.position.set(0, 8.2, 0);
    gantry.add(beam);
    const led = new THREE.Mesh(gantryLedGeo, gantryLedMat);
    led.position.set(0, 7.65, 0);
    gantry.add(led);
    g.add(gantry);

    root.add(g);
    chunks.push({ group: g, gantry, idx: Number.NaN });
  }

  const startCanvas = document.createElement('canvas');
  startCanvas.width = 512;
  startCanvas.height = 32;
  const sCtx = startCanvas.getContext('2d')!;
  const cols = 32;
  const cw = startCanvas.width / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      sCtx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#18181b';
      sCtx.fillRect(c * cw, r * 16, cw, 16);
    }
  }
  const startTex = new THREE.CanvasTexture(startCanvas);
  startTex.colorSpace = THREE.SRGBColorSpace;
  const startLineGeo = new THREE.PlaneGeometry(TRACK_WIDTH, 1.3);
  startLineGeo.rotateX(-Math.PI / 2);
  const startLineMat = new THREE.MeshBasicMaterial({
    map: startTex,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const startLine = new THREE.Mesh(startLineGeo, startLineMat);
  startLine.position.set(0, 0.04, -2.8);
  root.add(startLine);

  const updateInfinite = (_x: number, z: number) => {
    const centerIdx = Math.floor(-z / CHUNK_LEN);
    saltPlane.position.z = Math.floor(z / 200) * 200;

    for (let i = 0; i < NUM_CHUNKS; i++) {
      const targetIdx = centerIdx - 2 + i;
      const chunk = chunks[i];
      if (chunk.idx !== targetIdx) {
        chunk.idx = targetIdx;
        chunk.group.position.z = -targetIdx * CHUNK_LEN - CHUNK_LEN * 0.5;
        chunk.gantry.visible = targetIdx !== 0;
      }
    }
  };

  updateInfinite(0, 0);

  const checkSurface = (x: number, _z: number) => {
    const dist = Math.abs(x);
    if (dist <= TRACK_WIDTH * 0.5) {
      return { friction: 1.08, onTrack: true, onCurbs: false, distFromCenter: dist };
    }
    if (dist <= TRACK_WIDTH * 0.5 + CURB_WIDTH) {
      return { friction: 0.94, onTrack: true, onCurbs: true, distFromCenter: dist };
    }
    return { friction: 0.72, onTrack: false, onCurbs: false, distFromCenter: dist };
  };

  return {
    id: 'speed-strip',
    name: 'Bonneville Infinite Strip',
    root,
    checkpoints: [],
    splinePoints: [],
    barrierHalfWidthM: TRACK_WIDTH * 0.5 + CURB_WIDTH + 2.575,
    startPosition: new THREE.Vector3(0, 0, 0),
    startHeading: 0,
    totalLengthM: Infinity,
    isInfinite: true,
    updateInfinite,
    checkSurface,
  };
}

export function generateViceMetroFreeDrive(isSoftwareGl: boolean = false): BuiltTrack {
  const root = new THREE.Group();
  root.name = 'circuit_vice_metro_free_drive';

  const bounds = { minX: -230, maxX: 132, minZ: -1160, maxZ: 210 };

  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 1700).rotateX(-Math.PI / 2),
    getTexturedBiomeGround('coastal')
  );
  cityGround.position.set(-70, -0.04, -480);
  root.add(cityGround);

  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(66, 1700).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: getBeachSandTexture(), roughness: 0.95 })
  );
  beach.position.set(122, -0.02, -480);
  root.add(beach);

  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 2200).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: getOceanWaterTexture(),
      roughness: 0.16,
      metalness: 0.72,
    })
  );
  ocean.position.set(840, -0.35, -480);
  root.add(ocean);

  const foamLine = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 1700).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 })
  );
  foamLine.position.set(148, -0.01, -480);
  root.add(foamLine);

  const blvdTex = getNightHighwayTexture();
  blvdTex.repeat.set(1, 34);
  const blvdMat = new THREE.MeshStandardMaterial({
    map: blvdTex,
    roughnessMap: getWetRoughnessMap(),
    roughness: 0.52,
    metalness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mainBlvd = new THREE.Mesh(new THREE.PlaneGeometry(30, 1480).rotateX(-Math.PI / 2), blvdMat);
  mainBlvd.position.set(0, 0.02, -500);
  mainBlvd.receiveShadow = !isSoftwareGl;
  root.add(mainBlvd);

  const westAve = new THREE.Mesh(new THREE.PlaneGeometry(22, 1480).rotateX(-Math.PI / 2), blvdMat);
  westAve.position.set(-135, 0.02, -500);
  root.add(westAve);

  const eastCoastRd = new THREE.Mesh(new THREE.PlaneGeometry(20, 1480).rotateX(-Math.PI / 2), blvdMat);
  eastCoastRd.position.set(78, 0.02, -500);
  root.add(eastCoastRd);

  const crossZList = [70, -220, -520, -820, -1080];
  crossZList.forEach((cz) => {
    const crossRd = new THREE.Mesh(new THREE.PlaneGeometry(350, 22).rotateX(-Math.PI / 2), blvdMat);
    crossRd.position.set(-60, 0.025, cz);
    root.add(crossRd);
  });

  const curbTex = getCurbTexture().clone();
  curbTex.needsUpdate = true;
  curbTex.repeat.set(1, 140);
  const sideCurbMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.35, roughness: 0.45 });
  const medianStripGeo = new THREE.BoxGeometry(1.4, 0.14, 1420);
  const medianStrip = new THREE.Mesh(medianStripGeo, sideCurbMat);
  medianStrip.position.set(0, 0.07, -500);
  root.add(medianStrip);

  const isRectClearOfViceRoads = (x: number, z: number, halfW: number, halfD: number): boolean => {
    const pad = 6;
    const x0 = x - halfW - pad;
    const x1 = x + halfW + pad;
    const z0 = z - halfD - pad;
    const z1 = z + halfD + pad;
    const overlaps = (ax0: number, ax1: number, az0: number, az1: number) =>
      x0 < ax1 && x1 > ax0 && z0 < az1 && z1 > az0;
    if (overlaps(-15, 15, -1240, 240)) return false;
    if (overlaps(-146, -124, -1240, 240)) return false;
    if (overlaps(68, 88, -1240, 240)) return false;
    for (let i = 0; i < crossZList.length; i++) {
      const cz = crossZList[i];
      if (overlaps(-235, 115, cz - 11, cz + 11)) return false;
    }
    return true;
  };

  const rawSkyPlacements: { x: number; z: number; w: number; h: number; d: number; yaw: number; colorHex?: number }[] = [];
  const artDecoColors = [0xfda4af, 0x67e8f9, 0xfde047, 0xc4b5fd, 0x86efac];

  for (let z = 120; z >= -1120; z -= 68) {
    rawSkyPlacements.push({
      x: 38 + ((Math.abs(z) / 68) % 2) * 3,
      z,
      w: 20,
      h: 24 + ((Math.abs(z) * 3) % 28),
      d: 32,
      yaw: 0,
      colorHex: artDecoColors[Math.abs(z / 68) % artDecoColors.length],
    });

    rawSkyPlacements.push({
      x: -54 - ((Math.abs(z) / 68) % 3) * 12,
      z,
      w: 28,
      h: 62 + ((Math.abs(z) * 7) % 68),
      d: 28,
      yaw: 0,
    });

    rawSkyPlacements.push({
      x: -186 - ((Math.abs(z) / 68) % 2) * 12,
      z: z + 18,
      w: 32,
      h: 72 + ((Math.abs(z) * 11) % 74),
      d: 30,
      yaw: 0,
    });
  }
  const skyPlacements = rawSkyPlacements.filter((b) =>
    isRectClearOfViceRoads(b.x, b.z, b.w * 1.12 * 0.5, b.d * 1.12 * 0.5)
  );
  addCitySkylineBatch(root, isSoftwareGl ? skyPlacements.slice(0, 38) : skyPlacements, 'vice-sunset');

  const isInCrossRoad = (z: number, pad = 16) => crossZList.some((cz) => Math.abs(z - cz) < pad);
  const palmSpots: { x: number; z: number; scale: number; yaw: number }[] = [];
  for (let z = 150; z >= -1120; z -= 26) {
    if (!isInCrossRoad(z)) {
      palmSpots.push({ x: -19.5, z, scale: 1.05 + (Math.abs(z) % 3) * 0.12, yaw: z * 0.1 });
    }
    if (!isInCrossRoad(z - 8)) {
      palmSpots.push({ x: 19.5, z: z - 8, scale: 1.05 + (Math.abs(z) % 4) * 0.1, yaw: z * 0.2 });
    }
    if (z % 52 === 0 && !isInCrossRoad(z)) {
      palmSpots.push({ x: 93, z, scale: 1.25, yaw: z * 0.3 });
    }
  }
  addPalmTreeInstancedBatch(root, isSoftwareGl ? palmSpots.slice(0, 68) : palmSpots);

  [-360, -760].forEach((vz) => {
    const viaduct = new THREE.Mesh(
      new THREE.BoxGeometry(360, 2.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    viaduct.position.set(-50, 9.2, vz);
    root.add(viaduct);
    const railNeon = new THREE.Mesh(
      new THREE.BoxGeometry(360, 0.4, 10.3),
      new THREE.MeshBasicMaterial({ color: vz === -360 ? 0xf43f5e : 0x22d3ee })
    );
    railNeon.position.set(-50, 9.8, vz);
    root.add(railNeon);
    const pierGeo = new THREE.BoxGeometry(2.4, 9.2, 2.4);
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    [-105, -24, 24, 58].forEach((px) => {
      const pier = new THREE.Mesh(pierGeo, pierMat);
      pier.position.set(px, 4.6, vz);
      root.add(pier);
    });
  });

  [-140, -420, -700, -960].forEach((gz, idx) => {
    const gBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 3.2),
      new THREE.MeshBasicMaterial({
        map: getNeonBillboardTexture(
          idx % 2 === 0 ? 'VICE OCEAN DRIVE · FREE DRIVE' : 'STARFISH ISLAND · DOWNTOWN BAY',
          idx % 2 === 0 ? '#f43f5e' : '#22d3ee'
        ),
      })
    );
    gBanner.position.set(0, 8.2, gz);
    root.add(gBanner);
    [-16, 16].forEach((sx) => {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 8.5, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 })
      );
      leg.position.set(sx, 4.25, gz);
      root.add(leg);
    });
  });

  const yachtPositions = [
    { x: 185, z: -120 },
    { x: 220, z: -460 },
    { x: 195, z: -820 },
  ];
  yachtPositions.forEach((y) => {
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(8, 3.2, 26),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 })
    );
    hull.position.set(y.x, 1.1, y.z);
    root.add(hull);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 3.0, 14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 })
    );
    cabin.position.set(y.x, 4.1, y.z - 2);
    root.add(cabin);
  });

  const poleCount = isSoftwareGl ? 32 : 64;
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.4, 6);
  const lampGeo = new THREE.BoxGeometry(1.1, 0.2, 0.5);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
  const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, poleCount);
  const pDum = new THREE.Object3D();
  for (let i = 0; i < poleCount; i++) {
    const lz = 150 - (i / poleCount) * 1280;
    const side = i % 2 === 0 ? 1 : -1;
    pDum.position.set(side * 15.8, 4.2, lz);
    pDum.updateMatrix();
    poleInst.setMatrixAt(i, pDum.matrix);
    pDum.position.set(side * 14.2, 8.4, lz);
    pDum.updateMatrix();
    lampInst.setMatrixAt(i, pDum.matrix);
  }
  poleInst.instanceMatrix.needsUpdate = true;
  lampInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  lampInst.computeBoundingSphere();
  root.add(poleInst);
  root.add(lampInst);

  interface CityTrafficCar {
    mesh: THREE.Group;
    x: number;
    z: number;
    dirZ: number;
    speedMs: number;
  }
  const trafficCars: CityTrafficCar[] = [];
  const trafficPalette = [0xfef08a, 0x38bdf8, 0xf43f5e, 0xe2e8f0, 0x34d399];
  const tBodyGeo = new THREE.BoxGeometry(1.9, 0.68, 4.4);
  const tCabinGeo = new THREE.BoxGeometry(1.55, 0.48, 2.2);
  const tGlassMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1, metalness: 0.85 });
  const tHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tTailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const tHeadGeo = new THREE.BoxGeometry(1.6, 0.16, 0.1);

  for (let i = 0; i < 12; i++) {
    const laneX = i % 3 === 0 ? 7.5 : i % 3 === 1 ? -7.5 : 78;
    const dirZ = laneX < 0 ? 1 : -1;
    const initZ = 100 - i * 95;
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      tBodyGeo,
      new THREE.MeshStandardMaterial({ color: trafficPalette[i % trafficPalette.length], roughness: 0.35, metalness: 0.6 })
    );
    body.position.y = 0.56;
    g.add(body);
    const cabin = new THREE.Mesh(tCabinGeo, tGlassMat);
    cabin.position.set(0, 1.1, 0.15);
    g.add(cabin);
    const head = new THREE.Mesh(tHeadGeo, tHeadMat);
    head.position.set(0, 0.58, -2.22);
    g.add(head);
    const tail = new THREE.Mesh(tHeadGeo, tTailMat);
    tail.position.set(0, 0.62, 2.22);
    g.add(tail);

    g.position.set(laneX, 0, initZ);
    g.rotation.y = dirZ < 0 ? 0 : Math.PI;
    root.add(g);
    trafficCars.push({ mesh: g, x: laneX, z: initZ, dirZ, speedMs: 16 + (i % 4) * 3.5 });
  }

  const cachedTrafficColliders: TrafficCarCollider[] = trafficCars.map((tc) => ({
    x: tc.x,
    z: tc.z,
    headingRad: tc.dirZ < 0 ? 0 : Math.PI,
    speedMs: tc.speedMs,
  }));

  const updateTraffic = (
    dt: number,
    camX?: number,
    camZ?: number,
    fwdX?: number,
    fwdZ?: number,
    maxDist?: number
  ) => {
    const hasCull = camX !== undefined && camZ !== undefined && maxDist !== undefined;
    const maxDistSq = hasCull ? maxDist * maxDist : Infinity;
    const hasFwd = fwdX !== undefined && fwdZ !== undefined;
    for (let i = 0; i < trafficCars.length; i++) {
      const tc = trafficCars[i];
      tc.z += tc.dirZ * tc.speedMs * dt;
      if (tc.dirZ < 0 && tc.z < bounds.minZ + 20) tc.z = bounds.maxZ - 20;
      if (tc.dirZ > 0 && tc.z > bounds.maxZ - 20) tc.z = bounds.minZ + 20;
      cachedTrafficColliders[i].z = tc.z;
      if (hasCull) {
        const dx = tc.x - camX!;
        const dz = tc.z - camZ!;
        const dSq = dx * dx + dz * dz;
        const inRange = dSq <= maxDistSq;
        const inFront = !hasFwd || dSq < 400 || dx * fwdX! + dz * fwdZ! > -18;
        const visible = inRange && inFront;
        tc.mesh.visible = visible;
        if (visible) tc.mesh.position.z = tc.z;
      } else {
        tc.mesh.visible = true;
        tc.mesh.position.z = tc.z;
      }
    }
  };

  const getTrafficObstacles = (): TrafficCarCollider[] => cachedTrafficColliders;

  const checkSurface = (x: number, z: number) => {
    const onNorthSouthRoad = Math.abs(x) <= 15 || Math.abs(x + 135) <= 11 || Math.abs(x - 78) <= 10;
    const onCrossStreet = crossZList.some((cz) => Math.abs(z - cz) <= 11);
    if (onNorthSouthRoad || onCrossStreet) {
      return { friction: 1.06, onTrack: true, onCurbs: false, distFromCenter: 0 };
    }
    if (x > 94) {
      return { friction: 0.64, onTrack: false, onCurbs: false, distFromCenter: x - 94 };
    }
    return { friction: 0.92, onTrack: true, onCurbs: false, distFromCenter: 0 };
  };

  return {
    id: 'vice-metro-free-drive',
    name: 'Vice Metro Ocean Blvd',
    root,
    checkpoints: [],
    splinePoints: [],
    startPosition: new THREE.Vector3(4.5, 0, 0),
    startHeading: 0,
    totalLengthM: Infinity,
    isInfinite: true,
    isFreeDrive: true,
    freeDriveBounds: bounds,
    updateTraffic,
    getTrafficObstacles,
    checkSurface,
  };
}

export const TRACK_ROSTER: TrackSpec[] = [
  {
    id: 'speed-strip',
    name: 'Bonneville Infinite Strip',
    location: 'Utah Salt Flats, USA',
    difficulty: 'High-Speed',
    lengthM: 0,
    turns: 0,
    tagline: 'Endless Straightaway for Real Top-Speed Testing',
    isInfinite: true,
    skyColor: 0xd9e8f2,
    fogColor: 0xd9e8f2,
    fogDensity: 0.0022,
    hemiSkyColor: 0xeef6fc,
    hemiGroundColor: 0xe5e3d8,
    sunColor: 0xfff7ed,
    sunIntensity: 2.3,
    sunPos: [90, 120, 40],
    builder: generateSpeedStrip,
  },
  {
    id: 'vice-metro-free-drive',
    name: 'Vice Metro Ocean Blvd',
    location: 'Vice Coast, Florida',
    difficulty: 'Beginner',
    lengthM: 0,
    turns: 0,
    tagline: 'Open Coastal Neon City · Free Drive Cruising, Palms, Beachfront & Traffic',
    isInfinite: true,
    isFreeDrive: true,
    skyColor: 0xf472b6,
    fogColor: 0xfb923c,
    fogDensity: 0.0014,
    hemiSkyColor: 0xfde047,
    hemiGroundColor: 0x1e1b4b,
    sunColor: 0xfdba74,
    sunIntensity: 2.4,
    sunPos: [120, 52, -80],
    builder: generateViceMetroFreeDrive,
  },
  {
    id: 'apex-gp',
    name: 'Silverstone Apex GP',
    location: 'Northamptonshire, UK',
    difficulty: 'Intermediate',
    lengthM: 1620,
    turns: 18,
    tagline: 'Classic Championship Grand Prix Raceway',
    skyColor: 0x1e293b,
    fogColor: 0x1e293b,
    fogDensity: 0.0032,
    hemiSkyColor: 0xbae6fd,
    hemiGroundColor: 0x14532d,
    sunColor: 0xffedd5,
    sunIntensity: 2.2,
    sunPos: [60, 100, 40],
    builder: generateApexCircuit,
  },
  {
    id: 'tokyo-wangan',
    name: 'Tokyo Wangan Midnight',
    location: 'Tokyo Expressway, Japan',
    difficulty: 'High-Speed',
    lengthM: 2150,
    turns: 16,
    tagline: 'High-Speed Midnight Highway with Neon Skyline',
    skyColor: 0x050814,
    fogColor: 0x050814,
    fogDensity: 0.0028,
    hemiSkyColor: 0x06b6d4,
    hemiGroundColor: 0x1e1b4b,
    sunColor: 0xf59e0b,
    sunIntensity: 0.9,
    sunPos: [20, 80, 20],
    builder: generateTokyoWanganCircuit,
  },
  {
    id: 'alpine-touge',
    name: 'Alpine Touge Pass',
    location: 'Swiss Alps, Switzerland',
    difficulty: 'Technical',
    lengthM: 1380,
    turns: 15,
    tagline: 'Challenging Misty Mountain Hairpins and Pine Forests',
    skyColor: 0x27272a,
    fogColor: 0x334155,
    fogDensity: 0.0045,
    hemiSkyColor: 0xe2e8f0,
    hemiGroundColor: 0x14532d,
    sunColor: 0xfef08a,
    sunIntensity: 1.6,
    sunPos: [-40, 70, -30],
    builder: generateAlpineTougeCircuit,
  },
  {
    id: 'canyon-drift',
    name: 'Mojave Canyon Drift',
    location: 'Nevada Desert, USA',
    difficulty: 'Beginner',
    lengthM: 1740,
    turns: 13,
    tagline: 'Golden Hour Red Rock Canyons and Sand Drifts',
    skyColor: 0x451a03,
    fogColor: 0x7c2d12,
    fogDensity: 0.0025,
    hemiSkyColor: 0xf97316,
    hemiGroundColor: 0x7c2d12,
    sunColor: 0xfb923c,
    sunIntensity: 2.5,
    sunPos: [80, 50, 60],
    builder: generateCanyonDriftCircuit,
  },
  ...build95ExtraTracks().slice(0, 94),
];

const TRACK_MAP = new Map<string, TrackSpec>(TRACK_ROSTER.map((t) => [t.id, t]));

export function getTrackById(id: string): TrackSpec {
  return TRACK_MAP.get(id) || TRACK_ROSTER[0];
}
