import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import { rateLimit } from 'express-rate-limit';
import {
  getNativeRuntimeStatus,
  runCTelemetryEngine,
  runCppSpatialIndex,
  runPythonRaceAnalytics,
} from './src/server/nativeBridge.ts';

function parseCliArg(flag: string): string | null {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && i + 1 < args.length) return args[i + 1];
    if (args[i].startsWith(`${flag}=`)) return args[i].slice(flag.length + 1);
  }
  return null;
}

const isProdEnv = process.env.NODE_ENV === 'production';
const cliPort = Number(parseCliArg('--port') ?? parseCliArg('-p'));
const PORT =
  Number.isInteger(cliPort) && cliPort > 0 && cliPort < 65536
    ? cliPort
    : isProdEnv
      ? Number(process.env.PORT || 3000)
      : 3000;
const HOST = parseCliArg('--host') || '0.0.0.0';
const MAX_PLAYERS_PER_ROOM = 32;
const MAX_ROOMS = 2000;
const MAX_MSG_BYTES = 2048;

interface PlayerState {
  id: string;
  name: string;
  carId: string;
  bodyColor: string;
  accentColor: string;
  posX: number;
  posY: number;
  posZ: number;
  headingRad: number;
  speedKmh: number;
  progressM: number;
  isBoosting: boolean;
  finished: boolean;
  finishTimeMs: number | null;
  lastUpdateMs: number;
  msgWindowStart: number;
  msgCount: number;
}

interface Room {
  code: string;
  trackId: string;
  hostId: string;
  status: 'lobby' | 'countdown' | 'racing';
  startTimeMs: number;
  players: Map<string, { ws: WebSocket; state: PlayerState }>;
  createdAt: number;
}

const rooms = new Map<string, Room>();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Racer';
  const cleaned = raw.replace(/[^a-zA-Z0-9 _\-.]/g, '').trim().slice(0, 18);
  return cleaned || 'Racer';
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function sanitizeTrackId(raw: unknown): string {
  if (typeof raw !== 'string') return 'speed-strip';
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9\-]/g, '').slice(0, 48);
  return /^[a-z0-9][a-z0-9\-]{1,46}$/.test(cleaned) ? cleaned : 'speed-strip';
}

function sanitizeColor(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : fallback;
}

function sanitizeCarId(raw: unknown): string {
  if (typeof raw !== 'string') return 'bugatti-chiron-ss';
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9\-]/g, '').slice(0, 64);
  return cleaned || 'bugatti-chiron-ss';
}

function clampNum(raw: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const len = rooms.size > 10000 ? 6 : 5;
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = '';
    for (let i = 0; i < len; i++) {
      code += chars[crypto.randomInt(0, chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function serializePlayer(p: PlayerState) {
  return {
    id: p.id,
    name: p.name,
    carId: p.carId,
    bodyColor: p.bodyColor,
    accentColor: p.accentColor,
    posX: p.posX,
    posY: p.posY,
    posZ: p.posZ,
    headingRad: p.headingRad,
    speedKmh: p.speedKmh,
    progressM: p.progressM,
    isBoosting: p.isBoosting,
    finished: p.finished,
    finishTimeMs: p.finishTimeMs,
  };
}

function serializeRoom(room: Room) {
  return {
    code: room.code,
    trackId: room.trackId,
    hostId: room.hostId,
    status: room.status,
    startTimeMs: room.startTimeMs,
    players: Array.from(room.players.values()).map((p) => serializePlayer(p.state)),
  };
}

function broadcast(room: Room, payload: Record<string, unknown>, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const [id, entry] of room.players) {
    if (excludeId && id === excludeId) continue;
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(raw);
    }
  }
}

function removePlayer(roomCode: string, playerId: string) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.players.delete(playerId);
  if (room.players.size === 0) {
    rooms.delete(roomCode);
    return;
  }
  if (room.hostId === playerId) {
    const first = room.players.keys().next().value;
    if (first) room.hostId = first;
  }
  broadcast(room, { type: 'player:left', playerId, hostId: room.hostId });
}

interface CachedCarPhoto {
  url: string | null;
  title?: string;
  cachedAt: number;
}

const carPhotoCache = new Map<string, CachedCarPhoto>();
const MAX_PHOTO_CACHE = 2000;
const PHOTO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function setPhotoCache(key: string, val: CachedCarPhoto) {
  if (carPhotoCache.has(key)) carPhotoCache.delete(key);
  carPhotoCache.set(key, val);
  if (carPhotoCache.size > MAX_PHOTO_CACHE) {
    const oldest = carPhotoCache.keys().next().value;
    if (oldest) carPhotoCache.delete(oldest);
  }
}

function isValidWikimediaImageUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'upload.wikimedia.org' && parsed.hostname !== 'thumb.wikimedia.org') {
      return false;
    }
    const lowerPath = parsed.pathname.toLowerCase();
    if (lowerPath.endsWith('.svg') || lowerPath.includes('.svg/')) return false;
    return /\.(jpe?g|png|webp)$/i.test(lowerPath);
  } catch {
    return false;
  }
}

async function fetchSummaryThumbnail(pageTitle: string): Promise<{ url: string | null; title?: string }> {
  const slug = encodeURIComponent(pageTitle.trim().replace(/\s+/g, '_'));
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
    headers: {
      'User-Agent': 'SIDRacingApp/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) return { url: null };
  const data = (await res.json()) as {
    type?: string;
    title?: string;
    thumbnail?: { source?: string };
  };
  if (data.type === 'disambiguation') return { url: null };
  if (isValidWikimediaImageUrl(data.thumbnail?.source)) {
    return { url: data.thumbnail.source, title: data.title };
  }
  return { url: null };
}

async function searchWikipediaThumbnail(searchTerm: string): Promise<{ url: string | null; title?: string }> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    searchTerm
  )}&format=json&srlimit=4`;
  const searchRes = await fetch(searchUrl, {
    headers: {
      'User-Agent': 'SIDRacingApp/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(3000),
  });
  if (!searchRes.ok) return { url: null };
  const searchData = (await searchRes.json()) as {
    query?: { search?: { title: string }[] };
  };
  const hits = searchData.query?.search || [];
  for (const hit of hits) {
    const found = await fetchSummaryThumbnail(hit.title);
    if (found.url) return found;
  }
  return { url: null };
}

async function searchCommonsPhoto(searchTerm: string): Promise<{ url: string | null; title?: string }> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    `${searchTerm} automobile`
  )}&gsrlimit=4&prop=imageinfo&iiprop=url|mime&iiurlwidth=480&format=json`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'SIDRacingApp/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(3200),
  });
  if (!res.ok) return { url: null };
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: { thumburl?: string; url?: string; mime?: string }[];
        }
      >;
    };
  };
  const pages = Object.values(data.query?.pages || {});
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    const candidate = info?.thumburl || info?.url;
    if (isValidWikimediaImageUrl(candidate)) {
      return { url: candidate, title: p.title?.replace(/^File:/, '') || searchTerm };
    }
  }
  return { url: null };
}

const VERIFIED_CAR_PHOTOS_FALLBACK = [
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Bugatti_Chiron_1.jpg/480px-Bugatti_Chiron_1.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/GIMS_2019%2C_Le_Grand-Saconnex_%28GIMS0833%29.jpg/480px-GIMS_2019%2C_Le_Grand-Saconnex_%28GIMS0833%29.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Porsche_992_GT3_1X7A0323.jpg/480px-Porsche_992_GT3_1X7A0323.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Chevrolet_Corvette_C8_IAA_2021_1X7A0156.jpg/480px-Chevrolet_Corvette_C8_IAA_2021_1X7A0156.jpg',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Shelby_AC_427_Cobra_vl_blue.jpg/480px-Shelby_AC_427_Cobra_vl_blue.jpg',
];

async function resolveRealCarPhoto(rawQuery: string, rawBrand = ''): Promise<CachedCarPhoto> {
  const cleaned = rawQuery.replace(/[^a-zA-Z0-9 \-\.\(\)\/]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const brand = rawBrand.replace(/[^a-zA-Z0-9 \-\.]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!cleaned && !brand) return { url: null, cachedAt: Date.now() };

  const cacheKey = `${brand.toLowerCase()}::${cleaned.toLowerCase()}`;
  const cached = carPhotoCache.get(cacheKey);
  if (cached && cached.url && Date.now() - cached.cachedAt < PHOTO_CACHE_TTL_MS) {
    return cached;
  }

  const tokens = cleaned.split(' ').filter(Boolean);
  const candidates: string[] = [cleaned];
  if (tokens.length >= 2) {
    candidates.push(`${tokens[0]} ${tokens[1]}`);
  }
  if (brand && tokens.length >= 1) {
    const firstNonBrand = tokens.find((t) => !brand.toLowerCase().includes(t.toLowerCase()));
    if (firstNonBrand) candidates.push(`${brand} ${firstNonBrand}`);
  }

  const uniqueCandidates = Array.from(new Set(candidates.filter(Boolean)));

  try {
    for (const cand of uniqueCandidates) {
      const direct = await fetchSummaryThumbnail(cand);
      if (direct.url) {
        const entry = { url: direct.url, title: direct.title, cachedAt: Date.now() };
        setPhotoCache(cacheKey, entry);
        return entry;
      }
    }

    for (const cand of uniqueCandidates) {
      const found = await searchWikipediaThumbnail(`${cand} car`);
      if (found.url) {
        const entry = { url: found.url, title: found.title, cachedAt: Date.now() };
        setPhotoCache(cacheKey, entry);
        return entry;
      }
    }

    const commons = await searchCommonsPhoto(uniqueCandidates[0]);
    if (commons.url) {
      const entry = { url: commons.url, title: commons.title, cachedAt: Date.now() };
      setPhotoCache(cacheKey, entry);
      return entry;
    }

    if (brand) {
      const brandSearch = await searchWikipediaThumbnail(`${brand} automobile`);
      if (brandSearch.url) {
        const entry = { url: brandSearch.url, title: brandSearch.title, cachedAt: Date.now() };
        setPhotoCache(cacheKey, entry);
        return entry;
      }
    }
  } catch {
  }

  let hash = 0;
  for (let i = 0; i < cacheKey.length; i++) {
    hash = (hash * 31 + cacheKey.charCodeAt(i)) | 0;
  }
  const fallbackUrl = VERIFIED_CAR_PHOTOS_FALLBACK[Math.abs(hash) % VERIFIED_CAR_PHOTOS_FALLBACK.length];
  const entry = { url: fallbackUrl, title: cleaned || brand, cachedAt: Date.now() };
  setPhotoCache(cacheKey, entry);
  return entry;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  });

  const nativeLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  });

  const staticFallbackLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .map((r) => ({
        code: r.code,
        trackId: r.trackId,
        status: r.status,
        playerCount: r.players.size,
        maxPlayers: MAX_PLAYERS_PER_ROOM,
      }))
      .slice(0, 20);
    res.json({ rooms: list });
  });

  app.get('/api/car-photo', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const brand = typeof req.query.brand === 'string' ? req.query.brand : '';
    if (!q.trim()) {
      res.status(400).json({ url: null });
      return;
    }
    const result = await resolveRealCarPhoto(q, brand);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.json({ url: result.url, title: result.title || null });
  });

  app.get('/api/car-photo-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!isValidWikimediaImageUrl(rawUrl)) {
      res.status(400).end();
      return;
    }
    try {
      const upstream = await fetch(rawUrl, {
        headers: { 'User-Agent': 'SIDRacingApp/1.0' },
        signal: AbortSignal.timeout(4000),
      });
      if (!upstream.ok) {
        res.status(502).end();
        return;
      }
      const rawType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (rawType !== 'image/jpeg' && rawType !== 'image/png' && rawType !== 'image/webp') {
        res.status(415).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > 2 * 1024 * 1024) {
        res.status(413).end();
        return;
      }
      res.setHeader('Content-Type', rawType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buf);
    } catch {
      res.status(504).end();
    }
  });

  app.get('/api/native/status', (_req, res) => {
    res.json({ runtimes: getNativeRuntimeStatus() });
  });

  app.post('/api/native/telemetry', nativeLimiter, async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const speedKmh = clampNum(body.speedKmh, 0, 750, 220);
    const massKg = clampNum(body.massKg, 600, 4000, 1450);
    const dragCoeff = clampNum(body.dragCoeff, 0.15, 2.5, 0.62);
    const downforceCoeff = clampNum(body.downforceCoeff, 0, 4.0, 0.85);
    const brakeDecelMs2 = clampNum(body.brakeDecelMs2, 3, 25, 11.5);
    const trackLengthM = clampNum(body.trackLengthM, 100, 2000000, 4000);
    const playerProgressM = clampNum(body.playerProgressM, 0, 2000000, 0);
    const lapTimeSec = clampNum(body.lapTimeSec, 1, 3600, 60);
    const boostRatio = clampNum(body.boostRatio, 0, 1, 0.2);
    const rivalProgressM = Array.isArray(body.rivalProgressM)
      ? body.rivalProgressM.slice(0, 32).map((v) => clampNum(v, 0, 2000000, 0))
      : [];

    const [physics, spatial, analytics] = await Promise.all([
      runCTelemetryEngine({ speedKmh, massKg, dragCoeff, downforceCoeff, brakeDecelMs2 }),
      runCppSpatialIndex({ trackLengthM, playerProgressM, speedKmh, rivalProgressM }),
      runPythonRaceAnalytics({ trackLengthM, lapTimeSec, speedKmh, boostRatio }),
    ]);

    res.json({ physics, spatial, analytics });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, cachedPhotos: carPhotoCache.size, native: getNativeRuntimeStatus() });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexHtmlPath = path.resolve(distDir, 'index.html');

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', staticFallbackLimiter, (_req, res) => {
      if (!indexHtmlPath.startsWith(distDir + path.sep)) {
        res.status(403).end();
        return;
      }
      res.sendFile(indexHtmlPath);
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: MAX_MSG_BYTES,
  });

  wss.on('connection', (ws: WebSocket) => {
    const playerId = crypto.randomBytes(6).toString('hex');
    let currentRoomCode = '';

    ws.send(JSON.stringify({ type: 'welcome', playerId }));

    ws.on('message', (data: Buffer | string) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString());
        if (!msg || typeof msg !== 'object') return;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'room:create' || type === 'room:join' || type === 'room:quick') {
        if (currentRoomCode) removePlayer(currentRoomCode, playerId);

        const trackId = sanitizeTrackId(msg.trackId);
        let room: Room | undefined;

        if (type === 'room:create') {
          if (rooms.size >= MAX_ROOMS) {
            ws.send(JSON.stringify({ type: 'error', message: 'Server room limit reached. Try joining an existing room.' }));
            return;
          }
          const code = generateRoomCode();
          room = {
            code,
            trackId,
            hostId: playerId,
            status: 'lobby',
            startTimeMs: 0,
            players: new Map(),
            createdAt: Date.now(),
          };
          rooms.set(code, room);
        } else if (type === 'room:join') {
          const code = sanitizeRoomCode(msg.code);
          room = rooms.get(code);
          if (!room) {
            if (rooms.size >= MAX_ROOMS) {
              ws.send(JSON.stringify({ type: 'error', message: 'Server room limit reached. Try joining an existing room.' }));
              return;
            }
            room = {
              code: code || generateRoomCode(),
              trackId,
              hostId: playerId,
              status: 'lobby',
              startTimeMs: 0,
              players: new Map(),
              createdAt: Date.now(),
            };
            rooms.set(room.code, room);
          }
        } else {
          room = Array.from(rooms.values()).find(
            (r) => r.trackId === trackId && r.players.size < MAX_PLAYERS_PER_ROOM
          );
          if (!room) {
            if (rooms.size >= MAX_ROOMS) {
              ws.send(JSON.stringify({ type: 'error', message: 'Server room limit reached. Try joining an existing room.' }));
              return;
            }
            const code = generateRoomCode();
            room = {
              code,
              trackId,
              hostId: playerId,
              status: 'lobby',
              startTimeMs: 0,
              players: new Map(),
              createdAt: Date.now(),
            };
            rooms.set(code, room);
          }
        }

        if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
          ws.send(JSON.stringify({ type: 'error', message: `That room is full (max ${MAX_PLAYERS_PER_ROOM} players).` }));
          return;
        }

        const slot = room.players.size;
        const playerState: PlayerState = {
          id: playerId,
          name: sanitizeName(msg.name),
          carId: sanitizeCarId(msg.carId),
          bodyColor: sanitizeColor(msg.bodyColor, '#dc2626'),
          accentColor: sanitizeColor(msg.accentColor, '#18181b'),
          posX: (slot - 1) * 3.5,
          posY: 0,
          posZ: 0,
          headingRad: 0,
          speedKmh: 0,
          progressM: 0,
          isBoosting: false,
          finished: false,
          finishTimeMs: null,
          lastUpdateMs: Date.now(),
          msgWindowStart: Date.now(),
          msgCount: 0,
        };

        currentRoomCode = room.code;
        room.players.set(playerId, { ws, state: playerState });

        ws.send(JSON.stringify({ type: 'room:joined', playerId, room: serializeRoom(room) }));
        broadcast(room, { type: 'player:joined', player: serializePlayer(playerState) }, playerId);
        return;
      }

      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      const entry = room.players.get(playerId);
      if (!entry) return;

      const now = Date.now();
      if (now - entry.state.msgWindowStart > 1000) {
        entry.state.msgWindowStart = now;
        entry.state.msgCount = 0;
      }
      entry.state.msgCount++;
      if (entry.state.msgCount > 90) return;

      if (type === 'room:leave') {
        removePlayer(currentRoomCode, playerId);
        currentRoomCode = '';
        return;
      }

      if (type === 'player:updateMeta') {
        if (typeof msg.name === 'string') entry.state.name = sanitizeName(msg.name);
        if (typeof msg.carId === 'string') entry.state.carId = sanitizeCarId(msg.carId);
        if (typeof msg.bodyColor === 'string') entry.state.bodyColor = sanitizeColor(msg.bodyColor, entry.state.bodyColor);
        if (typeof msg.accentColor === 'string') entry.state.accentColor = sanitizeColor(msg.accentColor, entry.state.accentColor);
        broadcast(room, { type: 'player:meta', player: serializePlayer(entry.state) });
        return;
      }

      if (type === 'race:start') {
        if (room.hostId !== playerId) return;
        room.status = 'racing';
        room.startTimeMs = Date.now() + 3000;
        for (const p of room.players.values()) {
          p.state.finished = false;
          p.state.finishTimeMs = null;
          p.state.progressM = 0;
        }
        broadcast(room, { type: 'race:start', startTimeMs: room.startTimeMs, trackId: room.trackId });
        return;
      }

      if (type === 'player:state') {
        entry.state.posX = clampNum(msg.posX, -5000, 5000, entry.state.posX);
        entry.state.posY = clampNum(msg.posY, -50, 200, 0);
        entry.state.posZ = clampNum(msg.posZ, -2000000, 2000000, entry.state.posZ);
        entry.state.headingRad = clampNum(msg.headingRad, -100, 100, entry.state.headingRad);
        entry.state.speedKmh = clampNum(msg.speedKmh, 0, 750, 0);
        entry.state.progressM = clampNum(msg.progressM, -1000, 2000000, entry.state.progressM);
        entry.state.isBoosting = Boolean(msg.isBoosting);
        entry.state.lastUpdateMs = now;

        broadcast(
          room,
          {
            type: 'player:state',
            id: playerId,
            posX: entry.state.posX,
            posY: entry.state.posY,
            posZ: entry.state.posZ,
            headingRad: entry.state.headingRad,
            speedKmh: entry.state.speedKmh,
            progressM: entry.state.progressM,
            isBoosting: entry.state.isBoosting,
          },
          playerId
        );
        return;
      }

      if (type === 'race:finish') {
        if (!entry.state.finished) {
          entry.state.finished = true;
          entry.state.finishTimeMs = clampNum(msg.timeMs, 0, 3600000, now - room.startTimeMs);
          broadcast(room, {
            type: 'player:finished',
            id: playerId,
            name: entry.state.name,
            timeMs: entry.state.finishTimeMs,
          });
        }
      }
    });

    ws.on('close', () => {
      if (currentRoomCode) removePlayer(currentRoomCode, playerId);
    });

    ws.on('error', () => {
      if (currentRoomCode) removePlayer(currentRoomCode, playerId);
    });
  });

  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      if (room.players.size === 0 && now - room.createdAt > 60000) {
        rooms.delete(code);
      }
    }
  }, 60000).unref();

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    console.log(`SID RACING multiplayer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
