import test from 'node:test';
import assert from 'node:assert/strict';
import { CAR_ROSTER } from './carSpecs';
import { TRACK_ROSTER } from '../models/trackGenerator';
import {
  createInitialVehicleState,
  stepVehiclePhysics,
  NITRO_RECHARGE_UNLOCK_PERCENT,
  VehicleInputs,
  AssistSettings,
} from './vehiclePhysics';
import * as THREE from 'three';
import {
  wasmSimdKernel,
  detectWasmHardwareProfile,
  buildPhysicsWasmBinary,
} from './wasmSimdKernel';
import {
  computeLoopSignedArea,
  getOutwardNormal,
  isOutsideTrackSafe,
  isBuildingOutsideTrackSafe,
  findSafeOuterPosition,
  findSafeOuterBuildingPosition,
} from '../models/gtaSceneryBuilder';

test('Initial vehicle state initializes with zero speed and idle RPM', () => {
  const spec = CAR_ROSTER[0];
  const state = createInitialVehicleState(spec);

  assert.equal(state.speedTrueMs, 0);
  assert.equal(state.speedKmh, 0);
  assert.equal(state.speedMph, 0);
  assert.equal(state.rpm, spec.idleRpm);
  assert.equal(state.currentGear, 1);
  assert.equal(state.wheels.length, 4);
});

test('Speed conversion exactly matches physical SI conversion constants', () => {
  const spec = CAR_ROSTER[0];
  const state = createInitialVehicleState(spec);

  state.velZ = -25;
  const defaultAssists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };
  const zeroInputs: VehicleInputs = {
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  const next = stepVehiclePhysics(state, zeroInputs, spec, defaultAssists, 0.016);

  assert.ok(Math.abs(next.speedKmh - next.speedTrueMs * 3.6) < 0.0001);
  assert.ok(Math.abs(next.speedMph - next.speedTrueMs * 2.236936) < 0.0001);
});

test('Vehicle accelerates under throttle and traverses distance', () => {
  const spec = CAR_ROSTER[0];
  let state = createInitialVehicleState(spec);
  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };
  const fullThrottleInputs: VehicleInputs = {
    throttle: 1.0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  for (let i = 0; i < 60; i++) {
    state = stepVehiclePhysics(state, fullThrottleInputs, spec, assists, 0.016);
  }

  assert.ok(state.speedTrueMs > 5.0, `Expected speed > 5 m/s, got ${state.speedTrueMs}`);
  assert.ok(state.speedKmh > 18.0, `Expected speed > 18 km/h, got ${state.speedKmh}`);
  assert.ok(state.rpm > spec.idleRpm, `Expected RPM > idle RPM`);
  assert.ok(state.posZ < 0, `Expected vehicle to travel forward (-Z direction)`);
});

test('Brakes decelerate vehicle and shift weight forward (negative pitch)', () => {
  const spec = CAR_ROSTER[0];
  let state = createInitialVehicleState(spec);
  state.velZ = -30;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };
  const brakeInputs: VehicleInputs = {
    throttle: 0,
    brake: 1.0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  state = stepVehiclePhysics(state, brakeInputs, spec, assists, 0.05);

  assert.ok(state.accelLongMs2 < -2.0, 'Longitudinal acceleration when braking should be negative (decelerating)');
  assert.ok(Math.abs(state.gForceLong) > 0.5, 'Braking should register noticeable G-force');
  assert.ok(state.wheels[0].normalForceN > state.wheels[2].normalForceN, 'Front wheels should bear more normal load than rear wheels during braking');
});

test('Porsche 911 GT3 RS (992) generates greater downforce at 290 km/h than at 100 km/h', () => {
  const gt3rs = CAR_ROSTER.find(c => c.id === 'porsche-911-gt3-rs')!;
  let state100 = createInitialVehicleState(gt3rs);
  state100.velZ = -(100 / 3.6);

  let state290 = createInitialVehicleState(gt3rs);
  state290.velZ = -(290 / 3.6);

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };
  const zeroInputs: VehicleInputs = {
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  const next100 = stepVehiclePhysics(state100, zeroInputs, gt3rs, assists, 0.016);
  const next290 = stepVehiclePhysics(state290, zeroInputs, gt3rs, assists, 0.016);

  const totalLoad100 = next100.wheels.reduce((sum, w) => sum + w.normalForceN, 0);
  const totalLoad290 = next290.wheels.reduce((sum, w) => sum + w.normalForceN, 0);

  assert.ok(
    totalLoad290 > totalLoad100 * 1.3,
    `Aerodynamic downforce should increase tire normal load significantly at 290 km/h (got ${totalLoad290} vs ${totalLoad100})`
  );
});

test('Steering right turns heading and velocity toward positive X (right)', () => {
  const spec = CAR_ROSTER[0];
  let state = createInitialVehicleState(spec);
  state.velZ = -20;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  const steerRightInputs: VehicleInputs = {
    throttle: 0.5,
    brake: 0,
    steer: 1.0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  for (let i = 0; i < 20; i++) {
    state = stepVehiclePhysics(state, steerRightInputs, spec, assists, 0.016);
  }

  assert.ok(state.velX > 0.5, `Expected positive velX (rightward motion), got ${state.velX}`);
  assert.ok(state.posX > 0.05, `Expected positive posX (rightward displacement), got ${state.posX}`);
});

test('Nitro boost increases vehicle speed more than standard throttle', () => {
  const spec = CAR_ROSTER[0];
  let stateStd = createInitialVehicleState(spec);
  let stateNitro = createInitialVehicleState(spec);

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  const stdInputs: VehicleInputs = {
    throttle: 1.0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  const nitroInputs: VehicleInputs = {
    throttle: 1.0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: true,
    shiftUp: false,
    shiftDown: false,
  };

  for (let i = 0; i < 40; i++) {
    stateStd = stepVehiclePhysics(stateStd, stdInputs, spec, assists, 0.016);
    stateNitro = stepVehiclePhysics(stateNitro, nitroInputs, spec, assists, 0.016);
  }

  assert.ok(
    stateNitro.speedKmh > stateStd.speedKmh * 1.15,
    `Nitro speed (${stateNitro.speedKmh} km/h) should be at least 15% higher than standard throttle (${stateStd.speedKmh} km/h)`
  );
  assert.ok(stateNitro.nitroPercent < 100, 'Nitro should deplete while boosting');
  assert.equal(stateNitro.isBoosting, true, 'isBoosting flag should be true');
});

test('Steering left turns heading and velocity toward negative X (left) symmetrically', () => {
  const spec = CAR_ROSTER[0];
  let stateLeft = createInitialVehicleState(spec);
  let stateRight = createInitialVehicleState(spec);
  stateLeft.velZ = -35;
  stateRight.velZ = -35;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: false,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  const leftInputs: VehicleInputs = {
    throttle: 0.5,
    brake: 0,
    steer: -1.0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };
  const rightInputs: VehicleInputs = { ...leftInputs, steer: 1.0 };

  for (let i = 0; i < 20; i++) {
    stateLeft = stepVehiclePhysics(stateLeft, leftInputs, spec, assists, 0.016);
    stateRight = stepVehiclePhysics(stateRight, rightInputs, spec, assists, 0.016);
  }

  assert.ok(stateLeft.velX < -0.5, `Expected negative velX (leftward), got ${stateLeft.velX}`);
  assert.ok(stateLeft.steerAngleRad < 0, 'Left steerAngleRad should be negative');
  assert.ok(Math.abs(stateLeft.velX + stateRight.velX) < 0.05, 'Left/right steering should be symmetric');
});

test('Reverse steering flips yaw direction when moving backward', () => {
  const spec = CAR_ROSTER[0];
  let state = createInitialVehicleState(spec);
  state.currentGear = -1;
  state.velZ = 10;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  const reverseRight: VehicleInputs = {
    throttle: 0,
    brake: 0.6,
    steer: 1.0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  for (let i = 0; i < 15; i++) {
    state = stepVehiclePhysics(state, reverseRight, spec, assists, 0.016);
  }

  assert.ok(state.headingRad > 0, `Reversing while steering right should rotate heading positively, got ${state.headingRad}`);
});

test('CAR_ROSTER contains distinct unique real-world cars with no duplicate IDs, names, or fake trims', () => {
  assert.ok(CAR_ROSTER.length >= 300, `Expected at least 300 unique cars, got ${CAR_ROSTER.length}`);
  const idSet = new Set(CAR_ROSTER.map(c => c.id));
  assert.equal(idSet.size, CAR_ROSTER.length, `Expected ${CAR_ROSTER.length} unique IDs, got ${idSet.size}`);
  const nameSet = new Set(CAR_ROSTER.map(c => `${c.brand} ${c.name}`.toLowerCase()));
  assert.equal(nameSet.size, CAR_ROSTER.length, `Expected ${CAR_ROSTER.length} unique brand+name pairs, got ${nameSet.size}`);
  const syntheticPattern = /\b(MY2[0-9] Spec|S0\d{3}|Paddock Spec|Apex Telemetry|Atelier Bespoke|Le Mans Reserve|Daytona Package|Spa 24H Spec)\b/;
  for (const car of CAR_ROSTER) {
    assert.ok(!syntheticPattern.test(car.name), `Found synthetic trim suffix in ${car.brand} ${car.name}`);
  }
});

test('Rust/WASM + C-style SoA SIMD physics kernel compiles, validates, and matches SI aero math', () => {
  const status = wasmSimdKernel.getStatus();
  assert.equal(status.wasmActive, true, 'Expected WebAssembly module to compile and validate');
  assert.ok(status.wasmBytes > 200, 'Expected non-empty WebAssembly binary');
  assert.equal(status.simdLanes, 4);

  const wasmDrag = wasmSimdKernel.computeAeroDrag(80, 0.35, 2.0);
  const expectedDrag = 0.5 * 1.225 * 0.35 * 2.0 * 80 * 80;
  assert.ok(Math.abs(wasmDrag - expectedDrag) < 1e-6);

  wasmSimdKernel.velX[0] = 0;
  wasmSimdKernel.velZ[0] = -100;
  wasmSimdKernel.mass[0] = 1500;
  wasmSimdKernel.dragArea[0] = 0.7;
  wasmSimdKernel.downforceArea[0] = 1.2;
  wasmSimdKernel.stepSoAAeroAndSpeedBatch(4, 1 / 60, 0.998);
  assert.ok(wasmSimdKernel.getWasmUpdatedSpeed(0) < 100 && wasmSimdKernel.getWasmUpdatedSpeed(0) > 95);

  assert.ok(status.initialPages >= 1 && status.maxPages >= status.initialPages);
  assert.ok(status.batchCapacity >= 128);
  assert.ok(status.maxMemoryMB > 0);

  const lowProfile = detectWasmHardwareProfile({ cores: 2, deviceMemoryGB: 2, jsHeapLimitBytes: 512 * 1024 * 1024 });
  const balProfile = detectWasmHardwareProfile({ cores: 4, deviceMemoryGB: 4, jsHeapLimitBytes: 2048 * 1024 * 1024 });
  const highProfile = detectWasmHardwareProfile({ cores: 8, deviceMemoryGB: 8, jsHeapLimitBytes: 4096 * 1024 * 1024 });
  const ultraProfile = detectWasmHardwareProfile({ cores: 16, deviceMemoryGB: 8, jsHeapLimitBytes: 4096 * 1024 * 1024 });

  assert.equal(lowProfile.tier, 'low');
  assert.equal(balProfile.tier, 'balanced');
  assert.equal(highProfile.tier, 'high');
  assert.equal(ultraProfile.tier, 'ultra');
  assert.ok(lowProfile.maxPages < balProfile.maxPages);
  assert.ok(balProfile.maxPages < highProfile.maxPages);
  assert.ok(highProfile.maxPages <= ultraProfile.maxPages);
  assert.ok(lowProfile.batchCapacity < balProfile.batchCapacity);
  assert.ok(balProfile.batchCapacity < highProfile.batchCapacity);
  assert.ok(highProfile.batchCapacity < ultraProfile.batchCapacity);

  for (const p of [lowProfile, balProfile, highProfile, ultraProfile]) {
    const bin = buildPhysicsWasmBinary(p.initialPages, p.maxPages);
    assert.equal(WebAssembly.validate(bin as BufferSource), true);
  }
});

test('TRACK_ROSTER contains 100 unique global maps with no duplicate IDs or names', () => {
  assert.equal(TRACK_ROSTER.length, 100, `Expected exactly 100 tracks, got ${TRACK_ROSTER.length}`);
  const idSet = new Set(TRACK_ROSTER.map(t => t.id));
  assert.equal(idSet.size, 100, `Expected 100 unique track IDs, got ${idSet.size}`);
  const nameSet = new Set(TRACK_ROSTER.map(t => t.name.toLowerCase()));
  assert.equal(nameSet.size, 100, `Expected 100 unique track names, got ${nameSet.size}`);
});

test('Jesko Absolut smoothly returns to 500 km/h after Nitro ends', () => {
  const jesko = CAR_ROSTER.find(c => c.id === 'koenigsegg-jesko');
  assert.ok(jesko, 'Koenigsegg Jesko Absolut must exist in CAR_ROSTER');

  let state = createInitialVehicleState(jesko);
  state.velZ = -(jesko.topSpeedKmh / 3.6);
  state.currentGear = jesko.gearRatios.length;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    noDriftEasySteer: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  for (let i = 0; i < 90; i++) {
    state = stepVehiclePhysics(
      state,
      { throttle: 1, brake: 0, steer: 0, handbrake: false, nitro: true, shiftUp: false, shiftDown: false },
      jesko,
      assists,
      1 / 60
    );
  }
  assert.ok(state.speedKmh > jesko.topSpeedKmh + 10, `Expected Nitro to exceed top speed, got ${state.speedKmh}`);

  for (let i = 0; i < 270; i++) {
    state = stepVehiclePhysics(
      state,
      { throttle: 1, brake: 0, steer: 0, handbrake: false, nitro: false, shiftUp: false, shiftDown: false },
      jesko,
      assists,
      1 / 60
    );
  }
  assert.ok(
    state.speedKmh <= jesko.topSpeedKmh + 1.5 && state.speedKmh >= jesko.topSpeedKmh - 2.0,
    `Expected Jesko Absolut to settle back to ~${jesko.topSpeedKmh} km/h after Nitro ends, got ${state.speedKmh.toFixed(1)}`
  );
});

test('Asphalt-9 no-drift easy steering prevents drifting even with handbrake held', () => {
  const jesko = CAR_ROSTER.find(c => c.id === 'koenigsegg-jesko')!;
  let state = createInitialVehicleState(jesko);
  state.velZ = -80;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    noDriftEasySteer: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  let driftSeen = false;
  let maxDriftDeg = 0;
  for (let i = 0; i < 90; i++) {
    state = stepVehiclePhysics(
      state,
      { throttle: 1, brake: 0, steer: 1, handbrake: true, nitro: false, shiftUp: false, shiftDown: false },
      jesko,
      assists,
      1 / 60
    );
    if (state.isDrifting) driftSeen = true;
    maxDriftDeg = Math.max(maxDriftDeg, Math.abs(state.driftAngleDeg));
  }

  assert.equal(driftSeen, false, 'Expected zero drifting when noDriftEasySteer is enabled');
  assert.equal(maxDriftDeg, 0, `Expected 0 deg drift angle, got ${maxDriftDeg}`);
  assert.ok(state.posX > 5, `Expected strong rightward turning, got posX=${state.posX}`);
});

test('Normal steady turning maintains stable understeer without unwanted drift', () => {
  const car = CAR_ROSTER.find(c => c.id === 'porsche-911-gt3-rs') || CAR_ROSTER[0];
  let state = createInitialVehicleState(car);
  state.velZ = -26;
  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    noDriftEasySteer: false,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  for (let i = 0; i < 35; i++) {
    state = stepVehiclePhysics(
      state,
      { throttle: 0.45, brake: 0, steer: 0.4, handbrake: false, nitro: false, shiftUp: false, shiftDown: false },
      car,
      assists,
      1 / 60
    );
  }

  assert.equal(state.isDrifting, false, 'Moderate cornering should hold predictable front understeer without drifting');
  assert.ok(Math.abs(state.driftAngleDeg) < 10, `Expected small slip angle during normal turn, got ${state.driftAngleDeg}`);
  assert.ok(state.posX > 0.2, `Expected rightward turn response, got posX=${state.posX}`);
});

test('Handbrake or trail-braking induces controllable on-demand oversteer drift', () => {
  const car = CAR_ROSTER.find(c => c.id === 'porsche-911-gt3-rs') || CAR_ROSTER[0];
  let state = createInitialVehicleState(car);
  state.velZ = -34;
  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    noDriftEasySteer: false,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  let maxDriftDeg = 0;
  let driftTriggered = false;
  for (let i = 0; i < 45; i++) {
    state = stepVehiclePhysics(
      state,
      { throttle: 0.85, brake: 0.45, steer: 0.85, handbrake: i < 20, nitro: false, shiftUp: false, shiftDown: false },
      car,
      assists,
      1 / 60
    );
    if (state.isDrifting) driftTriggered = true;
    maxDriftDeg = Math.max(maxDriftDeg, Math.abs(state.driftAngleDeg));
  }

  assert.equal(driftTriggered, true, 'Expected intentional handbrake/trail-brake input to induce oversteer drift');
  assert.ok(maxDriftDeg > 7, `Expected meaningful oversteer drift angle > 7 deg, got ${maxDriftDeg}`);
});

test('Nitro locks OFF when depleted until recharged to unlock threshold', () => {
  const spec = CAR_ROSTER[0];
  let state = createInitialVehicleState(spec);
  state.velZ = -40;
  state.nitroPercent = 4;

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  const boostInputs: VehicleInputs = {
    throttle: 1.0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: true,
    shiftUp: false,
    shiftDown: false,
  };

  for (let i = 0; i < 20 && !state.nitroDepleted; i++) {
    state = stepVehiclePhysics(state, boostInputs, spec, assists, 0.05);
  }
  assert.equal(state.nitroDepleted, true, 'Nitro should enter depleted lockout when drained to 0%');
  assert.equal(state.nitroPercent, 0, 'Nitro percent should clamp cleanly to 0%');
  assert.equal(state.isBoosting, false, 'Nitro should be OFF once depleted');

  while (state.nitroPercent < NITRO_RECHARGE_UNLOCK_PERCENT - 1) {
    state = stepVehiclePhysics(state, boostInputs, spec, assists, 0.05);
    assert.equal(state.nitroDepleted, true, `Nitro should stay locked at ${state.nitroPercent.toFixed(1)}%`);
    assert.equal(state.isBoosting, false, `Nitro must not flicker ON at ${state.nitroPercent.toFixed(1)}%`);
  }

  for (let i = 0; i < 15 && state.nitroDepleted; i++) {
    state = stepVehiclePhysics(state, boostInputs, spec, assists, 0.05);
  }
  assert.equal(state.nitroDepleted, false, 'Nitro should unlock once recharged past threshold');

  state = stepVehiclePhysics(state, boostInputs, spec, assists, 0.05);
  assert.equal(state.isBoosting, true, 'Nitro should boost again after recharging to unlock threshold');
});

test('wasmSimdKernel supports live user reconfiguration and resetToAuto', () => {
  const baseDrag = wasmSimdKernel.computeAeroDrag(60, 0.3, 2.0);
  const updated = wasmSimdKernel.reconfigure({
    tierOverride: 'high',
    maxPages: 64,
    batchCapacity: 1024,
    aeroDragScale: 1.5,
    limiterAggression: 1.6,
  });
  assert.equal(updated.wasmActive, true);
  assert.equal(updated.maxPages, 64);
  assert.equal(updated.batchCapacity, 1024);
  assert.equal(updated.tierOverride, 'high');
  assert.ok(Math.abs(updated.aeroDragScale - 1.5) < 1e-6);
  assert.ok(Math.abs(updated.limiterAggression - 1.6) < 1e-6);

  const scaledDrag = wasmSimdKernel.computeAeroDrag(60, 0.3, 2.0);
  assert.ok(Math.abs(scaledDrag - baseDrag * 1.5) < 1e-2, 'Aero drag should scale by aeroDragScale');

  const restored = wasmSimdKernel.resetToAuto();
  assert.equal(restored.tierOverride, 'auto');
  assert.equal(restored.aeroDragScale, 1.0);
  assert.equal(restored.limiterAggression, 1.0);
});

test('Outer-only spatial placement helpers reject interior and on-track coordinates', () => {
  const squareLoop = [
    new THREE.Vector3(-100, 0, 100),
    new THREE.Vector3(-100, 0, -100),
    new THREE.Vector3(100, 0, -100),
    new THREE.Vector3(100, 0, 100),
  ];
  const signedArea = computeLoopSignedArea(squareLoop);
  assert.equal(isOutsideTrackSafe(0, 0, squareLoop, 12), false, 'Center of loop must be rejected');
  assert.equal(isOutsideTrackSafe(100, 0, squareLoop, 12), false, 'Point on track edge must be rejected');
  assert.equal(isOutsideTrackSafe(130, 0, squareLoop, 12), true, 'Point safely outside loop must pass');

  const outNorm = getOutwardNormal(new THREE.Vector3(0, 0, -1), signedArea);
  assert.ok(outNorm.x < -0.9, 'Outward normal on left edge going -Z should point toward -X');

  const placed = findSafeOuterPosition(
    new THREE.Vector3(-100, 0, 0),
    outNorm,
    squareLoop,
    24,
    18,
    100
  );
  assert.ok(placed !== null, 'Safe outer position should be found');
  assert.ok(isOutsideTrackSafe(placed!.x, placed!.z, squareLoop, 18), 'Placed prop must be safely outside loop');

  assert.equal(
    isBuildingOutsideTrackSafe(-130, 0, 32, 32, Math.PI / 4, squareLoop, 14, 1.12),
    false,
    'Building whose center is outside must still be rejected if its rotated podium corner clips the road clearance'
  );
  const safeBldg = findSafeOuterBuildingPosition(
    new THREE.Vector3(-100, 0, 0),
    outNorm,
    squareLoop,
    32,
    32,
    Math.PI / 4,
    28,
    14,
    200,
    1.12
  );
  assert.ok(safeBldg !== null, 'Safe outer building position should be found');
  assert.equal(
    isBuildingOutsideTrackSafe(safeBldg!.x, safeBldg!.z, 32, 32, Math.PI / 4, squareLoop, 14, 1.12),
    true,
    'Every corner of a placed building podium must stay completely outside road clearance'
  );
});

test('Automatic gearbox downshifts eagerly on braking and drops RPM crisply on upshift', () => {
  const spec = CAR_ROSTER.find((c) => c.gearRatios.length >= 6 && c.idleRpm > 0)!;
  assert.ok(spec, 'Expected a multi-gear ICE car in CAR_ROSTER');

  const assists: AssistSettings = {
    absEnabled: true,
    tcsEnabled: true,
    espEnabled: true,
    steeringAssist: true,
    transmission: 'auto',
    speedUnit: 'kmh',
  };

  let state = createInitialVehicleState(spec);
  const fullGas: VehicleInputs = {
    throttle: 1.0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  let sawUpshiftRpmDrop = false;
  for (let i = 0; i < 600 && state.currentGear < 4; i++) {
    const prevGear = state.currentGear;
    const prevRpm = state.rpm;
    state = stepVehiclePhysics(state, fullGas, spec, assists, 0.016);
    if (state.currentGear > prevGear) {
      assert.equal(state.shiftDirection, 1, 'Upshift should set shiftDirection to 1');
      let minPostShiftRpm = state.rpm;
      for (let j = 0; j < 12; j++) {
        state = stepVehiclePhysics(state, fullGas, spec, assists, 0.016);
        if (state.rpm < minPostShiftRpm) minPostShiftRpm = state.rpm;
      }
      if (minPostShiftRpm < prevRpm * 0.9) {
        sawUpshiftRpmDrop = true;
      }
    }
  }
  assert.ok(state.currentGear >= 4, `Expected car to upshift to at least 4th gear, got ${state.currentGear}`);
  assert.ok(sawUpshiftRpmDrop, 'Upshifting should drop RPM cleanly into the next gear');

  const peakGear = state.currentGear;
  const hardBrake: VehicleInputs = {
    throttle: 0,
    brake: 1.0,
    steer: 0,
    handbrake: false,
    nitro: false,
    shiftUp: false,
    shiftDown: false,
  };

  let sawDownshift = false;
  for (let i = 0; i < 200; i++) {
    const prevGear = state.currentGear;
    state = stepVehiclePhysics(state, hardBrake, spec, assists, 0.016);
    if (state.currentGear < prevGear && state.currentGear > 0) {
      sawDownshift = true;
      assert.equal(state.shiftDirection, -1, 'Downshift should set shiftDirection to -1');
    }
  }
  assert.ok(sawDownshift, 'Braking must automatically trigger downshifts');
  assert.ok(state.currentGear < peakGear, `Expected gear to drop below ${peakGear} while braking, got ${state.currentGear}`);
});
