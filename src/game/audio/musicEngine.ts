import { soundEngine } from './soundEffects';

export interface MusicTrack {
  id: string;
  title: string;
  artist?: string;
  vibe: string;
  bpm: number;
  swing: number;
  accent: string;
  artworkUrl?: string;
  isCustom?: boolean;
  isRemotePreview?: boolean;
  audioUrl?: string;
}

export const BUILTIN_TRACKS: MusicTrack[] = [
  {
    id: 'daydream-static',
    title: 'Legend Pulse (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Rock / Electronic',
    bpm: 126,
    swing: 0.03,
    accent: '#ef4444',
  },
  {
    id: 'brand-new-horizon',
    title: 'Shockwave Anthem (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Heroic Alt-Rock',
    bpm: 132,
    swing: 0.02,
    accent: '#f97316',
  },
  {
    id: 'neon-wangan',
    title: 'Neon Nights (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Electro Synthwave',
    bpm: 124,
    swing: 0,
    accent: '#38bdf8',
  },
  {
    id: 'drift-phonk',
    title: 'Barrel Roll 808 (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Drift Bass & Cowbell',
    bpm: 140,
    swing: 0.04,
    accent: '#f59e0b',
  },
  {
    id: 'apex-overdrive',
    title: 'Hyperdrive 360 (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Drum & Bass',
    bpm: 162,
    swing: 0,
    accent: '#10b981',
  },
  {
    id: 'sunset-coast',
    title: 'Cairo Heat (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Indie Electro',
    bpm: 122,
    swing: 0.06,
    accent: '#fb7185',
  },
  {
    id: 'midnight-blitz',
    title: 'Midnight Blitz (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Electro Rock',
    bpm: 136,
    swing: 0.02,
    accent: '#f43f5e',
  },
  {
    id: 'tokyo-turbine',
    title: 'Tokyo Turbine (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Cyber Phonk',
    bpm: 144,
    swing: 0.04,
    accent: '#06b6d4',
  },
  {
    id: 'desert-mirage',
    title: 'Desert Mirage (Offline)',
    artist: 'Asphalt 9 Radio Synth',
    vibe: 'Arena Synth',
    bpm: 128,
    swing: 0.01,
    accent: '#eab308',
  },
];

interface StarterSongSpec {
  query: string;
  matchTitle: string;
  vibe: string;
  accent: string;
}

const ASPHALT_9_TRACKS: StarterSongSpec[] = [
  { query: 'The Score Legend', matchTitle: 'legend', vibe: 'Rock Anthem', accent: '#ef4444' },
  { query: 'Welshly Arms Legendary', matchTitle: 'legendary', vibe: 'Alt-Rock', accent: '#f97316' },
  { query: 'The Bloody Beetroots My Name Is Thunder', matchTitle: 'thunder', vibe: 'Electro Rock', accent: '#facc15' },
  { query: 'K.Flay Black Wave', matchTitle: 'black wave', vibe: 'Alt-Rock', accent: '#a855f7' },
  { query: 'MISSIO Bottom Of The Deep Blue Sea', matchTitle: 'deep blue sea', vibe: 'Electronic', accent: '#38bdf8' },
  { query: 'Ruelle Madness', matchTitle: 'madness', vibe: 'Dark Pop', accent: '#ec4899' },
  { query: 'Lemaitre Higher Maty Noyes', matchTitle: 'higher', vibe: 'Indie Dance', accent: '#22c55e' },
  { query: 'Death From Above Freeze Me', matchTitle: 'freeze me', vibe: 'Dance-Punk', accent: '#06b6d4' },
  { query: 'Kaleo Hot Blood', matchTitle: 'hot blood', vibe: 'Blues Rock', accent: '#dc2626' },
  { query: 'Nicky Romero Iconic', matchTitle: 'iconic', vibe: 'Progressive EDM', accent: '#60a5fa' },
  { query: 'Vitalic Second Lives', matchTitle: 'second lives', vibe: 'French Electro', accent: '#818cf8' },
  { query: 'Battle Tapes Valkyrie', matchTitle: 'valkyrie', vibe: 'Synth Rock', accent: '#e11d48' },
  { query: 'Mondo Cozmo Sixes And Sevens', matchTitle: 'sixes', vibe: 'Indie Rock', accent: '#fb923c' },
  { query: 'Spring King City', matchTitle: 'city', vibe: 'Garage Rock', accent: '#34d399' },
  { query: 'InsideInfo Renegade', matchTitle: 'renegade', vibe: 'Drum & Bass', accent: '#10b981' },
  { query: 'Feed Me Starcrash', matchTitle: 'starcrash', vibe: 'Electro House', accent: '#2dd4bf' },
  { query: 'Otherkin Yeah I Know', matchTitle: 'yeah', vibe: 'Punk Rock', accent: '#f43f5e' },
  { query: 'Noisia Collider', matchTitle: 'collider', vibe: 'Neurofunk DnB', accent: '#a3e635' },
  { query: 'Bassnectar Speakerbox', matchTitle: 'speakerbox', vibe: 'Bass EDM', accent: '#c084fc' },
  { query: 'Bossfight Nock Em', matchTitle: 'nock em', vibe: 'Complextro', accent: '#fbbf24' },
  { query: 'The Score Unstoppable', matchTitle: 'unstoppable', vibe: 'Rock Anthem', accent: '#f97316' },
  { query: 'Oh The Larceny Check It Out', matchTitle: 'check it out', vibe: 'Alt-Rock', accent: '#ef4444' },
  { query: 'Royal Blood Figure It Out', matchTitle: 'figure it out', vibe: 'Garage Rock', accent: '#e11d48' },
  { query: 'Imagine Dragons Believer', matchTitle: 'believer', vibe: 'Alt-Rock Anthem', accent: '#f59e0b' },
  { query: 'Fall Out Boy Centuries', matchTitle: 'centuries', vibe: 'Arena Rock', accent: '#dc2626' },
  { query: 'Zayde Wolf Born Ready', matchTitle: 'born ready', vibe: 'Epic Rock', accent: '#fb7185' },
  { query: 'The Heavy Short Change Hero', matchTitle: 'short change hero', vibe: 'Blues Rock', accent: '#eab308' },
  { query: 'Skrillex Bangarang', matchTitle: 'bangarang', vibe: 'Bass EDM', accent: '#22d3ee' },
];

const STORAGE_KEY = 'sid_racing_music_prefs';
const RADIO_CACHE_KEY = 'sid_racing_radio_cache_v1';
const RADIO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function loadCachedRadioTracks(): { tracks: MusicTrack[]; fresh: boolean } {
  try {
    const raw = localStorage.getItem(RADIO_CACHE_KEY);
    if (!raw) return { tracks: [], fresh: false };
    const parsed = JSON.parse(raw) as { savedAt?: number; tracks?: MusicTrack[] };
    if (!Array.isArray(parsed.tracks)) return { tracks: [], fresh: false };
    const valid = parsed.tracks.filter(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        typeof t.audioUrl === 'string' &&
        t.audioUrl.startsWith('https://')
    );
    const fresh = typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt < RADIO_CACHE_TTL_MS && valid.length >= 12;
    return { tracks: valid, fresh };
  } catch {
    return { tracks: [], fresh: false };
  }
}

function saveCachedRadioTracks(tracks: MusicTrack[]) {
  try {
    const remote = tracks.filter((t) => t.isRemotePreview && t.audioUrl && t.audioUrl.startsWith('https://')).slice(0, 40);
    if (remote.length > 0) {
      localStorage.setItem(RADIO_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), tracks: remote }));
    }
  } catch {
  }
}

interface StoredMusicPrefs {
  trackId: string;
  volume: number;
  enabled: boolean;
  shuffle: boolean;
  repeatOne: boolean;
}

function loadPrefs(): StoredMusicPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        trackId: typeof p.trackId === 'string' ? p.trackId : BUILTIN_TRACKS[0].id,
        volume: typeof p.volume === 'number' ? Math.max(0, Math.min(1, p.volume)) : 0.72,
        enabled: typeof p.enabled === 'boolean' ? p.enabled : true,
        shuffle: typeof p.shuffle === 'boolean' ? p.shuffle : false,
        repeatOne: typeof p.repeatOne === 'boolean' ? p.repeatOne : false,
      };
    }
  } catch {
  }
  return { trackId: BUILTIN_TRACKS[0].id, volume: 0.72, enabled: true, shuffle: false, repeatOne: false };
}

function savePrefs(prefs: StoredMusicPrefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
  }
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface PatternStepData {
  kick: number[];
  snare: number[];
  hat: number[];
  openHat: number[];
  cowbell?: number[];
  bass: (number | null)[];
  chords: (number[] | null)[];
  lead: (number | null)[];
  bassWave: OscillatorType;
  chordWave: OscillatorType;
  leadWave: OscillatorType;
  bassCutoff: number;
  chordCutoff: number;
  leadCutoff: number;
  delayMix: number;
}

const PATTERNS: Record<string, PatternStepData> = {
  'daydream-static': {
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
    openHat: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    bass: [
      43, null, null, 43, null, 50, null, 47, 40, null, null, 40, null, 47, null, 43,
      48, null, null, 48, null, 55, null, 52, 45, null, null, 45, 47, null, 50, null,
    ],
    chords: [
      [55, 59, 62, 66], null, null, null, [55, 59, 62, 66], null, null, null,
      [52, 55, 59, 62], null, null, null, [52, 55, 59, 62], null, null, null,
      [48, 52, 55, 59], null, null, null, [48, 52, 55, 59], null, null, null,
      [50, 54, 57, 60], null, null, null, [50, 54, 57, 62], null, null, null,
    ],
    lead: [
      null, null, 74, null, 71, null, 74, 76, 79, null, null, 74, 71, null, 67, null,
      null, null, 76, null, 74, null, 71, null, 69, null, 71, null, 74, null, null, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'triangle',
    leadWave: 'sine',
    bassCutoff: 520,
    chordCutoff: 1300,
    leadCutoff: 2800,
    delayMix: 0.36,
  },
  'brand-new-horizon': {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
    openHat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    bass: [
      48, null, 48, 55, 48, null, 52, null, 41, null, 41, 48, 41, null, 45, null,
      45, null, 45, 52, 45, null, 48, null, 43, null, 43, 50, 43, null, 47, null,
    ],
    chords: [
      [60, 64, 67, 72], null, [60, 64, 67], null, null, null, [60, 64, 67], null,
      [53, 57, 60, 65], null, [53, 57, 60], null, null, null, [53, 57, 60], null,
      [57, 60, 64, 69], null, [57, 60, 64], null, null, null, [57, 60, 64], null,
      [55, 59, 62, 67], null, [55, 59, 62], null, [55, 59, 62, 67], null, null, null,
    ],
    lead: [
      72, null, 76, null, 79, null, 76, 74, 72, null, 69, null, 72, null, 76, null,
      79, null, 81, null, 79, null, 76, 72, 74, null, 76, null, 79, null, 84, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'sawtooth',
    leadWave: 'square',
    bassCutoff: 780,
    chordCutoff: 1900,
    leadCutoff: 3400,
    delayMix: 0.28,
  },
  'neon-wangan': {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    openHat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    bass: [
      45, 45, 45, 45, 45, 45, 45, 45, 41, 41, 41, 41, 41, 41, 41, 41,
      48, 48, 48, 48, 48, 48, 48, 48, 43, 43, 43, 43, 43, 43, 43, 43,
    ],
    chords: [
      [57, 60, 64], null, null, null, null, null, null, null,
      [53, 57, 60], null, null, null, null, null, null, null,
      [60, 64, 67], null, null, null, null, null, null, null,
      [55, 59, 62], null, null, null, null, null, null, null,
    ],
    lead: [
      69, 72, 76, 72, 69, 72, 76, 81, 65, 69, 72, 69, 65, 69, 72, 77,
      72, 76, 79, 76, 72, 76, 79, 84, 67, 71, 74, 71, 67, 71, 74, 79,
    ],
    bassWave: 'sawtooth',
    chordWave: 'sawtooth',
    leadWave: 'sawtooth',
    bassCutoff: 900,
    chordCutoff: 1450,
    leadCutoff: 3200,
    delayMix: 0.42,
  },
  'drift-phonk': {
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    openHat: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0],
    cowbell: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0],
    bass: [
      36, null, null, 36, null, null, 39, null, 36, null, null, null, 41, null, 39, null,
      36, null, null, 36, null, null, 43, null, 41, null, null, 39, 36, null, null, null,
    ],
    chords: [
      [48, 51, 55], null, null, null, null, null, null, null,
      [48, 51, 55], null, null, null, null, null, null, null,
      [44, 48, 51], null, null, null, null, null, null, null,
      [46, 50, 53], null, null, null, null, null, null, null,
    ],
    lead: [
      72, null, 75, 72, null, 79, null, 75, 72, null, 77, null, 75, null, 72, null,
      72, null, 75, 79, null, 82, null, 79, 77, null, 75, 72, null, 70, null, null,
    ],
    bassWave: 'sine',
    chordWave: 'sawtooth',
    leadWave: 'square',
    bassCutoff: 280,
    chordCutoff: 900,
    leadCutoff: 2400,
    delayMix: 0.22,
  },
  'apex-overdrive': {
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
    openHat: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    bass: [
      38, null, 38, null, null, 41, null, 38, 43, null, 43, null, null, 41, null, 45,
      38, null, 38, null, null, 46, null, 45, 43, null, 41, null, 40, null, 38, null,
    ],
    chords: [
      [50, 53, 57, 62], null, null, null, null, null, [50, 53, 57], null,
      [53, 57, 60, 65], null, null, null, null, null, null, null,
      [55, 58, 62, 67], null, null, null, null, null, [55, 58, 62], null,
      [52, 55, 58, 64], null, null, null, null, null, null, null,
    ],
    lead: [
      74, null, 77, null, 81, null, 77, null, 79, null, 82, null, 81, null, 77, 74,
      74, null, 77, null, 81, null, 86, null, 84, null, 82, null, 81, null, 79, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'triangle',
    leadWave: 'sawtooth',
    bassCutoff: 1100,
    chordCutoff: 1800,
    leadCutoff: 3800,
    delayMix: 0.3,
  },
  'sunset-coast': {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
    openHat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    bass: [
      41, null, 53, null, 41, 48, 53, null, 40, null, 52, null, 40, 47, 52, null,
      38, null, 50, null, 38, 45, 50, null, 36, null, 48, null, 43, null, 45, null,
    ],
    chords: [
      [53, 57, 60, 64], null, [53, 57, 60, 64], null, null, null, [53, 57, 60, 64], null,
      [52, 55, 59, 62], null, [52, 55, 59, 62], null, null, null, [52, 55, 59, 62], null,
      [50, 53, 57, 60], null, [50, 53, 57, 60], null, null, null, [50, 53, 57, 60], null,
      [48, 52, 55, 59], null, [48, 52, 55, 59], null, null, null, [50, 55, 59, 62], null,
    ],
    lead: [
      72, null, 76, 77, null, 76, 72, null, 71, null, 74, 76, null, 74, 71, null,
      69, null, 72, 74, null, 76, 77, null, 79, null, 76, 74, 72, null, null, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'triangle',
    leadWave: 'sine',
    bassCutoff: 950,
    chordCutoff: 1700,
    leadCutoff: 3000,
    delayMix: 0.34,
  },
  'midnight-blitz': {
    kick: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat: [1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1],
    openHat: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0],
    bass: [
      40, 40, null, 40, 43, null, 40, null, 45, 45, null, 45, 48, null, 47, null,
      40, 40, null, 40, 43, null, 47, null, 43, 43, null, 42, 40, null, 47, null,
    ],
    chords: [
      [52, 55, 59], null, null, null, [52, 55, 59], null, null, null,
      [57, 60, 64], null, null, null, [57, 60, 64], null, null, null,
      [55, 59, 62], null, null, null, [55, 59, 62], null, null, null,
      [54, 57, 62], null, null, null, [52, 55, 59], null, null, null,
    ],
    lead: [
      76, null, 79, null, 76, 74, 71, null, 81, null, 79, null, 76, null, 74, null,
      76, null, 83, null, 79, null, 76, 74, 71, null, 74, null, 76, null, null, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'sawtooth',
    leadWave: 'square',
    bassCutoff: 980,
    chordCutoff: 1950,
    leadCutoff: 3500,
    delayMix: 0.3,
  },
  'tokyo-turbine': {
    kick: [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    openHat: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    cowbell: [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1],
    bass: [
      37, null, 37, null, 40, null, 37, null, 35, null, 35, null, 42, null, 40, null,
      37, null, 37, null, 44, null, 42, null, 40, null, 39, null, 37, null, null, null,
    ],
    chords: [
      [49, 52, 56], null, null, null, null, null, null, null,
      [47, 51, 54], null, null, null, null, null, null, null,
      [52, 56, 59], null, null, null, null, null, null, null,
      [49, 52, 56], null, null, null, null, null, null, null,
    ],
    lead: [
      73, null, 76, 73, null, 80, null, 76, 73, null, 78, null, 76, null, 73, null,
      73, null, 76, 80, null, 85, null, 80, 78, null, 76, 73, null, 71, null, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'triangle',
    leadWave: 'square',
    bassCutoff: 420,
    chordCutoff: 1150,
    leadCutoff: 2700,
    delayMix: 0.26,
  },
  'desert-mirage': {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0],
    openHat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    bass: [
      44, null, 44, 51, 44, null, 47, null, 42, null, 42, 49, 42, null, 46, null,
      40, null, 40, 47, 40, null, 44, null, 42, null, 42, 49, 44, null, 47, null,
    ],
    chords: [
      [56, 59, 63], null, [56, 59, 63], null, null, null, [56, 59, 63], null,
      [54, 58, 61], null, [54, 58, 61], null, null, null, [54, 58, 61], null,
      [52, 56, 59], null, [52, 56, 59], null, null, null, [52, 56, 59], null,
      [54, 58, 61], null, [54, 58, 61], null, [56, 59, 63], null, null, null,
    ],
    lead: [
      68, null, 71, null, 75, null, 73, 71, 68, null, 66, null, 68, null, 71, null,
      75, null, 76, null, 75, null, 71, 68, 70, null, 73, null, 75, null, 80, null,
    ],
    bassWave: 'sawtooth',
    chordWave: 'sawtooth',
    leadWave: 'sine',
    bassCutoff: 840,
    chordCutoff: 1650,
    leadCutoff: 3200,
    delayMix: 0.38,
  },
};

interface ItunesResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  primaryGenreName?: string;
  artworkUrl60?: string;
  artworkUrl100?: string;
  previewUrl?: string;
}

const ACCENT_PALETTE = ['#ef4444', '#a855f7', '#38bdf8', '#f59e0b', '#10b981', '#fb7185'];

type Listener = () => void;

class MusicEngine {
  private ctx: AudioContext | null = null;
  private ownsContext = false;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private chordFilter: BiquadFilterNode | null = null;
  private leadFilter: BiquadFilterNode | null = null;
  private snareFilter: BiquadFilterNode | null = null;
  private hatFilter: BiquadFilterNode | null = null;
  private openHatFilter: BiquadFilterNode | null = null;
  private cowbellFilter: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private tracks: MusicTrack[] = [...BUILTIN_TRACKS];
  private cacheFresh = false;
  private currentTrackId: string;
  private volume: number;
  private masterVolume = 0.8;
  private muted = false;
  private enabled: boolean;
  private shuffle: boolean;
  private repeatOne: boolean;
  private playing = false;
  private step = 0;
  private nextStepTime = 0;
  private schedulerTimer: number | null = null;
  private fadeTimer: number | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();
  private progressListeners = new Set<(current: number, duration: number) => void>();
  private realInitStarted = false;
  private initCancelled = false;
  private userManuallySelected = false;
  private loadingReal = false;
  private awaitingGesture = false;
  private errorSkips = 0;
  private history: string[] = [];

  constructor() {
    const prefs = loadPrefs();
    this.currentTrackId = this.tracks.some((t) => t.id === prefs.trackId)
      ? prefs.trackId
      : BUILTIN_TRACKS[0].id;
    this.volume = prefs.volume;
    this.enabled = prefs.enabled;
    this.shuffle = prefs.shuffle;
    this.repeatOne = prefs.repeatOne;
  }

  private persistPrefs() {
    savePrefs({
      trackId: this.currentTrackId,
      volume: this.volume,
      enabled: this.enabled,
      shuffle: this.shuffle,
      repeatOne: this.repeatOne,
    });
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeProgress(fn: (current: number, duration: number) => void): () => void {
    this.progressListeners.add(fn);
    if (this.audioEl) {
      fn(this.audioEl.currentTime || 0, Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0);
    }
    return () => this.progressListeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  private emitProgress() {
    if (!this.progressListeners.size || !this.audioEl) return;
    const cur = this.audioEl.currentTime || 0;
    const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
    this.progressListeners.forEach((fn) => fn(cur, dur));
  }

  getTracks(): MusicTrack[] {
    return this.tracks;
  }

  getCurrentTrack(): MusicTrack {
    return this.tracks.find((t) => t.id === this.currentTrackId) || this.tracks[0];
  }

  getVolume(): number {
    return this.volume;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  isLoadingReal(): boolean {
    return this.loadingReal;
  }

  isAwaitingGesture(): boolean {
    return this.awaitingGesture;
  }

  isShuffle(): boolean {
    return this.shuffle;
  }

  isRepeatOne(): boolean {
    return this.repeatOne;
  }

  toggleShuffle() {
    this.shuffle = !this.shuffle;
    this.persistPrefs();
    this.emit();
  }

  toggleRepeatOne() {
    this.repeatOne = !this.repeatOne;
    this.persistPrefs();
    this.emit();
  }

  seekToRatio(ratio: number) {
    if (!this.audioEl || !Number.isFinite(this.audioEl.duration) || this.audioEl.duration <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    this.audioEl.currentTime = clamped * this.audioEl.duration;
    this.emitProgress();
  }

  private mapItunesTrack(item: ItunesResult, index: number, overrideVibe?: string, overrideAccent?: string): MusicTrack | null {
    if (!item.previewUrl || !item.trackName) return null;
    const id = `itunes-${item.trackId || `${item.trackName}-${index}`}`;
    return {
      id,
      title: item.trackName,
      artist: item.artistName || 'Artist',
      vibe: overrideVibe || item.primaryGenreName || 'Preview',
      bpm: 0,
      swing: 0,
      accent: overrideAccent || ACCENT_PALETTE[index % ACCENT_PALETTE.length],
      artworkUrl: item.artworkUrl100 || item.artworkUrl60,
      isRemotePreview: true,
      audioUrl: item.previewUrl,
    };
  }

  async searchSongs(queryText: string): Promise<MusicTrack[]> {
    const q = queryText.trim();
    if (!q) return [];
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=12`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const results = Array.isArray(data?.results) ? (data.results as ItunesResult[]) : [];
      return results
        .map((item, i) => this.mapItunesTrack(item, i))
        .filter((t): t is MusicTrack => t !== null);
    } catch {
      return [];
    }
  }

  async initRealSongs() {
    if (this.realInitStarted && !this.initCancelled) return;
    this.realInitStarted = true;
    this.initCancelled = false;

    const cached = loadCachedRadioTracks();
    if (cached.tracks.length > 0 && !this.tracks.some((t) => t.isRemotePreview)) {
      this.tracks = [...cached.tracks, ...this.tracks];
      if (!this.userManuallySelected && !this.tracks.some((t) => t.id === this.currentTrackId)) {
        this.currentTrackId = cached.tracks[0].id;
      }
      this.cacheFresh = cached.fresh;
      this.emit();
    }

    if (this.cacheFresh && this.tracks.some((t) => t.isRemotePreview)) {
      this.loadingReal = false;
      return;
    }

    this.loadingReal = true;
    this.emit();

    try {
      let autoStartedFirst = this.tracks.some((t) => t.isRemotePreview);
      const allFetched: MusicTrack[] = [];
      for (let start = 0; start < ASPHALT_9_TRACKS.length; start += 7) {
        if (this.initCancelled) break;
        const slice = ASPHALT_9_TRACKS.slice(start, start + 7);
        const batch = await Promise.all(
          slice.map(async (spec, offset) => {
            if (this.initCancelled) return null;
            try {
              const url = `https://itunes.apple.com/search?term=${encodeURIComponent(spec.query)}&media=music&entity=song&limit=3`;
              const res = await fetch(url);
              if (!res.ok) return null;
              const data = await res.json();
              const list = Array.isArray(data?.results) ? (data.results as ItunesResult[]) : [];
              const playable = list.filter((x) => Boolean(x.previewUrl && x.trackName));
              if (!playable.length) return null;
              const needle = spec.matchTitle.toLowerCase();
              const best =
                playable.find((x) => (x.trackName || '').toLowerCase().includes(needle)) || playable[0];
              return this.mapItunesTrack(best, start + offset, spec.vibe, spec.accent);
            } catch {
              return null;
            }
          })
        );
        if (this.initCancelled) break;

        const seen = new Set(this.tracks.map((t) => t.id));
        const fetched: MusicTrack[] = [];
        for (const tr of batch) {
          if (tr && !seen.has(tr.id)) {
            seen.add(tr.id);
            fetched.push(tr);
            allFetched.push(tr);
          }
        }

        if (fetched.length > 0) {
          if (!autoStartedFirst) {
            this.tracks = [...fetched, ...this.tracks];
            autoStartedFirst = true;
            if (!this.userManuallySelected && !this.initCancelled) {
              this.currentTrackId = fetched[0].id;
              if (this.enabled) {
                this.play();
              } else {
                this.emit();
              }
            } else {
              this.emit();
            }
          } else {
            const firstRemoteEnd = this.tracks.findIndex((t) => !t.isRemotePreview && !t.isCustom);
            if (firstRemoteEnd >= 0) {
              this.tracks = [
                ...this.tracks.slice(0, firstRemoteEnd),
                ...fetched,
                ...this.tracks.slice(firstRemoteEnd),
              ];
            } else {
              this.tracks = [...this.tracks, ...fetched];
            }
          }
        }
      }
      if (allFetched.length > 0) {
        saveCachedRadioTracks(this.tracks);
        this.cacheFresh = true;
      }
    } finally {
      this.loadingReal = false;
      this.emit();
    }
  }

  disableAndRelease() {
    this.initCancelled = true;
    this.realInitStarted = false;
    this.loadingReal = false;
    this.enabled = false;
    this.playing = false;
    this.awaitingGesture = false;
    this.clearFade();
    this.stopSynth();
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.removeAttribute('src');
        this.audioEl.load();
      } catch {
      }
      this.audioEl = null;
    }
    this.persistPrefs();
    this.emit();
  }

  addAndPlayTrack(track: MusicTrack) {
    this.userManuallySelected = true;
    if (!this.tracks.some((t) => t.id === track.id)) {
      this.tracks = [track, ...this.tracks];
    }
    this.selectTrack(track.id, true);
  }

  private ensureAudioEl(): HTMLAudioElement {
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'metadata';
      el.addEventListener('timeupdate', () => {
        this.emitProgress();
      });
      el.addEventListener('playing', () => {
        this.errorSkips = 0;
      });
      el.addEventListener('error', () => {
        if (this.playing && this.errorSkips < 3) {
          this.errorSkips++;
          this.nextTrack();
        }
      });
      el.addEventListener('ended', () => {
        if (this.playing) {
          const cur = this.getCurrentTrack();
          if (this.repeatOne || cur.isCustom) {
            el.currentTime = 0;
            el.play().catch(() => {});
          } else {
            this.nextTrack();
          }
        }
      });
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private ensureContext(): boolean {
    const sharedCtx = soundEngine.getContext();
    if (sharedCtx && this.ownsContext && this.ctx && this.ctx !== sharedCtx) {
      if (this.schedulerTimer !== null) {
        window.clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      try {
        void this.ctx.close();
      } catch {
      }
      this.ctx = null;
      this.masterGain = null;
      this.dryGain = null;
      this.bassFilter = null;
      this.chordFilter = null;
      this.leadFilter = null;
      this.snareFilter = null;
      this.hatFilter = null;
      this.openHatFilter = null;
      this.cowbellFilter = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayGain = null;
      this.noiseBuffer = null;
    }
    if (!this.ctx) {
      try {
        if (sharedCtx) {
          this.ctx = sharedCtx;
          this.ownsContext = false;
        } else {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          this.ctx = new AudioCtx();
          this.ownsContext = true;
        }

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.effectiveGain();
        this.masterGain.connect(this.ctx.destination);

        this.dryGain = this.ctx.createGain();
        this.dryGain.gain.value = 1;
        this.dryGain.connect(this.masterGain);

        this.bassFilter = this.ctx.createBiquadFilter();
        this.bassFilter.type = 'lowpass';
        this.bassFilter.frequency.value = 700;
        this.bassFilter.Q.value = 1.8;
        this.bassFilter.connect(this.dryGain);

        this.chordFilter = this.ctx.createBiquadFilter();
        this.chordFilter.type = 'lowpass';
        this.chordFilter.frequency.value = 1400;
        this.chordFilter.Q.value = 0.8;
        this.chordFilter.connect(this.dryGain);

        this.leadFilter = this.ctx.createBiquadFilter();
        this.leadFilter.type = 'lowpass';
        this.leadFilter.frequency.value = 2800;
        this.leadFilter.Q.value = 1.1;
        this.leadFilter.connect(this.dryGain);

        this.snareFilter = this.ctx.createBiquadFilter();
        this.snareFilter.type = 'bandpass';
        this.snareFilter.frequency.value = 1800;
        this.snareFilter.Q.value = 0.7;
        this.snareFilter.connect(this.dryGain);

        this.hatFilter = this.ctx.createBiquadFilter();
        this.hatFilter.type = 'highpass';
        this.hatFilter.frequency.value = 8500;
        this.hatFilter.connect(this.dryGain);

        this.openHatFilter = this.ctx.createBiquadFilter();
        this.openHatFilter.type = 'highpass';
        this.openHatFilter.frequency.value = 6800;
        this.openHatFilter.connect(this.dryGain);

        this.cowbellFilter = this.ctx.createBiquadFilter();
        this.cowbellFilter.type = 'bandpass';
        this.cowbellFilter.frequency.value = 820;
        this.cowbellFilter.Q.value = 2.8;
        this.cowbellFilter.connect(this.dryGain);

        this.delayNode = this.ctx.createDelay(0.6);
        this.delayNode.delayTime.value = 0.34;
        this.delayFeedback = this.ctx.createGain();
        this.delayFeedback.gain.value = 0.28;
        this.delayGain = this.ctx.createGain();
        this.delayGain.gain.value = 0;

        this.delayNode.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        this.delayNode.connect(this.delayGain);
        this.delayGain.connect(this.masterGain);

        const sr = Math.min(22050, this.ctx.sampleRate);
        this.noiseBuffer = this.ctx.createBuffer(1, sr, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
      } catch {
        return false;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private effectiveGain(): number {
    if (this.muted || !this.enabled) return 0;
    return this.volume * this.masterVolume * 0.34;
  }

  private targetHtmlVolume(): number {
    return this.muted || !this.enabled ? 0 : Math.min(1, this.volume * this.masterVolume);
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeHtmlVolumeIn() {
    const el = this.audioEl;
    if (!el) return;
    this.clearFade();
    const target = this.targetHtmlVolume();
    if (target <= 0) {
      el.volume = 0;
      return;
    }
    let stepIdx = 0;
    const steps = 8;
    el.volume = target * 0.15;
    this.fadeTimer = window.setInterval(() => {
      stepIdx++;
      if (!this.audioEl || stepIdx >= steps) {
        if (this.audioEl) this.audioEl.volume = this.targetHtmlVolume();
        this.clearFade();
        return;
      }
      this.audioEl.volume = this.targetHtmlVolume() * (0.15 + 0.85 * (stepIdx / steps));
    }, 28);
  }

  private applyGain() {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.effectiveGain(), this.ctx.currentTime, 0.04);
    }
    if (this.audioEl && this.fadeTimer === null) {
      this.audioEl.volume = this.targetHtmlVolume();
    }
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.persistPrefs();
    this.clearFade();
    this.applyGain();
    this.emit();
  }

  setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    this.applyGain();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGain();
  }

  startOnFirstGesture(): boolean {
    if (!this.enabled) return true;
    if (this.playing && !this.awaitingGesture) return true;
    this.play();
    return this.playing && !this.awaitingGesture;
  }

  play() {
    this.enabled = true;
    this.persistPrefs();
    const track = this.getCurrentTrack();

    if ((track.isCustom || track.isRemotePreview) && track.audioUrl) {
      this.stopSynth();
      this.playHtmlAudio(track.audioUrl, Boolean(track.isCustom));
      return;
    }

    this.stopHtmlAudio();
    if (!this.ensureContext() || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.awaitingGesture = true;
      this.ctx.resume().then(() => {
        if (this.ctx?.state === 'running') {
          this.awaitingGesture = false;
          this.emit();
        }
      }).catch(() => {});
    } else {
      this.awaitingGesture = false;
    }
    const pat = PATTERNS[track.id] || PATTERNS['daydream-static'];
    const now = this.ctx.currentTime;
    if (this.bassFilter) this.bassFilter.frequency.setValueAtTime(pat.bassCutoff, now);
    if (this.chordFilter) this.chordFilter.frequency.setValueAtTime(pat.chordCutoff, now);
    if (this.leadFilter) this.leadFilter.frequency.setValueAtTime(pat.leadCutoff, now);
    if (this.delayNode && this.delayGain) {
      const sixteenth = 60 / track.bpm / 4;
      this.delayNode.delayTime.setValueAtTime(Math.min(0.55, sixteenth * 3), now);
      this.delayGain.gain.setValueAtTime(pat.delayMix * 0.65, now);
    }
    this.playing = true;
    this.applyGain();
    if (this.schedulerTimer === null) {
      this.nextStepTime = now + 0.06;
      this.schedulerTimer = window.setInterval(() => this.schedulerTick(), 50);
    }
    this.emit();
  }

  pause() {
    this.enabled = false;
    this.playing = false;
    this.awaitingGesture = false;
    this.persistPrefs();
    this.clearFade();
    this.stopSynth();
    this.stopHtmlAudio();
    this.emit();
  }

  togglePlay() {
    if (this.playing && !this.awaitingGesture) this.pause();
    else this.play();
  }

  selectTrack(trackId: string, autoPlay = true) {
    if (!this.tracks.some((t) => t.id === trackId)) return;
    if (this.currentTrackId !== trackId) {
      this.history.push(this.currentTrackId);
      if (this.history.length > 30) this.history.shift();
    }
    this.userManuallySelected = true;
    this.currentTrackId = trackId;
    this.step = 0;
    this.persistPrefs();
    if (autoPlay || this.playing) {
      this.play();
    } else {
      this.emit();
    }
  }

  nextTrack() {
    if (!this.tracks.length) return;
    const realTracks = this.tracks.filter((t) => t.isRemotePreview || t.isCustom);
    const pool = realTracks.length > 0 ? realTracks : this.tracks;
    if (this.shuffle && pool.length > 1) {
      const candidates = pool.filter((t) => t.id !== this.currentTrackId);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      this.selectTrack(pick.id, true);
      return;
    }
    const idx = pool.findIndex((t) => t.id === this.currentTrackId);
    const next = pool[(idx + 1) % pool.length];
    this.selectTrack(next.id, true);
  }

  prevTrack() {
    if (!this.tracks.length) return;
    if (this.audioEl && this.audioEl.currentTime > 3) {
      this.audioEl.currentTime = 0;
      this.emitProgress();
      return;
    }
    while (this.history.length > 0) {
      const prevId = this.history.pop();
      if (prevId && this.tracks.some((t) => t.id === prevId)) {
        this.userManuallySelected = true;
        this.currentTrackId = prevId;
        this.step = 0;
        this.persistPrefs();
        this.play();
        return;
      }
    }
    const realTracks = this.tracks.filter((t) => t.isRemotePreview || t.isCustom);
    const pool = realTracks.length > 0 ? realTracks : this.tracks;
    const idx = pool.findIndex((t) => t.id === this.currentTrackId);
    const prev = pool[(idx - 1 + pool.length) % pool.length];
    this.selectTrack(prev.id, true);
  }

  loadCustomFile(file: File) {
    const url = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 32) || 'Custom Track';
    const customTrack: MusicTrack = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      artist: 'Local File',
      vibe: 'Full Audio',
      bpm: 0,
      swing: 0,
      accent: '#22c55e',
      isCustom: true,
      audioUrl: url,
    };
    this.addAndPlayTrack(customTrack);
  }

  private playHtmlAudio(url: string, loop: boolean) {
    const el = this.ensureAudioEl();
    this.clearFade();
    el.loop = loop;
    el.volume = this.targetHtmlVolume();
    const srcChanged = el.src !== url;
    if (srcChanged) {
      el.pause();
      el.src = url;
    }
    const wasPlaying = this.playing;
    this.playing = true;
    el.play()
      .then(() => {
        if (this.awaitingGesture) {
          this.awaitingGesture = false;
          this.emit();
        }
      })
      .catch(() => {
        if (!this.awaitingGesture) {
          this.awaitingGesture = true;
          this.emit();
        }
      });
    if (!wasPlaying || srcChanged) {
      this.emit();
    }
  }

  private stopHtmlAudio() {
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  private stopSynth() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.delayGain && this.ctx) {
      this.delayGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  private schedulerTick() {
    if (!this.ctx || !this.playing || this.ctx.state !== 'running') return;
    if (this.muted || !this.enabled || this.volume <= 0 || this.masterVolume <= 0) return;
    const track = this.getCurrentTrack();
    if (track.isCustom || track.isRemotePreview) return;
    const pat = PATTERNS[track.id] || PATTERNS['daydream-static'];
    const baseStepDur = 60 / track.bpm / 4;
    const now = this.ctx.currentTime;

    if (this.nextStepTime < now - 0.12) {
      this.nextStepTime = now + 0.03;
    }

    let scheduled = 0;
    while (this.nextStepTime < now + 0.18 && scheduled < 2) {
      const s = this.step % 32;
      const section = Math.floor(this.step / 32) % 4;
      const swingOffset = s % 2 === 1 ? baseStepDur * track.swing : 0;
      this.triggerStep(s, section, this.nextStepTime + swingOffset, baseStepDur, pat);
      this.nextStepTime += baseStepDur;
      this.step = (this.step + 1) % 128;
      scheduled++;
    }
  }

  private triggerStep(s: number, section: number, time: number, stepDur: number, pat: PatternStepData) {
    if (!this.ctx || !this.dryGain) return;
    const isIntro = section === 0;
    const isBridge = section === 2;
    const isPeak = section === 3;
    if (pat.kick[s] && (!isBridge || s % 8 === 0)) this.playKick(time);
    if (pat.snare[s] && !isIntro) this.playSnare(time);
    if (pat.hat[s]) this.playHat(time, Boolean(pat.openHat[s]) || (isPeak && s % 4 === 2));
    if (pat.cowbell && pat.cowbell[s] && !isIntro) this.playCowbell(time);
    const bassNote = pat.bass[s];
    if (bassNote !== null) {
      this.playBass(time, bassNote + (isBridge ? -5 : 0), stepDur * 1.8, pat.bassWave);
    }
    const chord = pat.chords[s];
    if (chord) this.playChord(time, chord, stepDur * (isBridge ? 6.0 : 4.2), pat.chordWave);
    const leadNote = pat.lead[s];
    if (leadNote !== null && (!isIntro || s % 4 === 0)) {
      this.playLead(time, leadNote + (isPeak ? 12 : 0), stepDur * 2.0, pat.leadWave);
    }
  }

  private playKick(time: number) {
    if (!this.ctx || !this.dryGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.dryGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playSnare(time: number) {
    if (!this.ctx || !this.snareFilter || !this.dryGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.38, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    noise.connect(nGain);
    nGain.connect(this.snareFilter);
    noise.onended = () => {
      noise.disconnect();
      nGain.disconnect();
    };
    noise.start(time);
    noise.stop(time + 0.17);

    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(110, time + 0.08);
    bGain.gain.setValueAtTime(0.28, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    body.connect(bGain);
    bGain.connect(this.dryGain);
    body.onended = () => {
      body.disconnect();
      bGain.disconnect();
    };
    body.start(time);
    body.stop(time + 0.1);
  }

  private playHat(time: number, open: boolean) {
    if (!this.ctx || !this.hatFilter || !this.openHatFilter || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const gain = this.ctx.createGain();
    const dur = open ? 0.16 : 0.04;
    gain.gain.setValueAtTime(open ? 0.16 : 0.1, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    noise.connect(gain);
    gain.connect(open ? this.openHatFilter : this.hatFilter);
    noise.onended = () => {
      noise.disconnect();
      gain.disconnect();
    };
    noise.start(time);
    noise.stop(time + dur + 0.015);
  }

  private playCowbell(time: number) {
    if (!this.ctx || !this.cowbellFilter) return;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    gain.connect(this.cowbellFilter);
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(560, time);
    osc1.connect(gain);
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(845, time);
    osc2.connect(gain);
    osc2.onended = () => {
      osc1.disconnect();
      osc2.disconnect();
      gain.disconnect();
    };
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.16);
    osc2.stop(time + 0.16);
  }

  private playBass(time: number, midi: number, dur: number, wave: OscillatorType) {
    if (!this.ctx || !this.bassFilter) return;
    const osc = this.ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(midiToHz(midi), time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.38, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.bassFilter);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playChord(time: number, notes: number[], dur: number, wave: OscillatorType) {
    if (!this.ctx || !this.chordFilter) return;
    const gain = this.ctx.createGain();
    const peak = 0.15 / Math.max(1, notes.length * 0.5);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    gain.connect(this.chordFilter);
    const limited = notes.slice(0, 3);
    limited.forEach((midi, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(midiToHz(midi), time);
      osc.detune.value = (i % 2 === 0 ? -1 : 1) * 6;
      osc.connect(gain);
      if (i === limited.length - 1) {
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      } else {
        osc.onended = () => {
          osc.disconnect();
        };
      }
      osc.start(time);
      osc.stop(time + dur + 0.04);
    });
  }

  private playLead(time: number, midi: number, dur: number, wave: OscillatorType) {
    if (!this.ctx || !this.leadFilter) return;
    const osc = this.ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(midiToHz(midi), time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.leadFilter);
    if (this.delayNode) gain.connect(this.delayNode);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }
}

export const musicEngine = new MusicEngine();
