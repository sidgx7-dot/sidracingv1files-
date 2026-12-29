import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  getDocFromServer,
  Unsubscribe,
} from 'firebase/firestore';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface CloudRaceSnapshot {
  posX: number;
  posY: number;
  posZ: number;
  velX: number;
  velZ: number;
  headingRad: number;
  yawRateRadS: number;
  currentGear: number;
  rpm: number;
  speedKmh: number;
  nitroPercent: number;
  lapTimeMs: number;
  currentSector: number;
  topSpeedKmh: number;
  driftScore: number;
  distanceM: number;
}

export interface CloudSavePayload {
  displayName?: string;
  carId: string;
  trackId: string;
  colorName?: string;
  bodyColor?: string;
  accentColor?: string;
  language?: string;
  cameraView?: string;
  cameraZoomFactor?: number;
  touchControls?: boolean;
  joystickXPct?: number;
  joystickYPct?: number;
  graphicsQuality?: string;
  resolutionScale?: number;
  speedUnit?: string;
  transmission?: string;
  absEnabled?: boolean;
  tcsEnabled?: boolean;
  espEnabled?: boolean;
  noDriftEasySteer?: boolean;
  useWasmSimd?: boolean;
  masterVolume?: number;
  engineVolume?: number;
  sfxVolume?: number;
  botsEnabled?: boolean;
  headlightsOn?: boolean;
  inRace: boolean;
  race?: CloudRaceSnapshot;
}

export interface CloudLeaderboardEntry {
  id: string;
  ownerId: string;
  driverName: string;
  trackId: string;
  carId: string;
  carName: string;
  lapTimeMs: number;
  topSpeedKmh: number;
  driftScore: number;
}

export interface CloudRoomSummary {
  code: string;
  trackId: string;
  hostId: string;
  hostName: string;
  status: 'lobby' | 'countdown' | 'racing';
  playerCount: number;
}

export interface CloudRoomPlayer {
  ownerId: string;
  name: string;
  carId: string;
  bodyColor?: string;
  accentColor?: string;
  posX?: number;
  posY?: number;
  posZ?: number;
  headingRad?: number;
  speedKmh?: number;
  isBoosting?: boolean;
  finished?: boolean;
  finishTimeMs?: number;
}

export interface CloudLapRecord {
  trackId: string;
  carId: string;
  lapTimeMs: number;
  sector1Ms: number;
  sector2Ms: number;
  sector3Ms: number;
  topSpeedKmh: number;
  driftScore: number;
  date: string;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeId(raw: string, fallback: string, maxLen: number): string {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeHexColor(raw?: string): string | undefined {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  return undefined;
}

export async function signInWithGoogle(): Promise<{ user: User | null; error: string | null }> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Google Sign-In failed.';
    console.error('Google sign in error', err);
    return { user: null, error: message };
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.error('Sign out error', err);
  }
}

export async function saveUserCloudState(uid: string, payload: CloudSavePayload): Promise<void> {
  const safeUid = sanitizeId(uid, '', 128);
  if (!safeUid || !auth.currentUser || auth.currentUser.uid !== safeUid) return;
  const path = `users/${safeUid}/saveState/current`;
  const data: Record<string, unknown> = {
    ownerId: safeUid,
    carId: sanitizeId(payload.carId, 'bugatti-chiron-ss', 80),
    trackId: sanitizeId(payload.trackId, 'speed-strip', 64),
    inRace: Boolean(payload.inRace),
    updatedAt: serverTimestamp(),
  };

  if (payload.displayName) data.displayName = String(payload.displayName).slice(0, 64);
  if (payload.colorName) data.colorName = String(payload.colorName).slice(0, 64);
  const bodyColor = sanitizeHexColor(payload.bodyColor);
  if (bodyColor) data.bodyColor = bodyColor;
  const accentColor = sanitizeHexColor(payload.accentColor);
  if (accentColor) data.accentColor = accentColor;
  if (payload.language) data.language = String(payload.language).slice(0, 8);
  if (payload.cameraView) data.cameraView = String(payload.cameraView).slice(0, 16);
  if (typeof payload.cameraZoomFactor === 'number') {
    data.cameraZoomFactor = clamp(payload.cameraZoomFactor, 0.5, 4.0);
  }
  if (typeof payload.touchControls === 'boolean') data.touchControls = payload.touchControls;
  if (typeof payload.joystickXPct === 'number') data.joystickXPct = clamp(payload.joystickXPct, 0, 100);
  if (typeof payload.joystickYPct === 'number') data.joystickYPct = clamp(payload.joystickYPct, 0, 100);
  if (payload.graphicsQuality) data.graphicsQuality = String(payload.graphicsQuality).slice(0, 24);
  if (typeof payload.resolutionScale === 'number') {
    data.resolutionScale = clamp(payload.resolutionScale, 0.25, 2.0);
  }
  if (payload.speedUnit) data.speedUnit = String(payload.speedUnit).slice(0, 8);
  if (payload.transmission) data.transmission = String(payload.transmission).slice(0, 12);
  if (typeof payload.absEnabled === 'boolean') data.absEnabled = payload.absEnabled;
  if (typeof payload.tcsEnabled === 'boolean') data.tcsEnabled = payload.tcsEnabled;
  if (typeof payload.espEnabled === 'boolean') data.espEnabled = payload.espEnabled;
  if (typeof payload.noDriftEasySteer === 'boolean') data.noDriftEasySteer = payload.noDriftEasySteer;
  if (typeof payload.useWasmSimd === 'boolean') data.useWasmSimd = payload.useWasmSimd;
  if (typeof payload.masterVolume === 'number') data.masterVolume = clamp(payload.masterVolume, 0, 1);
  if (typeof payload.engineVolume === 'number') data.engineVolume = clamp(payload.engineVolume, 0, 1);
  if (typeof payload.sfxVolume === 'number') data.sfxVolume = clamp(payload.sfxVolume, 0, 1);
  if (typeof payload.botsEnabled === 'boolean') data.botsEnabled = payload.botsEnabled;
  if (typeof payload.headlightsOn === 'boolean') data.headlightsOn = payload.headlightsOn;

  if (payload.race) {
    const r = payload.race;
    data.posX = clamp(r.posX, -50000, 50000);
    data.posY = clamp(r.posY, -500, 1000);
    data.posZ = clamp(r.posZ, -5000000, 5000000);
    data.velX = clamp(r.velX, -1000, 1000);
    data.velZ = clamp(r.velZ, -1000, 1000);
    data.headingRad = clamp(r.headingRad, -1000, 1000);
    data.yawRateRadS = clamp(r.yawRateRadS, -100, 100);
    data.currentGear = clamp(Math.round(r.currentGear), -1, 12);
    data.rpm = clamp(r.rpm, 0, 30000);
    data.speedKmh = clamp(r.speedKmh, 0, 1200);
    data.nitroPercent = clamp(r.nitroPercent, 0, 100);
    data.lapTimeMs = clamp(r.lapTimeMs, 0, 86400000);
    data.currentSector = clamp(Math.round(r.currentSector), 1, 3);
    data.topSpeedKmh = clamp(r.topSpeedKmh, 0, 1200);
    data.driftScore = clamp(Math.round(r.driftScore), 0, 100000000);
    data.distanceM = clamp(r.distanceM, 0, 50000000);
  }

  try {
    await setDoc(doc(db, 'users', safeUid, 'saveState', 'current'), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserCloudState(uid: string): Promise<CloudSavePayload | null> {
  const safeUid = sanitizeId(uid, '', 128);
  if (!safeUid) return null;
  const path = `users/${safeUid}/saveState/current`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'saveState', 'current'));
    if (!snap.exists()) return null;
    const d = snap.data();
    const hasRaceCoords = typeof d.posX === 'number' && typeof d.posZ === 'number';
    const result: CloudSavePayload = {
      displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
      carId: typeof d.carId === 'string' ? d.carId : 'bugatti-chiron-ss',
      trackId: typeof d.trackId === 'string' ? d.trackId : 'speed-strip',
      colorName: typeof d.colorName === 'string' ? d.colorName : undefined,
      bodyColor: typeof d.bodyColor === 'string' ? d.bodyColor : undefined,
      accentColor: typeof d.accentColor === 'string' ? d.accentColor : undefined,
      language: typeof d.language === 'string' ? d.language : undefined,
      cameraView: typeof d.cameraView === 'string' ? d.cameraView : undefined,
      cameraZoomFactor: typeof d.cameraZoomFactor === 'number' ? d.cameraZoomFactor : undefined,
      touchControls: typeof d.touchControls === 'boolean' ? d.touchControls : undefined,
      joystickXPct: typeof d.joystickXPct === 'number' ? d.joystickXPct : undefined,
      joystickYPct: typeof d.joystickYPct === 'number' ? d.joystickYPct : undefined,
      graphicsQuality: typeof d.graphicsQuality === 'string' ? d.graphicsQuality : undefined,
      resolutionScale: typeof d.resolutionScale === 'number' ? clamp(d.resolutionScale, 0.25, 2.0) : undefined,
      speedUnit: typeof d.speedUnit === 'string' ? d.speedUnit : undefined,
      transmission: typeof d.transmission === 'string' ? d.transmission : undefined,
      absEnabled: typeof d.absEnabled === 'boolean' ? d.absEnabled : undefined,
      tcsEnabled: typeof d.tcsEnabled === 'boolean' ? d.tcsEnabled : undefined,
      espEnabled: typeof d.espEnabled === 'boolean' ? d.espEnabled : undefined,
      noDriftEasySteer: typeof d.noDriftEasySteer === 'boolean' ? d.noDriftEasySteer : undefined,
      useWasmSimd: typeof d.useWasmSimd === 'boolean' ? d.useWasmSimd : undefined,
      masterVolume: typeof d.masterVolume === 'number' ? d.masterVolume : undefined,
      engineVolume: typeof d.engineVolume === 'number' ? d.engineVolume : undefined,
      sfxVolume: typeof d.sfxVolume === 'number' ? d.sfxVolume : undefined,
      botsEnabled: typeof d.botsEnabled === 'boolean' ? d.botsEnabled : undefined,
      headlightsOn: typeof d.headlightsOn === 'boolean' ? d.headlightsOn : undefined,
      inRace: Boolean(d.inRace),
      race: hasRaceCoords
        ? {
            posX: Number(d.posX) || 0,
            posY: Number(d.posY) || 0,
            posZ: Number(d.posZ) || 0,
            velX: Number(d.velX) || 0,
            velZ: Number(d.velZ) || 0,
            headingRad: Number(d.headingRad) || 0,
            yawRateRadS: Number(d.yawRateRadS) || 0,
            currentGear: Number(d.currentGear) || 1,
            rpm: Number(d.rpm) || 1000,
            speedKmh: Number(d.speedKmh) || 0,
            nitroPercent: typeof d.nitroPercent === 'number' ? d.nitroPercent : 100,
            lapTimeMs: Number(d.lapTimeMs) || 0,
            currentSector: Number(d.currentSector) || 1,
            topSpeedKmh: Number(d.topSpeedKmh) || 0,
            driftScore: Number(d.driftScore) || 0,
            distanceM: Number(d.distanceM) || 0,
          }
        : undefined,
    };
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudBestLap(
  uid: string,
  driverName: string,
  trackId: string,
  carId: string,
  carName: string,
  lapTimeMs: number,
  topSpeedKmh: number,
  driftScore: number
): Promise<void> {
  const safeUid = sanitizeId(uid, '', 128);
  const safeTrack = sanitizeId(trackId, 'speed-strip', 64);
  const safeCar = sanitizeId(carId, 'bugatti-chiron-ss', 80);
  if (!safeUid || lapTimeMs <= 0) return;

  const rawId = `${safeTrack}__${safeCar}__${safeUid}`.slice(0, 158);
  const entryId = sanitizeId(rawId, safeUid, 158);
  const path = `leaderboards/${entryId}`;

  try {
    const existing = await getDoc(doc(db, 'leaderboards', entryId));
    if (existing.exists()) {
      const prevTime = Number(existing.data().lapTimeMs);
      if (Number.isFinite(prevTime) && prevTime > 0 && prevTime <= lapTimeMs) {
        return;
      }
    }
    await setDoc(doc(db, 'leaderboards', entryId), {
      ownerId: safeUid,
      driverName: (String(driverName || 'Racer').trim() || 'Racer').slice(0, 48),
      trackId: safeTrack,
      carId: safeCar,
      carName: (String(carName || safeCar).trim() || safeCar).slice(0, 80),
      lapTimeMs: clamp(lapTimeMs, 1, 86400000),
      topSpeedKmh: clamp(topSpeedKmh, 0, 1200),
      driftScore: clamp(Math.round(driftScore), 0, 100000000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCloudLeaderboard(trackId: string): Promise<CloudLeaderboardEntry[]> {
  const safeTrack = sanitizeId(trackId, 'speed-strip', 64);
  const path = 'leaderboards';
  const mapDocs = (snap: Awaited<ReturnType<typeof getDocs>>) =>
    snap.docs
      .map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId || ''),
          driverName: String(d.driverName || 'Racer'),
          trackId: String(d.trackId || safeTrack),
          carId: String(d.carId || ''),
          carName: String(d.carName || d.carId || ''),
          lapTimeMs: Number(d.lapTimeMs) || 0,
          topSpeedKmh: Number(d.topSpeedKmh) || 0,
          driftScore: Number(d.driftScore) || 0,
        };
      })
      .filter((e) => e.trackId === safeTrack && e.lapTimeMs > 0)
      .sort((a, b) => a.lapTimeMs - b.lapTimeMs)
      .slice(0, 25);

  try {
    const q = query(
      collection(db, path),
      where('trackId', '==', safeTrack),
      where('lapTimeMs', '>', 0),
      orderBy('lapTimeMs', 'asc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return mapDocs(snap);
  } catch {
    try {
      const fallbackQ = query(
        collection(db, path),
        where('lapTimeMs', '>', 0),
        orderBy('lapTimeMs', 'asc'),
        limit(120)
      );
      const snap = await getDocs(fallbackQ);
      return mapDocs(snap);
    } catch (error) {
      console.error('Leaderboard fetch error', error);
      return [];
    }
  }
}

export async function saveUserGarageCar(
  uid: string,
  carId: string,
  carName: string,
  colorName?: string,
  bodyColor?: string,
  accentColor?: string,
  topSpeedKmh = 0,
  driftScore = 0
): Promise<void> {
  const safeUid = sanitizeId(uid, '', 128);
  const safeCar = sanitizeId(carId, 'bugatti-chiron-ss', 80);
  if (!safeUid) return;
  const path = `users/${safeUid}/garage/${safeCar}`;
  const ref = doc(db, 'users', safeUid, 'garage', safeCar);
  try {
    const existing = await getDoc(ref);
    const prev = existing.exists() ? existing.data() : null;
    const prevCount = prev && typeof prev.driveCount === 'number' ? prev.driveCount : 0;
    const prevTop = prev && typeof prev.bestTopSpeedKmh === 'number' ? prev.bestTopSpeedKmh : 0;
    const prevDrift = prev && typeof prev.bestDriftScore === 'number' ? prev.bestDriftScore : 0;
    const payload: Record<string, unknown> = {
      ownerId: safeUid,
      carId: safeCar,
      carName: (String(carName || safeCar).trim() || safeCar).slice(0, 80),
      driveCount: clamp(prevCount + 1, 0, 10000000),
      bestTopSpeedKmh: clamp(Math.max(prevTop, topSpeedKmh), 0, 1200),
      bestDriftScore: clamp(Math.round(Math.max(prevDrift, driftScore)), 0, 100000000),
      updatedAt: serverTimestamp(),
    };
    if (colorName) payload.colorName = String(colorName).slice(0, 64);
    const bc = sanitizeHexColor(bodyColor);
    if (bc) payload.bodyColor = bc;
    const ac = sanitizeHexColor(accentColor);
    if (ac) payload.accentColor = ac;
    await setDoc(ref, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserBestLap(uid: string, record: CloudLapRecord): Promise<void> {
  const safeUid = sanitizeId(uid, '', 128);
  const safeTrack = sanitizeId(record.trackId, 'speed-strip', 64);
  const safeCar = sanitizeId(record.carId, 'bugatti-chiron-ss', 80);
  if (!safeUid || record.lapTimeMs <= 0) return;
  const recordId = sanitizeId(`${safeTrack}__${safeCar}`.slice(0, 150), safeCar, 150);
  const path = `users/${safeUid}/bestLaps/${recordId}`;
  const ref = doc(db, 'users', safeUid, 'bestLaps', recordId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevTime = Number(existing.data().lapTimeMs);
      if (Number.isFinite(prevTime) && prevTime > 0 && prevTime <= record.lapTimeMs) {
        return;
      }
    }
    await setDoc(ref, {
      ownerId: safeUid,
      trackId: safeTrack,
      carId: safeCar,
      lapTimeMs: clamp(record.lapTimeMs, 1, 86400000),
      sector1Ms: clamp(record.sector1Ms, 0, 86400000),
      sector2Ms: clamp(record.sector2Ms, 0, 86400000),
      sector3Ms: clamp(record.sector3Ms, 0, 86400000),
      topSpeedKmh: clamp(record.topSpeedKmh, 0, 1200),
      driftScore: clamp(Math.round(record.driftScore), 0, 100000000),
      date: String(record.date || new Date().toISOString()).slice(0, 48),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserBestLaps(uid: string): Promise<CloudLapRecord[]> {
  const safeUid = sanitizeId(uid, '', 128);
  if (!safeUid) return [];
  const path = `users/${safeUid}/bestLaps`;
  try {
    const q = query(collection(db, 'users', safeUid, 'bestLaps'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          trackId: String(d.trackId || 'apex-gp'),
          carId: String(d.carId || ''),
          lapTimeMs: Number(d.lapTimeMs) || 0,
          sector1Ms: Number(d.sector1Ms) || 0,
          sector2Ms: Number(d.sector2Ms) || 0,
          sector3Ms: Number(d.sector3Ms) || 0,
          topSpeedKmh: Number(d.topSpeedKmh) || 0,
          driftScore: Number(d.driftScore) || 0,
          date: String(d.date || new Date().toISOString()),
        };
      })
      .filter((r) => Boolean(r.carId) && r.lapTimeMs > 0);
  } catch (error) {
    console.error('Failed loading user best laps', error);
    return [];
  }
}

export async function logUserLapHistory(uid: string, record: CloudLapRecord): Promise<void> {
  const safeUid = sanitizeId(uid, '', 128);
  const safeTrack = sanitizeId(record.trackId, 'speed-strip', 64);
  const safeCar = sanitizeId(record.carId, 'bugatti-chiron-ss', 80);
  if (!safeUid || record.lapTimeMs <= 0) return;
  const entryId = sanitizeId(`${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, String(Date.now()), 64);
  const path = `users/${safeUid}/lapHistory/${entryId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'lapHistory', entryId), {
      ownerId: safeUid,
      trackId: safeTrack,
      carId: safeCar,
      lapTimeMs: clamp(record.lapTimeMs, 1, 86400000),
      sector1Ms: clamp(record.sector1Ms, 0, 86400000),
      sector2Ms: clamp(record.sector2Ms, 0, 86400000),
      sector3Ms: clamp(record.sector3Ms, 0, 86400000),
      topSpeedKmh: clamp(record.topSpeedKmh, 0, 1200),
      driftScore: clamp(Math.round(record.driftScore), 0, 100000000),
      date: String(record.date || new Date().toISOString()).slice(0, 48),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function sanitizeRoomCode(raw: string): string {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export async function upsertCloudRoom(
  code: string,
  trackId: string,
  callerUid: string,
  hostName: string,
  status: 'lobby' | 'countdown' | 'racing',
  playerCount: number
): Promise<void> {
  const safeCode = sanitizeRoomCode(code);
  const safeUid = sanitizeId(callerUid, '', 128);
  const safeTrack = sanitizeId(trackId, 'speed-strip', 64);
  if (safeCode.length < 3 || !safeUid) return;
  const path = `rooms/${safeCode}`;
  const ref = doc(db, 'rooms', safeCode);
  try {
    const existing = await getDoc(ref);
    const safeCount = clamp(Math.round(playerCount), 0, 1000);
    if (!existing.exists()) {
      await setDoc(ref, {
        code: safeCode,
        trackId: safeTrack,
        hostId: safeUid,
        hostName: (String(hostName || 'Racer').trim() || 'Racer').slice(0, 48),
        status,
        playerCount: safeCount,
        updatedAt: serverTimestamp(),
      });
    } else if (existing.data().hostId === safeUid) {
      await setDoc(
        ref,
        {
          code: safeCode,
          trackId: safeTrack,
          hostId: safeUid,
          hostName: (String(hostName || 'Racer').trim() || 'Racer').slice(0, 48),
          status,
          playerCount: safeCount,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(
        ref,
        {
          playerCount: safeCount,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    console.error('Cloud room upsert failed', path, error);
  }
}

export async function deleteCloudRoom(code: string): Promise<void> {
  const safeCode = sanitizeRoomCode(code);
  if (safeCode.length < 3) return;
  try {
    await deleteDoc(doc(db, 'rooms', safeCode));
  } catch {
  }
}

export async function upsertCloudRoomPlayer(
  code: string,
  uid: string,
  player: Omit<CloudRoomPlayer, 'ownerId'>
): Promise<void> {
  const safeCode = sanitizeRoomCode(code);
  const safeUid = sanitizeId(uid, '', 128);
  const safeCar = sanitizeId(player.carId, 'bugatti-chiron-ss', 80);
  if (safeCode.length < 3 || !safeUid) return;
  const path = `rooms/${safeCode}/players/${safeUid}`;
  const data: Record<string, unknown> = {
    ownerId: safeUid,
    name: (String(player.name || 'Racer').trim() || 'Racer').slice(0, 48),
    carId: safeCar,
    updatedAt: serverTimestamp(),
  };
  const bc = sanitizeHexColor(player.bodyColor);
  if (bc) data.bodyColor = bc;
  const ac = sanitizeHexColor(player.accentColor);
  if (ac) data.accentColor = ac;
  if (typeof player.posX === 'number') data.posX = clamp(player.posX, -50000, 50000);
  if (typeof player.posY === 'number') data.posY = clamp(player.posY, -500, 1000);
  if (typeof player.posZ === 'number') data.posZ = clamp(player.posZ, -5000000, 5000000);
  if (typeof player.headingRad === 'number') data.headingRad = clamp(player.headingRad, -1000, 1000);
  if (typeof player.speedKmh === 'number') data.speedKmh = clamp(player.speedKmh, 0, 1200);
  if (typeof player.isBoosting === 'boolean') data.isBoosting = player.isBoosting;
  if (typeof player.finished === 'boolean') data.finished = player.finished;
  if (typeof player.finishTimeMs === 'number') data.finishTimeMs = clamp(player.finishTimeMs, 0, 86400000);
  try {
    await setDoc(doc(db, 'rooms', safeCode, 'players', safeUid), data, { merge: true });
  } catch (error) {
    console.error('Cloud room player sync failed', path, error);
  }
}

export async function removeCloudRoomPlayer(code: string, uid: string): Promise<void> {
  const safeCode = sanitizeRoomCode(code);
  const safeUid = sanitizeId(uid, '', 128);
  if (safeCode.length < 3 || !safeUid) return;
  try {
    await deleteDoc(doc(db, 'rooms', safeCode, 'players', safeUid));
  } catch {
  }
}

export function subscribeCloudRooms(onRooms: (rooms: CloudRoomSummary[]) => void): Unsubscribe {
  const q = query(collection(db, 'rooms'), where('playerCount', '>=', 0), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rooms: CloudRoomSummary[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const rawStatus = String(d.status || 'lobby');
          const status: CloudRoomSummary['status'] =
            rawStatus === 'racing' || rawStatus === 'countdown' ? rawStatus : 'lobby';
          return {
            code: String(d.code || docSnap.id),
            trackId: String(d.trackId || 'speed-strip'),
            hostId: String(d.hostId || ''),
            hostName: String(d.hostName || 'Racer'),
            status,
            playerCount: Number(d.playerCount) || 0,
          };
        })
        .sort((a, b) => b.playerCount - a.playerCount);
      onRooms(rooms);
    },
    (error) => {
      console.error('Cloud rooms snapshot error', error);
      onRooms([]);
    }
  );
}

export function subscribeCloudRoomPlayers(
  code: string,
  onPlayers: (players: CloudRoomPlayer[]) => void
): Unsubscribe {
  const safeCode = sanitizeRoomCode(code);
  if (safeCode.length < 3) {
    onPlayers([]);
    return () => {};
  }
  const q = query(collection(db, 'rooms', safeCode, 'players'), limit(32));
  return onSnapshot(
    q,
    (snap) => {
      const players: CloudRoomPlayer[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          ownerId: String(d.ownerId || docSnap.id),
          name: String(d.name || 'Racer'),
          carId: String(d.carId || 'bugatti-chiron-ss'),
          bodyColor: typeof d.bodyColor === 'string' ? d.bodyColor : undefined,
          accentColor: typeof d.accentColor === 'string' ? d.accentColor : undefined,
          posX: typeof d.posX === 'number' ? d.posX : undefined,
          posY: typeof d.posY === 'number' ? d.posY : undefined,
          posZ: typeof d.posZ === 'number' ? d.posZ : undefined,
          headingRad: typeof d.headingRad === 'number' ? d.headingRad : undefined,
          speedKmh: typeof d.speedKmh === 'number' ? d.speedKmh : undefined,
          isBoosting: typeof d.isBoosting === 'boolean' ? d.isBoosting : undefined,
          finished: typeof d.finished === 'boolean' ? d.finished : undefined,
          finishTimeMs: typeof d.finishTimeMs === 'number' ? d.finishTimeMs : undefined,
        };
      });
      onPlayers(players);
    },
    (error) => {
      console.error('Cloud room players snapshot error', error);
      onPlayers([]);
    }
  );
}

export { onAuthStateChanged };
export type { User, Unsubscribe };
