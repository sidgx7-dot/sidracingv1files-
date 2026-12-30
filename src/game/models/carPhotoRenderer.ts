import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CarSpec, CarColorPreset, getCarPhotoQuery } from '../physics/carSpecs';
import { generateCarModel } from './carGenerator';

const STUDIO_CACHE_MAX = 72;
const REAL_PHOTO_CACHE_MAX = 600;

const studioPortraitCache = new Map<string, string>();
const realPhotoCache = new Map<string, string | null>();
const inFlightPhotoRequests = new Map<string, Promise<string | null>>();

interface OffscreenStudio {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pmremGenerator: THREE.PMREMGenerator;
  envRT: THREE.WebGLRenderTarget;
  isSoftwareGl: boolean;
}

let sharedStudio: OffscreenStudio | null = null;
let studioResolutionScale = 1.0;

export function setStudioResolutionScale(scale: number) {
  const clamped = Number.isFinite(scale) ? Math.max(0.25, Math.min(2.0, scale)) : 1.0;
  if (Math.abs(clamped - studioResolutionScale) < 0.01) return;
  studioResolutionScale = clamped;
  studioPortraitCache.clear();
  if (sharedStudio) {
    const applied = sharedStudio.isSoftwareGl ? Math.min(clamped, 1.5) : clamped;
    sharedStudio.renderer.setPixelRatio(applied);
    sharedStudio.renderer.setSize(320, 180, false);
  }
}

function ensureStudio(): OffscreenStudio | null {
  if (sharedStudio) return sharedStudio;
  if (typeof document === 'undefined') return null;

  try {
    const testGl = document.createElement('canvas').getContext('webgl2');
    let isSoftwareGl = true;
    if (testGl) {
      const ext = testGl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : testGl.RENDERER;
      const gpu = String(testGl.getParameter(param));
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      testGl.getExtension('WEBGL_lose_context')?.loseContext();
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    const appliedStudioScale = isSoftwareGl ? Math.min(studioResolutionScale, 1.5) : studioResolutionScale;
    renderer.setPixelRatio(appliedStudioScale);
    renderer.setSize(320, 180, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b12);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(5, 8, -4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    rimLight.position.set(-5, 4, 6);
    scene.add(rimLight);

    const fillLight = new THREE.HemisphereLight(0xdbeafe, 0x18181b, 0.9);
    scene.add(fillLight);

    const floorGeo = new THREE.CircleGeometry(4.4, 32);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.35,
      metalness: 0.45,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = 0.005;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(2.65, 2.75, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.012;
    scene.add(ring);

    const camera = new THREE.PerspectiveCamera(32, 320 / 180, 0.1, 45);
    camera.position.set(3.85, 1.48, -4.15);
    camera.lookAt(0, 0.44, 0.1);

    sharedStudio = { renderer, scene, camera, pmremGenerator, envRT, isSoftwareGl };
    return sharedStudio;
  } catch {
    return null;
  }
}

function disposeCarObject(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}

function setStudioCache(key: string, dataUrl: string) {
  if (studioPortraitCache.has(key)) studioPortraitCache.delete(key);
  studioPortraitCache.set(key, dataUrl);
  while (studioPortraitCache.size > STUDIO_CACHE_MAX) {
    const oldest = studioPortraitCache.keys().next().value;
    if (!oldest) break;
    studioPortraitCache.delete(oldest);
  }
}

export function clearStudioPortraitCache() {
  studioPortraitCache.clear();
}

export function renderCarStudioPortrait(car: CarSpec, preset?: CarColorPreset): string | null {
  const colorPreset = preset || car.colorPresets[0];
  const key = `${car.id}__${colorPreset.name}`;
  const cached = studioPortraitCache.get(key);
  if (cached) {
    setStudioCache(key, cached);
    return cached;
  }

  const studio = ensureStudio();
  if (!studio) return null;

  const built = generateCarModel(car, colorPreset, studio.isSoftwareGl);
  studio.scene.add(built.root);
  studio.renderer.render(studio.scene, studio.camera);
  const dataUrl = studio.renderer.domElement.toDataURL('image/webp', 0.85);
  studio.scene.remove(built.root);
  disposeCarObject(built.root);

  setStudioCache(key, dataUrl);
  return dataUrl;
}

const REAL_PHOTO_CACHE_MAX_V2 = 2000;
const MAX_CONCURRENT_PHOTO_FETCH = 6;
let activePhotoFetches = 0;
const photoFetchQueue: (() => void)[] = [];

function schedulePhotoFetch(): Promise<void> {
  if (activePhotoFetches < MAX_CONCURRENT_PHOTO_FETCH) {
    activePhotoFetches++;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    photoFetchQueue.push(() => {
      activePhotoFetches++;
      resolve();
    });
  });
}

function releasePhotoFetch() {
  activePhotoFetches = Math.max(0, activePhotoFetches - 1);
  const next = photoFetchQueue.shift();
  if (next) next();
}

function setRealPhotoCache(queryKey: string, url: string | null) {
  if (realPhotoCache.has(queryKey)) realPhotoCache.delete(queryKey);
  realPhotoCache.set(queryKey, url);
  while (realPhotoCache.size > REAL_PHOTO_CACHE_MAX_V2) {
    const oldest = realPhotoCache.keys().next().value;
    if (!oldest) break;
    realPhotoCache.delete(oldest);
  }
}

export async function fetchRealCarPhotoUrl(car: CarSpec, signal?: AbortSignal): Promise<string | null> {
  const query = getCarPhotoQuery(car);
  const cacheKey = `${car.brand.toLowerCase()}::${query.toLowerCase()}`;

  if (realPhotoCache.has(cacheKey)) {
    const val = realPhotoCache.get(cacheKey) ?? null;
    if (val) {
      setRealPhotoCache(cacheKey, val);
      return val;
    }
  }

  if (signal?.aborted) return null;

  let sharedPromise = inFlightPhotoRequests.get(cacheKey);
  if (!sharedPromise) {
    sharedPromise = (async () => {
      await schedulePhotoFetch();
      try {
        const res = await fetch(
          `/api/car-photo?q=${encodeURIComponent(query)}&brand=${encodeURIComponent(car.brand)}`
        );
        const data = res.ok ? ((await res.json()) as { url?: string | null }) : { url: null };
        const url = typeof data?.url === 'string' && data.url.startsWith('https://') ? data.url : null;
        if (url) setRealPhotoCache(cacheKey, url);
        return url;
      } catch {
        return null;
      } finally {
        releasePhotoFetch();
        inFlightPhotoRequests.delete(cacheKey);
      }
    })();
    inFlightPhotoRequests.set(cacheKey, sharedPromise);
  }

  if (!signal) return sharedPromise;

  return new Promise<string | null>((resolve) => {
    const onAbort = () => resolve(null);
    signal.addEventListener('abort', onAbort, { once: true });
    sharedPromise!.then((res) => {
      signal.removeEventListener('abort', onAbort);
      resolve(signal.aborted ? null : res);
    });
  });
}
