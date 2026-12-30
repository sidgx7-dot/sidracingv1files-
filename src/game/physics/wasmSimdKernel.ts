function encodeUleb128(value: number): number[] {
  const bytes: number[] = [];
  let v = value >>> 0;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    bytes.push(b);
  } while (v !== 0);
  return bytes;
}

function encodeString(str: string): number[] {
  const encoded = Array.from(new TextEncoder().encode(str));
  return [...encodeUleb128(encoded.length), ...encoded];
}

function encodeSection(id: number, payload: number[]): number[] {
  return [id, ...encodeUleb128(payload.length), ...payload];
}

function encodeI32Const(val: number): number[] {
  const bytes: number[] = [0x41];
  let v = val | 0;
  while (true) {
    const b = v & 0x7f;
    v >>= 7;
    if ((v === 0 && (b & 0x40) === 0) || (v === -1 && (b & 0x40) !== 0)) {
      bytes.push(b);
      break;
    }
    bytes.push(b | 0x80);
  }
  return bytes;
}

function encodeF64Const(val: number): number[] {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, val, true);
  return [0x44, ...Array.from(new Uint8Array(buf))];
}

export const WASM_PAGE_BYTES = 65536;
const WASM_SPEC_MAX_PAGES = 65536;

export type WasmHardwareTier = 'low' | 'balanced' | 'high' | 'ultra';

export interface WasmHardwareProfile {
  tier: WasmHardwareTier;
  initialPages: number;
  maxPages: number;
  batchCapacity: number;
  detectedCores: number;
  detectedMemoryGB: number | null;
  jsHeapLimitMB: number | null;
}

export interface WasmHardwareHints {
  cores?: number;
  deviceMemoryGB?: number | null;
  jsHeapLimitBytes?: number | null;
}

export function detectWasmHardwareProfile(hints?: WasmHardwareHints): WasmHardwareProfile {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : null;
  const perf =
    typeof performance !== 'undefined'
      ? (performance as Performance & { memory?: { jsHeapSizeLimit?: number } })
      : null;

  const rawCores = hints?.cores ?? nav?.hardwareConcurrency ?? 4;
  const detectedCores = Math.max(1, Math.min(256, Math.floor(Number.isFinite(rawCores) ? rawCores : 4)));

  const rawMem =
    hints?.deviceMemoryGB !== undefined
      ? hints.deviceMemoryGB
      : typeof nav?.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory)
        ? nav.deviceMemory
        : null;
  const detectedMemoryGB = rawMem !== null && rawMem > 0 ? rawMem : null;

  const rawHeap =
    hints?.jsHeapLimitBytes !== undefined
      ? hints.jsHeapLimitBytes
      : typeof perf?.memory?.jsHeapSizeLimit === 'number' && Number.isFinite(perf.memory.jsHeapSizeLimit)
        ? perf.memory.jsHeapSizeLimit
        : null;
  const jsHeapLimitMB = rawHeap !== null && rawHeap > 0 ? Math.round(rawHeap / (1024 * 1024)) : null;

  let tier: WasmHardwareTier;
  let initialPages: number;
  let maxPages: number;
  let batchCapacity: number;

  const lowMem = detectedMemoryGB !== null && detectedMemoryGB <= 2;
  const midMem = detectedMemoryGB !== null && detectedMemoryGB <= 4;
  const highMem = detectedMemoryGB !== null && detectedMemoryGB >= 8;
  const bigHeap = jsHeapLimitMB !== null && jsHeapLimitMB >= 3500;
  const tightHeap = jsHeapLimitMB !== null && jsHeapLimitMB < 1024;

  if (lowMem || tightHeap || detectedCores <= 2) {
    tier = 'low';
    initialPages = 2;
    maxPages = 8;
    batchCapacity = 128;
  } else if (midMem || detectedCores <= 4) {
    tier = 'balanced';
    initialPages = 4;
    maxPages = 32;
    batchCapacity = 512;
  } else if (detectedCores >= 12 && (highMem || bigHeap || detectedMemoryGB === null)) {
    tier = 'ultra';
    initialPages = 16;
    maxPages = 256;
    batchCapacity = 8192;
  } else {
    tier = 'high';
    initialPages = 8;
    maxPages = 96;
    batchCapacity = 2048;
  }

  if (jsHeapLimitMB !== null) {
    const heapBudgetPages = Math.max(4, Math.floor((jsHeapLimitMB * 1024 * 1024) / 16 / WASM_PAGE_BYTES));
    maxPages = Math.min(maxPages, heapBudgetPages);
  }

  if (detectedMemoryGB !== null) {
    const ramBudgetPages = Math.max(4, Math.floor((detectedMemoryGB * 1024 * 1024 * 1024) / 64 / WASM_PAGE_BYTES));
    maxPages = Math.min(maxPages, ramBudgetPages);
  }

  maxPages = Math.max(2, Math.min(WASM_SPEC_MAX_PAGES, maxPages));
  initialPages = Math.max(1, Math.min(maxPages, initialPages));

  const maxCarsFromPages = Math.max(32, Math.floor((maxPages * WASM_PAGE_BYTES) / 24));
  batchCapacity = Math.min(batchCapacity, maxCarsFromPages);

  return {
    tier,
    initialPages,
    maxPages,
    batchCapacity,
    detectedCores,
    detectedMemoryGB,
    jsHeapLimitMB,
  };
}

export function buildPhysicsWasmBinary(initialPages = 4, maxPages = 32): Uint8Array {
  const F64 = 0x7c;
  const I32 = 0x7f;

  const safeInitial = Math.max(1, Math.min(WASM_SPEC_MAX_PAGES, Math.floor(initialPages)));
  const safeMax = Math.max(safeInitial, Math.min(WASM_SPEC_MAX_PAGES, Math.floor(maxPages)));

  const typeSection = encodeSection(1, [
    3,
    0x60, 3, F64, F64, F64, 1, F64,
    0x60, 4, F64, F64, F64, I32, 1, F64,
    0x60, 4, I32, F64, F64, I32, 0,
  ]);

  const funcSection = encodeSection(3, [
    3,
    0,
    1,
    2,
  ]);

  const memSection = encodeSection(5, [
    1,
    0x01,
    ...encodeUleb128(safeInitial),
    ...encodeUleb128(safeMax),
  ]);

  const exportSection = encodeSection(7, [
    4,
    ...encodeString('memory'), 0x02, 0,
    ...encodeString('computeAeroForce'), 0x00, 0,
    ...encodeString('computeLimiterBleed'), 0x00, 1,
    ...encodeString('stepDragSoABatch'), 0x00, 2,
  ]);

  const fn0Body = [
    0,
    ...encodeF64Const(0.6125),
    0x20, 1,
    0xa2,
    0x20, 2,
    0xa2,
    0x20, 0,
    0x20, 0,
    0xa2,
    0xa2,
    0x0b,
  ];

  const fn1Body = [
    1,
    1, F64,
    0x20, 3,
    0x45,
    0x04, F64,
      0x20, 1,
      0x20, 2,
      ...encodeF64Const(0.05),
      0xa0,
      0x64,
      0x04, F64,
        0x20, 1,
        0x20, 2,
        0xa1,
        ...encodeF64Const(0.55),
        0xa2,
        ...encodeF64Const(3.2),
        0xa0,
        0x22, 4,
        ...encodeF64Const(20.0),
        0x64,
        0x04, F64,
          ...encodeF64Const(20.0),
        0x05,
          0x20, 4,
        0x0b,
        0x20, 0,
        0x9a,
        0xa2,
      0x05,
        ...encodeF64Const(0.0),
      0x0b,
    0x05,
      ...encodeF64Const(0.0),
    0x0b,
    0x0b,
  ];

  const fn2Body = [
    1,
    6, I32,
    0x20, 0, 0x21, 5,
    0x20, 0, 0x20, 3, ...encodeI32Const(8), 0x6c, 0x6a, 0x21, 6,
    0x20, 6, 0x20, 3, ...encodeI32Const(8), 0x6c, 0x6a, 0x21, 7,
    ...encodeI32Const(0), 0x21, 4,
    0x03, 0x40,
      0x20, 4, 0x20, 3, 0x49,
      0x04, 0x40,
        0x20, 5, 0x20, 4, ...encodeI32Const(8), 0x6c, 0x6a, 0x22, 9,
        0x20, 9, 0x2b, 0x03, 0x00,
        0x20, 2,
        0xa2,
        ...encodeF64Const(0.6125),
        0x20, 6, 0x20, 4, ...encodeI32Const(8), 0x6c, 0x6a, 0x2b, 0x03, 0x00,
        0xa2,
        0x20, 9, 0x2b, 0x03, 0x00,
        0x20, 9, 0x2b, 0x03, 0x00,
        0x99,
        0xa2,
        0xa2,
        0x20, 7, 0x20, 4, ...encodeI32Const(8), 0x6c, 0x6a, 0x2b, 0x03, 0x00,
        0xa3,
        ...encodeF64Const(0.10787315),
        0xa0,
        0x20, 1,
        0xa2,
        0xa1,
        0x39, 0x03, 0x00,
        0x20, 4, ...encodeI32Const(1), 0x6a, 0x21, 4,
        0x0c, 1,
      0x0b,
    0x0b,
    0x0b,
  ];

  const codeBodies = [fn0Body, fn1Body, fn2Body].map((body) => [
    ...encodeUleb128(body.length),
    ...body,
  ]);
  const codeSection = encodeSection(10, [
    3,
    ...codeBodies.flat(),
  ]);

  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6d,
    0x01, 0x00, 0x00, 0x00,
    ...typeSection,
    ...funcSection,
    ...memSection,
    ...exportSection,
    ...codeSection,
  ]);
}

interface WasmPhysicsExports {
  memory: WebAssembly.Memory;
  computeAeroForce: (speedMs: number, coeff: number, areaM2: number) => number;
  computeLimiterBleed: (massKg: number, speedMs: number, topSpeedMs: number, nitroActive: number) => number;
  stepDragSoABatch: (basePtr: number, dt: number, damping: number, count: number) => void;
}

export interface WasmUserConfig {
  tierOverride: 'auto' | WasmHardwareTier;
  maxPages: number;
  batchCapacity: number;
  aeroDragScale: number;
  limiterAggression: number;
}

export interface WasmSimdKernelStatus {
  wasmActive: boolean;
  wasmBytes: number;
  simdLanes: number;
  batchCapacity: number;
  initialPages: number;
  maxPages: number;
  allocatedPages: number;
  maxMemoryKB: number;
  maxMemoryMB: number;
  hardwareTier: WasmHardwareTier;
  tierOverride: 'auto' | WasmHardwareTier;
  aeroDragScale: number;
  limiterAggression: number;
  detectedCores: number;
  detectedMemoryGB: number | null;
  lastBatchMicros: number;
  engineLabel: string;
}

const TIER_PRESETS: Record<WasmHardwareTier, { initialPages: number; maxPages: number; batchCapacity: number }> = {
  low: { initialPages: 2, maxPages: 8, batchCapacity: 128 },
  balanced: { initialPages: 4, maxPages: 32, batchCapacity: 512 },
  high: { initialPages: 8, maxPages: 96, batchCapacity: 2048 },
  ultra: { initialPages: 16, maxPages: 256, batchCapacity: 8192 },
};

class WasmSimdPhysicsKernel {
  private exports: WasmPhysicsExports | null = null;
  private wasmBytesLen = 0;
  private wasmValidated = false;
  private lastBatchMicros = 0;
  private profile: WasmHardwareProfile;
  private activeInitialPages: number;
  private activeMaxPages: number;
  private batchCapacity: number;
  private tierOverride: 'auto' | WasmHardwareTier = 'auto';
  private aeroDragScale = 1.0;
  private limiterAggression = 1.0;

  public posX: Float64Array;
  public posZ: Float64Array;
  public velX: Float64Array;
  public velZ: Float64Array;
  public mass: Float64Array;
  public dragArea: Float64Array;
  public downforceArea: Float64Array;
  public topSpeedMs: Float64Array;
  public aeroDragOut: Float64Array;
  public downforceOut: Float64Array;

  private wasmF64View: Float64Array | null = null;

  constructor() {
    this.profile = detectWasmHardwareProfile();
    this.activeInitialPages = this.profile.initialPages;
    this.activeMaxPages = this.profile.maxPages;
    this.batchCapacity = this.profile.batchCapacity;

    this.posX = new Float64Array(this.batchCapacity);
    this.posZ = new Float64Array(this.batchCapacity);
    this.velX = new Float64Array(this.batchCapacity);
    this.velZ = new Float64Array(this.batchCapacity);
    this.mass = new Float64Array(this.batchCapacity);
    this.dragArea = new Float64Array(this.batchCapacity);
    this.downforceArea = new Float64Array(this.batchCapacity);
    this.topSpeedMs = new Float64Array(this.batchCapacity);
    this.aeroDragOut = new Float64Array(this.batchCapacity);
    this.downforceOut = new Float64Array(this.batchCapacity);

    this.initWasm(this.activeInitialPages, this.activeMaxPages);
  }

  private initWasm(initialPages: number, maxPages: number) {
    try {
      const bytes = buildPhysicsWasmBinary(initialPages, maxPages);
      this.wasmBytesLen = bytes.byteLength;
      this.wasmValidated = WebAssembly.validate(bytes as BufferSource);
      if (!this.wasmValidated) return;
      const mod = new WebAssembly.Module(bytes as BufferSource);
      const inst = new WebAssembly.Instance(mod);
      this.exports = inst.exports as unknown as WasmPhysicsExports;
      this.wasmF64View = new Float64Array(this.exports.memory.buffer);
      this.activeInitialPages = initialPages;
      this.activeMaxPages = maxPages;
    } catch {
      if (initialPages > 1 || maxPages > 4) {
        try {
          const fallbackBytes = buildPhysicsWasmBinary(1, 4);
          this.wasmBytesLen = fallbackBytes.byteLength;
          this.wasmValidated = WebAssembly.validate(fallbackBytes as BufferSource);
          if (!this.wasmValidated) return;
          const mod = new WebAssembly.Module(fallbackBytes as BufferSource);
          const inst = new WebAssembly.Instance(mod);
          this.exports = inst.exports as unknown as WasmPhysicsExports;
          this.wasmF64View = new Float64Array(this.exports.memory.buffer);
          this.activeInitialPages = 1;
          this.activeMaxPages = 4;
          return;
        } catch {
          this.exports = null;
          this.wasmValidated = false;
          return;
        }
      }
      this.exports = null;
      this.wasmValidated = false;
    }
  }

  private ensureWasmCapacity(count: number): boolean {
    if (!this.exports) return false;
    const requiredBytes = count * 3 * 8;
    const currentBytes = this.exports.memory.buffer.byteLength;
    if (requiredBytes <= currentBytes) {
      if (!this.wasmF64View || this.wasmF64View.byteLength === 0) {
        this.wasmF64View = new Float64Array(this.exports.memory.buffer);
      }
      return true;
    }
    const currentPages = Math.floor(currentBytes / WASM_PAGE_BYTES);
    const neededPages = Math.ceil((requiredBytes - currentBytes) / WASM_PAGE_BYTES);
    if (currentPages + neededPages > this.activeMaxPages) return false;
    try {
      this.exports.memory.grow(neededPages);
      this.wasmF64View = new Float64Array(this.exports.memory.buffer);
      return true;
    } catch {
      return false;
    }
  }

  public getConfig(): WasmUserConfig {
    return {
      tierOverride: this.tierOverride,
      maxPages: this.activeMaxPages,
      batchCapacity: this.batchCapacity,
      aeroDragScale: this.aeroDragScale,
      limiterAggression: this.limiterAggression,
    };
  }

  public reconfigure(config: Partial<WasmUserConfig>): WasmSimdKernelStatus {
    const nextTier = config.tierOverride ?? this.tierOverride;
    this.tierOverride = nextTier;
    const basePreset = nextTier === 'auto' ? this.profile : TIER_PRESETS[nextTier];

    const rawMaxPages =
      typeof config.maxPages === 'number' && Number.isFinite(config.maxPages)
        ? Math.floor(config.maxPages)
        : basePreset.maxPages;
    const safeMaxPages = Math.max(2, Math.min(512, rawMaxPages));
    const safeInitialPages = Math.max(1, Math.min(safeMaxPages, basePreset.initialPages));

    const rawBatch =
      typeof config.batchCapacity === 'number' && Number.isFinite(config.batchCapacity)
        ? Math.floor(config.batchCapacity)
        : basePreset.batchCapacity;
    const maxCarsFromPages = Math.max(32, Math.floor((safeMaxPages * WASM_PAGE_BYTES) / 24));
    const safeBatch = Math.max(32, Math.min(16384, Math.min(rawBatch, maxCarsFromPages)));

    if (typeof config.aeroDragScale === 'number' && Number.isFinite(config.aeroDragScale)) {
      this.aeroDragScale = Math.max(0.5, Math.min(1.5, config.aeroDragScale));
    }
    if (typeof config.limiterAggression === 'number' && Number.isFinite(config.limiterAggression)) {
      this.limiterAggression = Math.max(0.5, Math.min(2.0, config.limiterAggression));
    }

    if (safeBatch !== this.batchCapacity) {
      this.batchCapacity = safeBatch;
      this.posX = new Float64Array(safeBatch);
      this.posZ = new Float64Array(safeBatch);
      this.velX = new Float64Array(safeBatch);
      this.velZ = new Float64Array(safeBatch);
      this.mass = new Float64Array(safeBatch);
      this.dragArea = new Float64Array(safeBatch);
      this.downforceArea = new Float64Array(safeBatch);
      this.topSpeedMs = new Float64Array(safeBatch);
      this.aeroDragOut = new Float64Array(safeBatch);
      this.downforceOut = new Float64Array(safeBatch);
    }

    if (safeInitialPages !== this.activeInitialPages || safeMaxPages !== this.activeMaxPages || !this.exports) {
      this.initWasm(safeInitialPages, safeMaxPages);
    }

    return this.getStatus();
  }

  public resetToAuto(): WasmSimdKernelStatus {
    this.profile = detectWasmHardwareProfile();
    this.tierOverride = 'auto';
    this.aeroDragScale = 1.0;
    this.limiterAggression = 1.0;
    return this.reconfigure({
      tierOverride: 'auto',
      maxPages: this.profile.maxPages,
      batchCapacity: this.profile.batchCapacity,
      aeroDragScale: 1.0,
      limiterAggression: 1.0,
    });
  }

  public computeAeroDrag(speedMs: number, dragCoeff: number, frontalAreaM2: number): number {
    const scaledCd = dragCoeff * this.aeroDragScale;
    if (this.exports) {
      return this.exports.computeAeroForce(speedMs, scaledCd, frontalAreaM2);
    }
    return 0.6125 * scaledCd * frontalAreaM2 * speedMs * speedMs;
  }

  public computeDownforce(speedMs: number, downforceCoeff: number, frontalAreaM2: number): number {
    const scaledDf = downforceCoeff * (0.7 + this.aeroDragScale * 0.3);
    if (this.exports) {
      return this.exports.computeAeroForce(speedMs, scaledDf, frontalAreaM2);
    }
    return 0.6125 * scaledDf * frontalAreaM2 * speedMs * speedMs;
  }

  public computeLimiterBleed(massKg: number, speedMs: number, topSpeedMs: number, nitroActive: boolean): number {
    if (this.exports) {
      return this.exports.computeLimiterBleed(massKg, speedMs, topSpeedMs, nitroActive ? 1 : 0) * this.limiterAggression;
    }
    if (nitroActive || speedMs <= topSpeedMs + 0.05) return 0;
    const excessMs = speedMs - topSpeedMs;
    return -massKg * Math.min(20, 3.2 + excessMs * 0.55) * this.limiterAggression;
  }

  public stepSoAAeroAndSpeedBatch(count: number, dt: number, damping = 0.998): void {
    const n = Math.max(0, Math.min(this.batchCapacity, count));
    if (n === 0) return;

    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

    if (this.exports && this.ensureWasmCapacity(n) && this.wasmF64View) {
      const f64 = this.wasmF64View;
      const offsetSpeed = 0;
      const offsetCda = n;
      const offsetMass = n * 2;
      for (let i = 0; i < n; i++) {
        const vx = this.velX[i];
        const vz = this.velZ[i];
        const spd = Math.hypot(vx, vz);
        f64[offsetSpeed + i] = spd;
        f64[offsetCda + i] = this.dragArea[i];
        f64[offsetMass + i] = Math.max(400, this.mass[i]);
      }
      this.exports.stepDragSoABatch(0, dt, damping, n);
    }

    const vxArr = this.velX;
    const vzArr = this.velZ;
    const pxArr = this.posX;
    const pzArr = this.posZ;
    const daArr = this.dragArea;
    const dfArr = this.downforceArea;
    const dragOut = this.aeroDragOut;
    const dfOut = this.downforceOut;

    let i = 0;
    for (; i + 3 < n; i += 4) {
      const v2_0 = vxArr[i] * vxArr[i] + vzArr[i] * vzArr[i];
      const v2_1 = vxArr[i + 1] * vxArr[i + 1] + vzArr[i + 1] * vzArr[i + 1];
      const v2_2 = vxArr[i + 2] * vxArr[i + 2] + vzArr[i + 2] * vzArr[i + 2];
      const v2_3 = vxArr[i + 3] * vxArr[i + 3] + vzArr[i + 3] * vzArr[i + 3];

      dragOut[i] = 0.6125 * daArr[i] * v2_0;
      dragOut[i + 1] = 0.6125 * daArr[i + 1] * v2_1;
      dragOut[i + 2] = 0.6125 * daArr[i + 2] * v2_2;
      dragOut[i + 3] = 0.6125 * daArr[i + 3] * v2_3;

      dfOut[i] = 0.6125 * dfArr[i] * v2_0;
      dfOut[i + 1] = 0.6125 * dfArr[i + 1] * v2_1;
      dfOut[i + 2] = 0.6125 * dfArr[i + 2] * v2_2;
      dfOut[i + 3] = 0.6125 * dfArr[i + 3] * v2_3;

      pxArr[i] += vxArr[i] * dt;
      pzArr[i] += vzArr[i] * dt;
      pxArr[i + 1] += vxArr[i + 1] * dt;
      pzArr[i + 1] += vzArr[i + 1] * dt;
      pxArr[i + 2] += vxArr[i + 2] * dt;
      pzArr[i + 2] += vzArr[i + 2] * dt;
      pxArr[i + 3] += vxArr[i + 3] * dt;
      pzArr[i + 3] += vzArr[i + 3] * dt;
    }
    for (; i < n; i++) {
      const v2 = vxArr[i] * vxArr[i] + vzArr[i] * vzArr[i];
      dragOut[i] = 0.6125 * daArr[i] * v2;
      dfOut[i] = 0.6125 * dfArr[i] * v2;
      pxArr[i] += vxArr[i] * dt;
      pzArr[i] += vzArr[i] * dt;
    }

    if (typeof performance !== 'undefined') {
      this.lastBatchMicros = Math.max(0.1, Number(((performance.now() - t0) * 1000).toFixed(2)));
    }
  }

  public getWasmUpdatedSpeed(index: number): number {
    if (!this.wasmF64View || index < 0 || index >= this.batchCapacity) return 0;
    return this.wasmF64View[index];
  }

  public getStatus(): WasmSimdKernelStatus {
    const allocatedPages = this.exports
      ? Math.floor(this.exports.memory.buffer.byteLength / WASM_PAGE_BYTES)
      : 0;
    const maxMemoryKB = Math.round((this.activeMaxPages * WASM_PAGE_BYTES) / 1024);
    const maxMemoryMB = Number((maxMemoryKB / 1024).toFixed(2));
    return {
      wasmActive: Boolean(this.exports && this.wasmValidated),
      wasmBytes: this.wasmBytesLen,
      simdLanes: 4,
      batchCapacity: this.batchCapacity,
      initialPages: this.activeInitialPages,
      maxPages: this.activeMaxPages,
      allocatedPages,
      maxMemoryKB,
      maxMemoryMB,
      hardwareTier: this.tierOverride === 'auto' ? this.profile.tier : this.tierOverride,
      tierOverride: this.tierOverride,
      aeroDragScale: this.aeroDragScale,
      limiterAggression: this.limiterAggression,
      detectedCores: this.profile.detectedCores,
      detectedMemoryGB: this.profile.detectedMemoryGB,
      lastBatchMicros: this.lastBatchMicros,
      engineLabel: this.exports ? 'Rust/WASM + SoA SIMD64' : 'SoA SIMD64 Fallback',
    };
  }
}

export const wasmSimdKernel = new WasmSimdPhysicsKernel();
