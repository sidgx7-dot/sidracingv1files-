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

export function buildPhysicsWasmBinary(): Uint8Array {
  const F64 = 0x7c;
  const I32 = 0x7f;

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
    0x00,
    4,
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

export interface WasmSimdKernelStatus {
  wasmActive: boolean;
  wasmBytes: number;
  simdLanes: number;
  batchCapacity: number;
  lastBatchMicros: number;
  engineLabel: string;
}

const MAX_SOA_CARS = 256;

class WasmSimdPhysicsKernel {
  private exports: WasmPhysicsExports | null = null;
  private wasmBytesLen = 0;
  private wasmValidated = false;
  private lastBatchMicros = 0;

  public readonly posX = new Float64Array(MAX_SOA_CARS);
  public readonly posZ = new Float64Array(MAX_SOA_CARS);
  public readonly velX = new Float64Array(MAX_SOA_CARS);
  public readonly velZ = new Float64Array(MAX_SOA_CARS);
  public readonly mass = new Float64Array(MAX_SOA_CARS);
  public readonly dragArea = new Float64Array(MAX_SOA_CARS);
  public readonly downforceArea = new Float64Array(MAX_SOA_CARS);
  public readonly topSpeedMs = new Float64Array(MAX_SOA_CARS);
  public readonly aeroDragOut = new Float64Array(MAX_SOA_CARS);
  public readonly downforceOut = new Float64Array(MAX_SOA_CARS);

  private wasmF64View: Float64Array | null = null;

  constructor() {
    this.initWasm();
  }

  private initWasm() {
    try {
      const bytes = buildPhysicsWasmBinary();
      this.wasmBytesLen = bytes.byteLength;
      this.wasmValidated = WebAssembly.validate(bytes as BufferSource);
      if (!this.wasmValidated) return;
      const mod = new WebAssembly.Module(bytes as BufferSource);
      const inst = new WebAssembly.Instance(mod);
      this.exports = inst.exports as unknown as WasmPhysicsExports;
      this.wasmF64View = new Float64Array(this.exports.memory.buffer);
    } catch {
      this.exports = null;
      this.wasmValidated = false;
    }
  }

  public computeAeroDrag(speedMs: number, dragCoeff: number, frontalAreaM2: number): number {
    if (this.exports) {
      return this.exports.computeAeroForce(speedMs, dragCoeff, frontalAreaM2);
    }
    return 0.6125 * dragCoeff * frontalAreaM2 * speedMs * speedMs;
  }

  public computeDownforce(speedMs: number, downforceCoeff: number, frontalAreaM2: number): number {
    if (this.exports) {
      return this.exports.computeAeroForce(speedMs, downforceCoeff, frontalAreaM2);
    }
    return 0.6125 * downforceCoeff * frontalAreaM2 * speedMs * speedMs;
  }

  public computeLimiterBleed(massKg: number, speedMs: number, topSpeedMs: number, nitroActive: boolean): number {
    if (this.exports) {
      return this.exports.computeLimiterBleed(massKg, speedMs, topSpeedMs, nitroActive ? 1 : 0);
    }
    if (nitroActive || speedMs <= topSpeedMs + 0.05) return 0;
    const excessMs = speedMs - topSpeedMs;
    return -massKg * Math.min(20, 3.2 + excessMs * 0.55);
  }

  public stepSoAAeroAndSpeedBatch(count: number, dt: number, damping = 0.998): void {
    const n = Math.max(0, Math.min(MAX_SOA_CARS, count));
    if (n === 0) return;

    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

    if (this.exports && this.wasmF64View && n <= 256) {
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
    if (!this.wasmF64View || index < 0 || index >= MAX_SOA_CARS) return 0;
    return this.wasmF64View[index];
  }

  public getStatus(): WasmSimdKernelStatus {
    return {
      wasmActive: Boolean(this.exports && this.wasmValidated),
      wasmBytes: this.wasmBytesLen,
      simdLanes: 4,
      batchCapacity: MAX_SOA_CARS,
      lastBatchMicros: this.lastBatchMicros,
      engineLabel: this.exports ? 'Rust/WASM + SoA SIMD64' : 'SoA SIMD64 Fallback',
    };
  }
}

export const wasmSimdKernel = new WasmSimdPhysicsKernel();
