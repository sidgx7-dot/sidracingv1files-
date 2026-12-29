import * as THREE from 'three';
import { CarSpec, CarColorPreset } from '../physics/carSpecs';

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

type CarDNA =
  | 'bugatti'
  | 'koenigsegg'
  | 'porsche'
  | 'lamborghini'
  | 'ferrari'
  | 'mclaren'
  | 'muscle'
  | 'jdm'
  | 'rally'
  | 'ev'
  | 'classic';

let cachedCarbonTexture: THREE.CanvasTexture | null = null;
let cachedShadowTexture: THREE.CanvasTexture | null = null;
let cachedTreadTexture: THREE.CanvasTexture | null = null;
let cachedVentTexture: THREE.CanvasTexture | null = null;
let cachedRotorTexture: THREE.CanvasTexture | null = null;
let cachedIntercoolerTexture: THREE.CanvasTexture | null = null;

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
      ctx.fillStyle = '#263348';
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

function getVentTexture(): THREE.CanvasTexture {
  if (cachedVentTexture) return cachedVentTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#06070a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#27272a';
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
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.52)');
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

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function detectCarDNA(spec: CarSpec): CarDNA {
  const b = spec.brand.toLowerCase();
  const n = spec.name.toLowerCase();
  if (b.includes('bugatti')) return 'bugatti';
  if (b.includes('koenigsegg') || b.includes('hennessey') || b.includes('ssc')) return 'koenigsegg';
  if (b.includes('porsche') || b.includes('ruf')) return 'porsche';
  if (b.includes('lamborghini') || b.includes('pagani')) return 'lamborghini';
  if (b.includes('ferrari') || b.includes('maserati') || b.includes('alfa romeo')) return 'ferrari';
  if (b.includes('mclaren') || b.includes('aston') || b.includes('lotus') || b.includes('gordon murray')) return 'mclaren';
  if (spec.bodyStyle === 'rally' || n.includes('wrc') || n.includes('sti') || n.includes('lancer evo')) return 'rally';
  if (spec.bodyStyle === 'ev') return 'ev';
  if (spec.bodyStyle === 'muscle' || b.includes('dodge') || b.includes('ford') || b.includes('chevrolet') || b.includes('pontiac') || b.includes('plymouth') || b.includes('shelby')) {
    return spec.category === 'Supercar' || spec.category === 'Hypercar' ? 'mclaren' : 'muscle';
  }
  if (spec.bodyStyle === 'jdm' || b.includes('nissan') || b.includes('toyota') || b.includes('mazda') || b.includes('honda') || b.includes('acura') || b.includes('subaru') || b.includes('mitsubishi') || b.includes('lexus')) {
    return 'jdm';
  }
  if (spec.bodyStyle === 'classic' || spec.year < 1988) return 'classic';
  if (spec.bodyStyle === 'hypercar' || spec.bodyStyle === 'prototype') return 'koenigsegg';
  return 'ferrari';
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

  const carbonMap = getCarbonTexture();
  const shadowMap = getShadowTexture();
  const treadMap = getTreadTexture();
  const ventMap = getVentTexture();
  const rotorMap = getRotorTexture();
  const intercoolerMap = getIntercoolerTexture();

  const dna = detectCarDNA(spec);
  const nameLower = spec.name.toLowerCase();
  const seed = hashString(spec.id);

  const paintColor = new THREE.Color(colorPreset.bodyColor);
  const accentColor = new THREE.Color(colorPreset.accentColor);
  const rimColor = new THREE.Color(colorPreset.rimColor);
  const caliperColor = new THREE.Color(colorPreset.caliperColor);

  const isMatte = colorPreset.finish === 'matte';
  const isMetallic = colorPreset.finish === 'metallic';

  const bodyMaterial = useSimpleShaders
    ? new THREE.MeshStandardMaterial({
        color: paintColor,
        roughness: isMatte ? 0.62 : isMetallic ? 0.16 : 0.22,
        metalness: isMatte ? 0.18 : isMetallic ? 0.78 : 0.4,
        envMapIntensity: isMatte ? 0.85 : 1.15,
      })
    : new THREE.MeshPhysicalMaterial({
        color: paintColor,
        roughness: isMatte ? 0.62 : isMetallic ? 0.14 : 0.18,
        metalness: isMatte ? 0.18 : isMetallic ? 0.85 : 0.42,
        clearcoat: isMatte ? 0.12 : 1.0,
        clearcoatRoughness: isMatte ? 0.55 : 0.06,
        envMapIntensity: isMatte ? 0.9 : 1.65,
      });

  const accentMaterial = useSimpleShaders
    ? new THREE.MeshStandardMaterial({
        color: accentColor,
        roughness: 0.24,
        metalness: 0.62,
      })
    : new THREE.MeshPhysicalMaterial({
        color: accentColor,
        roughness: 0.2,
        metalness: 0.68,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
      });

  const carbonMaterial = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.34,
    metalness: 0.42,
    map: carbonMap,
  });

  const ventMaterial = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.62,
    metalness: 0.3,
    map: ventMap,
  });

  const intercoolerMaterial = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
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
  });

  const titaniumBurnMaterial = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.14,
    metalness: 0.94,
  });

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
        color: 0x172b45,
        roughness: 0.1,
        metalness: 0.65,
        transparent: !lowDetail,
        opacity: lowDetail ? 1.0 : 0.72,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x081326,
        roughness: 0.04,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.46,
      });

  const brakeLightActiveMaterial = new THREE.MeshStandardMaterial({
    color: 0xff1111,
    emissive: new THREE.Color(0xff1414),
    emissiveIntensity: 3.8,
    roughness: 0.12,
  });

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(spec.year < 1994 ? 0xfef08a : 0xe0f2fe),
    emissiveIntensity: 3.5,
    roughness: 0.06,
  });

  const isLow =
    dna === 'bugatti' ||
    dna === 'koenigsegg' ||
    dna === 'lamborghini' ||
    dna === 'ferrari' ||
    dna === 'mclaren' ||
    dna === 'porsche' ||
    dna === 'ev';

  const halfWheelbase = spec.wheelbaseM * 0.5;
  const halfTrack = spec.trackWidthM * 0.55;

  const lengthScale =
    dna === 'koenigsegg' || nameLower.includes('longtail') || nameLower.includes('absolut')
      ? 1.74
      : dna === 'bugatti'
      ? 1.69
      : dna === 'lamborghini'
      ? 1.68
      : dna === 'muscle'
      ? 1.67
      : dna === 'classic'
      ? 1.54
      : 1.63;

  const bodyLength = spec.wheelbaseM * lengthScale;
  const bodyWidth = spec.trackWidthM * (dna === 'bugatti' || dna === 'lamborghini' ? 1.03 : 0.98);
  const rideHeight =
    dna === 'rally'
      ? spec.tireRadiusM * 1.02
      : dna === 'classic'
      ? spec.tireRadiusM * 0.94
      : spec.tireRadiusM * 0.78;

  const profilePts: THREE.Vector2[] = [];
  if (dna === 'koenigsegg' || dna === 'bugatti') {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.52, 0.05),
      new THREE.Vector2(-bodyLength * 0.49, 0.19),
      new THREE.Vector2(-bodyLength * 0.34, 0.31),
      new THREE.Vector2(-bodyLength * 0.15, 0.40),
      new THREE.Vector2(bodyLength * 0.10, 0.46),
      new THREE.Vector2(bodyLength * 0.36, 0.45),
      new THREE.Vector2(bodyLength * 0.51, 0.33),
      new THREE.Vector2(bodyLength * 0.52, 0.10)
    );
  } else if (dna === 'lamborghini') {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.53, 0.05),
      new THREE.Vector2(-bodyLength * 0.48, 0.17),
      new THREE.Vector2(-bodyLength * 0.27, 0.30),
      new THREE.Vector2(-bodyLength * 0.05, 0.41),
      new THREE.Vector2(bodyLength * 0.22, 0.43),
      new THREE.Vector2(bodyLength * 0.46, 0.41),
      new THREE.Vector2(bodyLength * 0.52, 0.29),
      new THREE.Vector2(bodyLength * 0.50, 0.09)
    );
  } else if (dna === 'porsche') {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.51, 0.06),
      new THREE.Vector2(-bodyLength * 0.48, 0.22),
      new THREE.Vector2(-bodyLength * 0.32, 0.34),
      new THREE.Vector2(-bodyLength * 0.11, 0.41),
      new THREE.Vector2(bodyLength * 0.15, 0.45),
      new THREE.Vector2(bodyLength * 0.38, 0.43),
      new THREE.Vector2(bodyLength * 0.50, 0.34),
      new THREE.Vector2(bodyLength * 0.49, 0.10)
    );
  } else if (dna === 'ferrari' || dna === 'mclaren') {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.52, 0.06),
      new THREE.Vector2(-bodyLength * 0.48, 0.21),
      new THREE.Vector2(-bodyLength * 0.30, 0.32),
      new THREE.Vector2(-bodyLength * 0.09, 0.40),
      new THREE.Vector2(bodyLength * 0.17, 0.44),
      new THREE.Vector2(bodyLength * 0.40, 0.42),
      new THREE.Vector2(bodyLength * 0.51, 0.31),
      new THREE.Vector2(bodyLength * 0.49, 0.09)
    );
  } else if (dna === 'muscle') {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.51, 0.08),
      new THREE.Vector2(-bodyLength * 0.50, 0.36),
      new THREE.Vector2(-bodyLength * 0.28, 0.45),
      new THREE.Vector2(-bodyLength * 0.08, 0.48),
      new THREE.Vector2(bodyLength * 0.24, 0.50),
      new THREE.Vector2(bodyLength * 0.47, 0.48),
      new THREE.Vector2(bodyLength * 0.51, 0.27),
      new THREE.Vector2(bodyLength * 0.49, 0.08)
    );
  } else if (dna === 'classic') {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.50, 0.09),
      new THREE.Vector2(-bodyLength * 0.46, 0.29),
      new THREE.Vector2(-bodyLength * 0.26, 0.41),
      new THREE.Vector2(-bodyLength * 0.04, 0.43),
      new THREE.Vector2(bodyLength * 0.24, 0.42),
      new THREE.Vector2(bodyLength * 0.45, 0.34),
      new THREE.Vector2(bodyLength * 0.49, 0.19),
      new THREE.Vector2(bodyLength * 0.47, 0.09)
    );
  } else {
    profilePts.push(
      new THREE.Vector2(-bodyLength * 0.50, 0.07),
      new THREE.Vector2(-bodyLength * 0.47, 0.28),
      new THREE.Vector2(-bodyLength * 0.24, 0.41),
      new THREE.Vector2(-bodyLength * 0.06, 0.45),
      new THREE.Vector2(bodyLength * 0.24, 0.47),
      new THREE.Vector2(bodyLength * 0.46, 0.43),
      new THREE.Vector2(bodyLength * 0.50, 0.24),
      new THREE.Vector2(bodyLength * 0.48, 0.08)
    );
  }

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(profilePts[0].x, profilePts[0].y);
  bodyShape.splineThru(profilePts.slice(1));
  bodyShape.lineTo(profilePts[0].x, profilePts[0].y);

  const bodyGeometry = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyWidth * 0.94,
    bevelEnabled: true,
    bevelSegments: isSoftwareGl ? 2 : 5,
    curveSegments: isSoftwareGl ? 10 : 18,
    steps: 1,
    bevelSize: dna === 'lamborghini' ? 0.065 : 0.105,
    bevelThickness: dna === 'lamborghini' ? 0.065 : 0.105,
  });
  bodyGeometry.center();
  bodyGeometry.rotateY(-Math.PI / 2);

  const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
  bodyMesh.position.set(0, rideHeight + 0.09, 0);
  bodyMesh.castShadow = !isSoftwareGl;
  bodyMesh.receiveShadow = !isSoftwareGl;
  root.add(bodyMesh);

  const underTray = new THREE.Mesh(
    new THREE.BoxGeometry(bodyWidth * 1.04, 0.055, bodyLength * 0.97),
    carbonMaterial
  );
  underTray.position.set(0, rideHeight - 0.06, 0);
  root.add(underTray);

  const archOuterR = spec.tireRadiusM * 1.25;
  const archInnerR = spec.tireRadiusM * 1.06;
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, archOuterR, 0, Math.PI, false);
  archShape.absarc(0, 0, archInnerR, Math.PI, 0, true);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: isSoftwareGl ? 10 : 18,
  });
  archGeo.translate(0, 0, -0.18);
  archGeo.rotateY(Math.PI / 2);

  const wellGeo = new THREE.CylinderGeometry(
    spec.tireRadiusM * 1.06,
    spec.tireRadiusM * 1.06,
    0.38,
    14,
    1,
    false,
    0,
    Math.PI
  );
  wellGeo.rotateZ(Math.PI / 2);

  const archSpots: [number, number][] = [
    [-halfTrack + 0.07, -halfWheelbase],
    [halfTrack - 0.07, -halfWheelbase],
    [-halfTrack + 0.07, halfWheelbase],
    [halfTrack - 0.07, halfWheelbase],
  ];
  archSpots.forEach(([ax, az], idx) => {
    const fender = new THREE.Mesh(archGeo, bodyMaterial);
    fender.position.set(ax, spec.tireRadiusM * 0.95, az);
    root.add(fender);

    if (dna === 'porsche' && idx < 2) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.24), ventMaterial);
      louver.position.set(ax * 0.94, spec.tireRadiusM * 1.98, az);
      root.add(louver);
    }

    const well = new THREE.Mesh(wellGeo, wheelWellMaterial);
    well.position.set(ax * 0.84, spec.tireRadiusM * 0.95, az);
    root.add(well);
  });

  if (isLow || dna === 'muscle' || dna === 'rally') {
    const haunchGeo = new THREE.BoxGeometry(0.18, 0.24, spec.tireRadiusM * 2.25);
    [-1, 1].forEach((side) => {
      const haunch = new THREE.Mesh(haunchGeo, bodyMaterial);
      haunch.position.set(side * (bodyWidth * 0.53), rideHeight + 0.22, halfWheelbase * 0.86);
      root.add(haunch);
    });
  }

  const cockpitZ = dna === 'muscle' ? 0.16 : dna === 'jdm' || dna === 'rally' ? 0.08 : 0.03;
  const canopyBaseY = rideHeight + (isLow ? 0.42 : 0.50);
  const canopyW = bodyWidth * (dna === 'koenigsegg' || dna === 'mclaren' ? 0.72 : isLow ? 0.76 : 0.83);
  const canopyH = dna === 'koenigsegg' || dna === 'lamborghini' ? 0.34 : isLow ? 0.36 : 0.44;

  if (!lowDetail) {
    const cockpitTub = new THREE.Mesh(
      new THREE.BoxGeometry(canopyW * 0.74, 0.12, bodyLength * 0.28),
      interiorDarkMat
    );
    cockpitTub.position.set(0, canopyBaseY - 0.07, cockpitZ);
    root.add(cockpitTub);

    const seatGeo = new THREE.BoxGeometry(0.26, 0.17, 0.20);
    const headrestGeo = new THREE.BoxGeometry(0.16, 0.09, 0.08);
    [-0.21, 0.21].forEach((sx) => {
      const seat = new THREE.Mesh(seatGeo, interiorDarkMat);
      seat.position.set(sx, canopyBaseY + 0.01, cockpitZ + 0.12);
      seat.rotation.x = 0.18;
      root.add(seat);

      const bolster = new THREE.Mesh(headrestGeo, interiorTrimMat);
      bolster.position.set(sx, canopyBaseY + 0.10, cockpitZ + 0.16);
      root.add(bolster);
    });

    const dashMesh = new THREE.Mesh(
      new THREE.BoxGeometry(canopyW * 0.70, 0.09, 0.18),
      interiorDarkMat
    );
    dashMesh.position.set(0, canopyBaseY + 0.01, cockpitZ - 0.24);
    root.add(dashMesh);

    const steerWheelX = dna === 'jdm' ? 0.21 : dna === 'mclaren' && spec.year < 2000 ? 0 : -0.21;
    const steerWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.016, 6, 14),
      carbonMaterial
    );
    steerWheel.position.set(steerWheelX, canopyBaseY + 0.05, cockpitZ - 0.15);
    steerWheel.rotation.x = -0.35;
    root.add(steerWheel);
  }

  const canopyShape = new THREE.Shape();
  canopyShape.splineThru([
    new THREE.Vector2(-bodyLength * 0.27, 0),
    new THREE.Vector2(-bodyLength * 0.12, canopyH * 0.88),
    new THREE.Vector2(bodyLength * 0.05, canopyH),
    new THREE.Vector2(bodyLength * 0.23, canopyH * 0.76),
    new THREE.Vector2(bodyLength * 0.36, 0.02),
  ]);
  canopyShape.lineTo(-bodyLength * 0.27, 0);

  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: canopyW,
    bevelEnabled: true,
    bevelSegments: isSoftwareGl ? 2 : 3,
    curveSegments: isSoftwareGl ? 8 : 16,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
  });
  canopyGeo.center();
  canopyGeo.rotateY(-Math.PI / 2);
  const canopyMesh = new THREE.Mesh(canopyGeo, glassMaterial);
  canopyMesh.position.set(0, canopyBaseY, cockpitZ);
  root.add(canopyMesh);

  const roofColorMat = dna === 'ev' || dna === 'koenigsegg' ? carbonMaterial : bodyMaterial;
  const roofGeo = new THREE.BoxGeometry(canopyW * 0.84, 0.038, bodyLength * 0.21);
  const roofMesh = new THREE.Mesh(roofGeo, roofColorMat);
  roofMesh.position.set(0, canopyBaseY + canopyH * 0.56, cockpitZ - 0.01);
  root.add(roofMesh);

  if (dna === 'bugatti' || dna === 'muscle' || dna === 'ferrari') {
    const roofStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.014, bodyLength * 0.19),
      accentMaterial
    );
    roofStripe.position.set(0, roofMesh.position.y + 0.021, roofMesh.position.z);
    root.add(roofStripe);
  }

  const mirrorStalkGeo = new THREE.BoxGeometry(0.12, 0.022, 0.04);
  const mirrorCapGeo = new THREE.BoxGeometry(0.21, 0.068, 0.11);
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(mirrorStalkGeo, carbonMaterial);
    stalk.position.set(side * (bodyWidth * 0.49), rideHeight + 0.36, -0.32);
    root.add(stalk);

    const mirror = new THREE.Mesh(
      mirrorCapGeo,
      dna === 'classic' ? chromeMaterial : dna === 'bugatti' || dna === 'porsche' ? bodyMaterial : carbonMaterial
    );
    mirror.position.set(side * (bodyWidth * 0.56), rideHeight + 0.38, -0.30);
    mirror.rotation.y = side * -0.18;
    root.add(mirror);
  });

  const skirtGeo = new THREE.BoxGeometry(0.16, 0.075, bodyLength * 0.52);
  [-1, 1].forEach((side) => {
    const skirt = new THREE.Mesh(skirtGeo, carbonMaterial);
    skirt.position.set(side * (bodyWidth * 0.54), rideHeight - 0.04, 0);
    root.add(skirt);

    const skirtPin = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.02, bodyLength * 0.50), accentMaterial);
    skirtPin.position.set(side * (bodyWidth * 0.54), rideHeight - 0.068, 0);
    root.add(skirtPin);

    const sideBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, dna === 'lamborghini' ? 0.22 : 0.16, 0.48),
      ventMaterial
    );
    sideBlade.position.set(side * (bodyWidth * 0.51), rideHeight + 0.19, bodyLength * 0.13);
    root.add(sideBlade);
  });

  if (dna === 'bugatti') {
    [-1, 1].forEach((side) => {
      const cArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.39, 0.036, 8, 18, Math.PI),
        chromeMaterial
      );
      cArc.position.set(side * (bodyWidth * 0.515), rideHeight + 0.36, 0.12);
      cArc.rotation.y = side * (Math.PI / 2);
      cArc.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      root.add(cArc);
    });

    const horseshoeFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.032, 8, 18, Math.PI * 1.15),
      chromeMaterial
    );
    horseshoeFrame.position.set(0, rideHeight + 0.11, -bodyLength * 0.51);
    horseshoeFrame.rotation.z = -Math.PI * 0.075;
    root.add(horseshoeFrame);

    const horseshoeCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.08, 14),
      ventMaterial
    );
    horseshoeCore.rotation.x = Math.PI / 2;
    horseshoeCore.position.set(0, rideHeight + 0.11, -bodyLength * 0.50);
    root.add(horseshoeCore);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, bodyLength * 0.34), chromeMaterial);
    spine.position.set(0, rideHeight + 0.47, bodyLength * 0.26);
    root.add(spine);
  }

  if (dna === 'koenigsegg') {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.62), carbonMaterial);
    scoop.position.set(0, roofMesh.position.y + 0.04, 0.24);
    scoop.rotation.x = -0.14;
    root.add(scoop);

    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.52), accentMaterial);
      fin.position.set(side * (bodyWidth * 0.22), rideHeight + 0.54, bodyLength * 0.30);
      root.add(fin);
    });
  }

  if (dna === 'lamborghini') {
    const slattedDeck = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.54, 0.04, bodyLength * 0.26), ventMaterial);
    slattedDeck.position.set(0, rideHeight + 0.43, bodyLength * 0.26);
    root.add(slattedDeck);

    [-0.22, 0.22].forEach((lx) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.046, bodyLength * 0.24), bodyMaterial);
      slat.position.set(lx, rideHeight + 0.44, bodyLength * 0.26);
      root.add(slat);
    });
  }

  if (dna === 'ferrari' || dna === 'mclaren') {
    const hoodDuct = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.42, 0.024, bodyLength * 0.14), ventMaterial);
    hoodDuct.position.set(0, rideHeight + 0.31, -bodyLength * 0.29);
    hoodDuct.rotation.x = 0.18;
    root.add(hoodDuct);

    const engineGlass = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.46, 0.024, bodyLength * 0.22), glassMaterial);
    engineGlass.position.set(0, rideHeight + 0.44, bodyLength * 0.26);
    root.add(engineGlass);
  }

  if (dna === 'muscle') {
    const isClassicMuscle = spec.year < 1986 || nameLower.includes('charger') || nameLower.includes('chevelle') || nameLower.includes('cuda');
    if (isClassicMuscle) {
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.50), chromeMaterial);
      blower.position.set(0, rideHeight + 0.46, -bodyLength * 0.24);
      root.add(blower);
      const scoopFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.08), brakeLightActiveMaterial);
      scoopFront.position.set(0, rideHeight + 0.50, -bodyLength * 0.24 - 0.25);
      root.add(scoopFront);
    } else {
      const bulge = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.40, 0.06, bodyLength * 0.27), accentMaterial);
      bulge.position.set(0, rideHeight + 0.44, -bodyLength * 0.22);
      bulge.rotation.x = 0.08;
      root.add(bulge);
    }
  }

  if (dna === 'jdm') {
    const intercooler = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.62, 0.16, 0.10), intercoolerMaterial);
    intercooler.position.set(0, rideHeight + 0.03, -bodyLength * 0.50);
    root.add(intercooler);

    const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.48, 0.025, bodyLength * 0.16), carbonMaterial);
    hoodVent.position.set(0, rideHeight + 0.39, -bodyLength * 0.26);
    hoodVent.rotation.x = 0.12;
    root.add(hoodVent);
  }

  if (dna === 'rally') {
    const roofPod = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.46), carbonMaterial);
    roofPod.position.set(0, roofMesh.position.y + 0.045, -0.04);
    root.add(roofPod);

    const fogBar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.13, 0.15), carbonMaterial);
    fogBar.position.set(0, rideHeight + 0.34, -bodyLength * 0.49);
    root.add(fogBar);
    [-0.33, -0.11, 0.11, 0.33].forEach((fx) => {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.08, 12), headlightMaterial);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(fx, rideHeight + 0.34, -bodyLength * 0.52);
      root.add(lamp);
    });

    [-halfTrack, halfTrack].forEach((mx) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 0.03), accentMaterial);
      flap.position.set(mx, 0.17, halfWheelbase + spec.tireRadiusM * 0.96);
      root.add(flap);
    });
  }

  if (dna === 'classic') {
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.06, 0.085, 0.12), chromeMaterial);
    frontBumper.position.set(0, rideHeight + 0.05, -bodyLength * 0.50);
    root.add(frontBumper);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.06, 0.085, 0.12), chromeMaterial);
    rearBumper.position.set(0, rideHeight + 0.07, bodyLength * 0.50);
    root.add(rearBumper);
  }

  const splitterMesh = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.11, 0.045, 0.46), carbonMaterial);
  splitterMesh.position.set(0, rideHeight - 0.075, -bodyLength * 0.48);
  root.add(splitterMesh);

  const lipAccent = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.09, 0.02, 0.08), accentMaterial);
  lipAccent.position.set(0, rideHeight - 0.06, -bodyLength * 0.48 - 0.21);
  root.add(lipAccent);

  if (spec.spoilerType === 'gt-wing' || spec.spoilerType === 'prototype-fin' || dna === 'koenigsegg' || dna === 'porsche') {
    [-1, 1].forEach((side) => {
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.02, 0.19), carbonMaterial);
      canard.position.set(side * (bodyWidth * 0.53), rideHeight + 0.06, -bodyLength * 0.45);
      canard.rotation.z = side * -0.26;
      root.add(canard);
    });
  }

  if (dna !== 'bugatti' && dna !== 'jdm') {
    const grilleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bodyWidth * 0.66, 0.13, 0.11),
      dna === 'classic' ? chromeMaterial : ventMaterial
    );
    grilleMesh.position.set(0, rideHeight + 0.03, -bodyLength * 0.50);
    root.add(grilleMesh);
  }

  const diffuserMesh = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.02, 0.17, 0.35), carbonMaterial);
  diffuserMesh.position.set(0, rideHeight - 0.01, bodyLength * 0.52);
  root.add(diffuserMesh);

  [-0.44, -0.22, 0, 0.22, 0.44].forEach((xf) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.15, 0.36), xf === 0 ? accentMaterial : carbonMaterial);
    fin.position.set(xf * bodyWidth * 0.88, rideHeight - 0.02, bodyLength * 0.54);
    root.add(fin);
  });

  const headlightMeshes: THREE.Mesh[] = [];
  if (dna === 'porsche' || dna === 'classic') {
    const roundHlGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.075, 14);
    roundHlGeo.rotateX(Math.PI / 2);
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(roundHlGeo, headlightMaterial);
      hl.position.set(side * bodyWidth * 0.36, rideHeight + 0.19, -bodyLength * 0.52);
      hl.rotation.x = 0.28;
      root.add(hl);
      headlightMeshes.push(hl);
    });
  } else if (dna === 'ev') {
    const evBar = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.90, 0.044, 0.09), headlightMaterial);
    evBar.position.set(0, rideHeight + 0.15, -bodyLength * 0.53);
    root.add(evBar);
    headlightMeshes.push(evBar);
  } else if (dna === 'lamborghini') {
    const yMainGeo = new THREE.BoxGeometry(0.36, 0.044, 0.09);
    const yWingGeo = new THREE.BoxGeometry(0.14, 0.036, 0.08);
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(yMainGeo, headlightMaterial);
      hl.position.set(side * bodyWidth * 0.34, rideHeight + 0.13, -bodyLength * 0.535);
      hl.rotation.z = side * 0.26;
      root.add(hl);
      headlightMeshes.push(hl);

      const yFork = new THREE.Mesh(yWingGeo, headlightMaterial);
      yFork.position.set(side * bodyWidth * 0.42, rideHeight + 0.17, -bodyLength * 0.525);
      yFork.rotation.z = side * -0.45;
      root.add(yFork);
    });
  } else if (dna === 'bugatti') {
    const quadBox = new THREE.BoxGeometry(0.08, 0.042, 0.07);
    [-1, 1].forEach((side) => {
      for (let p = 0; p < 4; p++) {
        const hl = new THREE.Mesh(quadBox, headlightMaterial);
        hl.position.set(side * (bodyWidth * 0.28 + p * 0.072), rideHeight + 0.15, -bodyLength * 0.53);
        root.add(hl);
        if (p === 0) headlightMeshes.push(hl);
      }
    });
  } else {
    const hlGeo = new THREE.BoxGeometry(0.39, 0.052, 0.09);
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(hlGeo, headlightMaterial);
      hl.position.set(side * bodyWidth * 0.34, rideHeight + 0.14, -bodyLength * 0.535);
      hl.rotation.z = side * 0.09;
      hl.rotation.x = 0.22;
      root.add(hl);
      headlightMeshes.push(hl);
    });
  }

  const brakeLightMeshes: THREE.Mesh[] = [];
  if (dna === 'ferrari' || nameLower.includes('skyline') || nameLower.includes('gt-r') || nameLower.includes('corvette')) {
    const ringGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.07, 14);
    ringGeo.rotateX(Math.PI / 2);
    [-0.41, -0.22, 0.22, 0.41].forEach((xf) => {
      const lamp = new THREE.Mesh(ringGeo, brakeLightActiveMaterial.clone());
      lamp.position.set(xf * bodyWidth * 0.88, rideHeight + 0.26, bodyLength * 0.535);
      root.add(lamp);
      brakeLightMeshes.push(lamp);
    });
  } else if (dna === 'muscle') {
    const triBarGeo = new THREE.BoxGeometry(0.09, 0.14, 0.08);
    [-0.42, -0.32, -0.22, 0.22, 0.32, 0.42].forEach((xf) => {
      const lamp = new THREE.Mesh(triBarGeo, brakeLightActiveMaterial.clone());
      lamp.position.set(xf * bodyWidth * 0.90, rideHeight + 0.27, bodyLength * 0.535);
      root.add(lamp);
      brakeLightMeshes.push(lamp);
    });
  } else if (dna === 'bugatti' || dna === 'porsche' || dna === 'ev' || dna === 'mclaren' || spec.year >= 2018) {
    const barGeo = new THREE.BoxGeometry(bodyWidth * 0.94, 0.052, 0.09);
    const bar = new THREE.Mesh(barGeo, brakeLightActiveMaterial.clone());
    bar.position.set(0, rideHeight + 0.25, bodyLength * 0.545);
    root.add(bar);
    brakeLightMeshes.push(bar);
  } else {
    const blGeo = new THREE.BoxGeometry(0.45, 0.075, 0.09);
    [-1, 1].forEach((side) => {
      const bl = new THREE.Mesh(blGeo, brakeLightActiveMaterial.clone());
      bl.position.set(side * bodyWidth * 0.34, rideHeight + 0.26, bodyLength * 0.535);
      root.add(bl);
      brakeLightMeshes.push(bl);
    });
  }

  let spoilerPivot: THREE.Group | undefined;
  if (spec.spoilerType !== 'none') {
    spoilerPivot = new THREE.Group();
    spoilerPivot.position.set(0, rideHeight + 0.38, bodyLength * 0.41);

    if (spec.spoilerType === 'gt-wing' || spec.spoilerType === 'active' || dna === 'porsche') {
      const wingSpan = bodyWidth * (spec.spoilerType === 'gt-wing' ? 1.2 : 1.08);
      const wingHeight = spec.spoilerType === 'gt-wing' ? 0.39 : 0.24;
      const strutGeo = new THREE.BoxGeometry(0.044, wingHeight, 0.23);
      [-0.38, 0.38].forEach((x) => {
        const strut = new THREE.Mesh(strutGeo, carbonMaterial);
        strut.position.set(x, wingHeight * 0.5, 0);
        strut.rotation.x = -0.14;
        spoilerPivot!.add(strut);
      });
      const wing = new THREE.Mesh(new THREE.BoxGeometry(wingSpan, 0.042, 0.37), carbonMaterial);
      wing.position.set(0, wingHeight, 0);
      wing.rotation.x = 0.1;
      spoilerPivot.add(wing);

      if (spec.downforceCoefficient > 0.9 || seed > 0.5) {
        const upperFlap = new THREE.Mesh(new THREE.BoxGeometry(wingSpan * 0.96, 0.025, 0.14), accentMaterial);
        upperFlap.position.set(0, wingHeight + 0.055, 0.09);
        upperFlap.rotation.x = 0.24;
        spoilerPivot.add(upperFlap);
      }

      const epGeo = new THREE.BoxGeometry(0.032, 0.21, 0.45);
      [-1, 1].forEach((side) => {
        const ep = new THREE.Mesh(epGeo, accentMaterial);
        ep.position.set(side * (wingSpan * 0.5), wingHeight, 0);
        spoilerPivot!.add(ep);
      });
    } else if (spec.spoilerType === 'ducktail' || spec.spoilerType === 'lip') {
      const duck = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.95, 0.11, 0.17), accentMaterial);
      duck.position.set(0, 0.08, 0.04);
      duck.rotation.x = -0.35;
      spoilerPivot.add(duck);
    } else if (spec.spoilerType === 'prototype-fin') {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.45, bodyLength * 0.48), accentMaterial);
      fin.position.set(0, 0.23, -bodyLength * 0.14);
      spoilerPivot.add(fin);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.18, 0.045, 0.38), carbonMaterial);
      wing.position.set(0, 0.44, 0);
      spoilerPivot.add(wing);
    } else if (spec.spoilerType === 'rally-wing') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.98, 0.068, 0.37), bodyMaterial);
      wing.position.set(0, 0.39, 0);
      spoilerPivot.add(wing);
      const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.92, 0.035, 0.22), carbonMaterial);
      lowerDeck.position.set(0, 0.25, 0.04);
      spoilerPivot.add(lowerDeck);
      [-1, 1].forEach((side) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.39, 0.27), bodyMaterial);
        st.position.set(side * bodyWidth * 0.47, 0.19, 0);
        spoilerPivot!.add(st);
      });
    }

    root.add(spoilerPivot);
  }

  const exhaustPipes: THREE.Vector3[] = [];
  let backfireFlameMesh: THREE.Mesh | undefined;
  if (spec.exhaustCount > 0 && dna !== 'ev') {
    const pipeR = dna === 'jdm' ? 0.072 : 0.054;
    const exhaustGeo = new THREE.CylinderGeometry(pipeR, pipeR * 1.06, 0.24, 12);
    exhaustGeo.rotateX(Math.PI / 2);
    const positions =
      dna === 'koenigsegg' || dna === 'mclaren'
        ? [-0.12, 0.12]
        : spec.exhaustCount === 4
        ? [-0.36, -0.22, 0.22, 0.36]
        : spec.exhaustCount === 2
        ? [-0.26, 0.26]
        : [0.30];
    positions.forEach((x) => {
      const pipe = new THREE.Mesh(exhaustGeo, dna === 'jdm' ? titaniumBurnMaterial : chromeMaterial);
      const exhaustY = dna === 'koenigsegg' || dna === 'mclaren' ? rideHeight + 0.17 : rideHeight + 0.06;
      pipe.position.set(x, exhaustY, bodyLength * 0.51);
      root.add(pipe);
      exhaustPipes.push(new THREE.Vector3(x, exhaustY, bodyLength * 0.54));
    });

    const flameGeo = new THREE.ConeGeometry(0.095, 0.52, 8);
    flameGeo.rotateX(-Math.PI / 2);
    backfireFlameMesh = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
    );
    backfireFlameMesh.position.set(positions[0], exhaustPipes[0].y, bodyLength * 0.66);
    root.add(backfireFlameMesh);
  }

  const tireRadius = spec.tireRadiusM;
  const frontWidth = 0.30;
  const rearWidth = isLow || dna === 'muscle' ? 0.38 : 0.32;

  const tireSegs = lowDetail ? 10 : isSoftwareGl ? 14 : 24;
  const frontTireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, frontWidth, tireSegs);
  frontTireGeo.rotateZ(Math.PI / 2);
  const rearTireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, rearWidth, tireSegs);
  rearTireGeo.rotateZ(Math.PI / 2);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1, map: lowDetail ? undefined : treadMap });
  const rimMat = new THREE.MeshStandardMaterial({
    color: lowDetail ? rimColor.clone().lerp(new THREE.Color(0xe2e8f0), 0.3) : rimColor,
    roughness: lowDetail ? 0.26 : 0.15,
    metalness: lowDetail ? 0.65 : 0.9,
  });
  const caliperMat = new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.25, metalness: 0.5 });
  const caliperGeo = new THREE.BoxGeometry(0.12, 0.18, 0.15);

  const spokeCount =
    dna === 'classic' ? 10 : dna === 'ev' ? 6 : dna === 'rally' ? 8 : dna === 'bugatti' || dna === 'lamborghini' ? 7 : 5;
  const brakeDiscMeshes: THREE.Mesh[] = [];

  const sharedFrontRimGeo = new THREE.CylinderGeometry(tireRadius * 0.72, tireRadius * 0.72, frontWidth * 1.03, lowDetail ? 10 : 18);
  sharedFrontRimGeo.rotateZ(Math.PI / 2);
  const sharedRearRimGeo = new THREE.CylinderGeometry(tireRadius * 0.72, tireRadius * 0.72, rearWidth * 1.03, lowDetail ? 10 : 18);
  sharedRearRimGeo.rotateZ(Math.PI / 2);
  const sharedFrontCapGeo = lowDetail ? new THREE.CylinderGeometry(tireRadius * 0.28, tireRadius * 0.28, frontWidth * 1.06, 8).rotateZ(Math.PI / 2) : null;
  const sharedRearCapGeo = lowDetail ? new THREE.CylinderGeometry(tireRadius * 0.28, tireRadius * 0.28, rearWidth * 1.06, 8).rotateZ(Math.PI / 2) : null;

  const barrelMat = lowDetail
    ? rimMat
    : new THREE.MeshStandardMaterial({
        color: rimColor,
        roughness: 0.18,
        metalness: 0.92,
        side: THREE.DoubleSide,
      });
  const sharedFrontBarrelGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.74, tireRadius * 0.74, frontWidth * 0.96, 18, 1, true).rotateZ(Math.PI / 2);
  const sharedRearBarrelGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.74, tireRadius * 0.74, rearWidth * 0.96, 18, 1, true).rotateZ(Math.PI / 2);
  const sharedLipGeo = lowDetail ? null : new THREE.TorusGeometry(tireRadius * 0.73, 0.023, 6, 18).rotateY(Math.PI / 2);
  const sharedFrontHubGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.19, tireRadius * 0.19, frontWidth * 0.97, 10).rotateZ(Math.PI / 2);
  const sharedRearHubGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.19, tireRadius * 0.19, rearWidth * 0.97, 10).rotateZ(Math.PI / 2);
  const sharedSpokeGeo = lowDetail ? null : new THREE.BoxGeometry(0.038, tireRadius * 1.42, dna === 'ev' ? 0.075 : 0.034);
  const sharedRotorGeo = lowDetail ? null : new THREE.CylinderGeometry(tireRadius * 0.58, tireRadius * 0.58, 0.042, 14).rotateZ(Math.PI / 2);
  const sharedRotorMat = lowDetail
    ? null
    : new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: new THREE.Color(0xff4500),
        emissiveIntensity: 0,
        roughness: 0.32,
        metalness: 0.88,
        map: rotorMap,
      });

  function buildWheel(isRear: boolean, sideSign: -1 | 1): { wheelGroup: THREE.Group; spinPivot: THREE.Group } {
    const w = isRear ? rearWidth : frontWidth;
    const wheelGroup = new THREE.Group();
    const spinPivot = new THREE.Group();

    const tireMesh = new THREE.Mesh(isRear ? rearTireGeo : frontTireGeo, tireMat);
    spinPivot.add(tireMesh);

    if (lowDetail) {
      spinPivot.add(new THREE.Mesh(isRear ? sharedRearRimGeo : sharedFrontRimGeo, rimMat));
      spinPivot.add(new THREE.Mesh(isRear ? sharedRearCapGeo! : sharedFrontCapGeo!, accentMaterial));
      wheelGroup.add(spinPivot);
      return { wheelGroup, spinPivot };
    }

    spinPivot.add(new THREE.Mesh(isRear ? sharedRearBarrelGeo! : sharedFrontBarrelGeo!, barrelMat));

    const rimLip = new THREE.Mesh(sharedLipGeo!, rimMat);
    rimLip.position.x = sideSign * (w * 0.45);
    spinPivot.add(rimLip);

    spinPivot.add(new THREE.Mesh(isRear ? sharedRearHubGeo! : sharedFrontHubGeo!, accentMaterial));

    const spokeMat = dna === 'classic' ? chromeMaterial : rimMat;
    for (let i = 0; i < spokeCount; i++) {
      const spoke = new THREE.Mesh(sharedSpokeGeo!, spokeMat);
      spoke.position.x = sideSign * (w * 0.41);
      spoke.rotation.x = (i * Math.PI) / spokeCount;
      spinPivot.add(spoke);
    }

    wheelGroup.add(spinPivot);

    const rotor = new THREE.Mesh(sharedRotorGeo!, sharedRotorMat!);
    rotor.position.x = sideSign * (w * 0.12);
    wheelGroup.add(rotor);
    brakeDiscMeshes.push(rotor);

    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(sideSign * (w * 0.17), tireRadius * 0.38, 0.09);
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

  const shadowGeo = new THREE.PlaneGeometry(bodyWidth * 1.5, bodyLength * 1.26);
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
