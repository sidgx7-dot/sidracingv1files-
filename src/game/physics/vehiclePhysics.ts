import { CarSpec } from './carSpecs';
import { wasmSimdKernel } from './wasmSimdKernel';

export interface VehicleInputs {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  nitro: boolean;
  shiftUp: boolean;
  shiftDown: boolean;
}

export interface AssistSettings {
  absEnabled: boolean;
  tcsEnabled: boolean;
  espEnabled: boolean;
  steeringAssist: boolean;
  noDriftEasySteer?: boolean;
  useWasmSimd?: boolean;
  transmission: 'auto' | 'manual';
  speedUnit: 'kmh' | 'mph';
}

export interface WheelTelemetry {
  angularVelocity: number;
  slipRatio: number;
  slipAngleRad: number;
  normalForceN: number;
  temperatureC: number;
  isLocked: boolean;
  isSpinning: boolean;
}

export interface VehiclePhysicsState {
  posX: number;
  posY: number;
  posZ: number;

  velX: number;
  velY: number;
  velZ: number;

  headingRad: number;
  yawRateRadS: number;
  steerAngleRad: number;
  pitchRad: number;
  rollRad: number;

  currentGear: number;
  rpm: number;
  clutchEngaged: boolean;
  shiftTimer: number;
  shiftDirection: -1 | 0 | 1;
  isShifting: boolean;

  speedTrueMs: number;
  speedKmh: number;
  speedMph: number;
  accelLongMs2: number;
  accelLatMs2: number;
  gForceLong: number;
  gForceLat: number;

  nitroPercent: number;
  nitroDepleted: boolean;
  isBoosting: boolean;

  wheels: [WheelTelemetry, WheelTelemetry, WheelTelemetry, WheelTelemetry];
  averageTireSlip: number;
  driftAngleDeg: number;
  isDrifting: boolean;
  isBurnout: boolean;
  isBrakingHard: boolean;

  isOnTrack: boolean;
  onCurbs: boolean;
  surfaceFriction: number;
}

const GRAVITY = 9.80665;
const AIR_DENSITY = 1.225;
export const NITRO_RECHARGE_UNLOCK_PERCENT = 30;

export function createInitialVehicleState(spec: CarSpec, startX = 0, startZ = 0, headingRad = 0): VehiclePhysicsState {
  const initialWheel: WheelTelemetry = {
    angularVelocity: 0,
    slipRatio: 0,
    slipAngleRad: 0,
    normalForceN: (spec.mass * GRAVITY) / 4,
    temperatureC: 65,
    isLocked: false,
    isSpinning: false,
  };

  return {
    posX: startX,
    posY: 0,
    posZ: startZ,
    velX: 0,
    velY: 0,
    velZ: 0,
    headingRad,
    yawRateRadS: 0,
    steerAngleRad: 0,
    pitchRad: 0,
    rollRad: 0,
    currentGear: 1,
    rpm: spec.idleRpm,
    clutchEngaged: true,
    shiftTimer: 0,
    shiftDirection: 0,
    isShifting: false,
    speedTrueMs: 0,
    speedKmh: 0,
    speedMph: 0,
    accelLongMs2: 0,
    accelLatMs2: 0,
    gForceLong: 0,
    gForceLat: 0,
    nitroPercent: 100,
    nitroDepleted: false,
    isBoosting: false,
    wheels: [{ ...initialWheel }, { ...initialWheel }, { ...initialWheel }, { ...initialWheel }],
    averageTireSlip: 0,
    driftAngleDeg: 0,
    isDrifting: false,
    isBurnout: false,
    isBrakingHard: false,
    isOnTrack: true,
    onCurbs: false,
    surfaceFriction: 1.0,
  };
}

export function getEngineTorqueFactor(rpm: number, idleRpm: number, redlineRpm: number): number {
  const span = Math.max(1000, redlineRpm - idleRpm);
  if (rpm <= idleRpm) return 0.58;
  const n = Math.max(0, Math.min(1.05, (rpm - idleRpm) / span));

  if (n < 0.25) {
    return 0.58 + (n / 0.25) * 0.20;
  } else if (n < 0.62) {
    return 0.78 + ((n - 0.25) / 0.37) * 0.26;
  } else if (n < 0.84) {
    return 1.04 + Math.sin(((n - 0.62) / 0.22) * Math.PI) * 0.05;
  } else {
    const drop = Math.min(1, (n - 0.84) / 0.16);
    return 1.04 - drop * 0.20;
  }
}

export function stepVehiclePhysics(
  state: VehiclePhysicsState,
  inputs: VehicleInputs,
  spec: CarSpec,
  assists: AssistSettings,
  dt: number,
  trackFrictionCallback?: (x: number, z: number) => { friction: number; onTrack: boolean; onCurbs: boolean }
): VehiclePhysicsState {
  const clampedDt = Math.max(0.001, Math.min(0.05, dt));

  const next: VehiclePhysicsState = {
    ...state,
    wheels: [
      { ...state.wheels[0] },
      { ...state.wheels[1] },
      { ...state.wheels[2] },
      { ...state.wheels[3] },
    ],
  };

  let surfaceFriction = 1.0;
  let isOnTrack = true;
  let onCurbs = false;

  if (trackFrictionCallback) {
    const trackInfo = trackFrictionCallback(next.posX, next.posZ);
    surfaceFriction = trackInfo.friction;
    isOnTrack = trackInfo.onTrack;
    onCurbs = trackInfo.onCurbs;
  }
  next.surfaceFriction = surfaceFriction;
  next.isOnTrack = isOnTrack;
  next.onCurbs = onCurbs;

  const fwdX = -Math.sin(next.headingRad);
  const fwdZ = -Math.cos(next.headingRad);

  const rgtX = Math.cos(next.headingRad);
  const rgtZ = -Math.sin(next.headingRad);

  const vLong = next.velX * fwdX + next.velZ * fwdZ;
  const vLat = next.velX * rgtX + next.velZ * rgtZ;

  const speedTrue = Math.sqrt(next.velX * next.velX + next.velZ * next.velZ);
  next.speedTrueMs = speedTrue;
  next.speedKmh = speedTrue * 3.6;
  next.speedMph = speedTrue * 2.236936;

  const prevGear = next.currentGear;
  if (next.shiftTimer > 0) {
    next.shiftTimer -= clampedDt;
    next.isShifting = next.shiftTimer > 0;
    if (!next.isShifting) next.shiftDirection = 0;
  } else {
    next.isShifting = false;
    next.shiftDirection = 0;
  }

  const rpmForGear = (gearIdx1Based: number) => {
    const ratio = spec.gearRatios[Math.max(0, Math.min(spec.gearRatios.length - 1, gearIdx1Based - 1))];
    return ((Math.abs(vLong) / spec.tireRadiusM) * ratio * spec.finalDrive * 60) / (2 * Math.PI);
  };

  if (assists.transmission === 'manual') {
    if (inputs.shiftUp && next.currentGear < spec.gearRatios.length && !next.isShifting) {
      next.currentGear++;
      next.shiftTimer = 0.12;
      next.shiftDirection = 1;
      next.isShifting = true;
    } else if (inputs.shiftDown && next.currentGear > -1 && !next.isShifting) {
      next.currentGear--;
      next.shiftTimer = 0.10;
      next.shiftDirection = -1;
      next.isShifting = true;
    }
  } else {
    if (next.currentGear === 1 && inputs.brake > 0.4 && vLong < 0.2) {
      next.currentGear = -1;
      next.shiftTimer = 0.2;
      next.shiftDirection = -1;
      next.isShifting = true;
    } else if (next.currentGear === -1 && inputs.throttle > 0.4 && vLong > -0.2) {
      next.currentGear = 1;
      next.shiftTimer = 0.2;
      next.shiftDirection = 1;
      next.isShifting = true;
    } else if (next.currentGear > 0 && !next.isShifting) {
      const revSpan = Math.max(1000, spec.redlineRpm - spec.idleRpm);
      const calculatedRpm = rpmForGear(next.currentGear);
      const upshiftRpm = inputs.throttle < 0.45 && inputs.brake < 0.1 ? spec.redlineRpm * 0.88 : spec.redlineRpm * 0.94;

      if (speedTrue < 3.0 && next.currentGear > 1 && inputs.throttle < 0.5) {
        next.currentGear = 1;
        next.shiftTimer = 0.085;
        next.shiftDirection = -1;
        next.isShifting = true;
      } else if (calculatedRpm > upshiftRpm && next.currentGear < spec.gearRatios.length && inputs.brake < 0.15) {
        next.currentGear++;
        next.shiftTimer = 0.11;
        next.shiftDirection = 1;
        next.isShifting = true;
      } else if (next.currentGear > 1) {
        const lowerRpm = rpmForGear(next.currentGear - 1);
        const isBraking = inputs.brake > 0.25;
        const isKickdown = inputs.throttle > 0.82 && !inputs.nitro;
        const coastDownThreshold = spec.idleRpm + revSpan * 0.36;
        const kickdownThreshold = spec.idleRpm + revSpan * 0.52;

        const shouldBrakeDownshift = isBraking && lowerRpm <= spec.redlineRpm * 0.88;
        const shouldKickdown = isKickdown && calculatedRpm < kickdownThreshold && lowerRpm <= spec.redlineRpm * 0.85;
        const shouldCoastDownshift = calculatedRpm < coastDownThreshold && lowerRpm <= spec.redlineRpm * 0.82;

        if (shouldBrakeDownshift || shouldKickdown || shouldCoastDownshift) {
          let targetGear = next.currentGear - 1;
          while (targetGear > 1 && isBraking && rpmForGear(targetGear - 1) <= spec.redlineRpm * 0.84) {
            targetGear--;
          }
          next.currentGear = targetGear;
          next.shiftTimer = 0.095;
          next.shiftDirection = -1;
          next.isShifting = true;
        }
      }
    }
  }

  const isReverse = next.currentGear === -1;
  const currentRatio = isReverse
    ? spec.reverseRatio
    : (next.currentGear > 0 ? spec.gearRatios[next.currentGear - 1] : 0);

  const wheelAngularVelTarget = Math.abs(vLong) / spec.tireRadiusM;
  const wheelDrivenRpm = (wheelAngularVelTarget * currentRatio * spec.finalDrive * 60) / (2 * Math.PI);
  let targetRpm = wheelDrivenRpm;

  if (next.currentGear === 0) {
    targetRpm = next.rpm + (inputs.throttle * 4000 - 1500) * clampedDt;
  } else if (next.isShifting) {
    if (next.shiftDirection === 1) {
      targetRpm = Math.max(spec.idleRpm, wheelDrivenRpm);
    } else if (next.shiftDirection === -1) {
      targetRpm = Math.min(spec.redlineRpm * 0.96, Math.max(spec.idleRpm * 1.4, wheelDrivenRpm * 1.1));
    }
  } else {
    const clutchSlipThreshold = 4.2;
    if (speedTrue < clutchSlipThreshold && inputs.throttle > 0) {
      const slipRatio = speedTrue / clutchSlipThreshold;
      const targetRevRpm = spec.idleRpm + inputs.throttle * (spec.redlineRpm * 0.5 - spec.idleRpm);
      targetRpm = targetRevRpm * (1 - slipRatio) + targetRpm * slipRatio;
    }
  }

  targetRpm = Math.max(spec.idleRpm, Math.min(spec.redlineRpm + 100, targetRpm));
  const rpmLerpRate = next.isShifting ? 26 : next.currentGear !== prevGear ? 28 : 18;
  next.rpm += (targetRpm - next.rpm) * Math.min(1.0, clampedDt * rpmLerpRate);

  const useWasm = assists.useWasmSimd !== false;
  const aeroSign = vLong >= 0 ? 1 : -1;
  const aeroDragForce = useWasm
    ? aeroSign * wasmSimdKernel.computeAeroDrag(Math.abs(vLong), spec.dragCoefficient, spec.frontalAreaM2)
    : 0.5 * AIR_DENSITY * spec.dragCoefficient * spec.frontalAreaM2 * vLong * Math.abs(vLong);
  const aeroDownforceN = useWasm
    ? wasmSimdKernel.computeDownforce(speedTrue, spec.downforceCoefficient, spec.frontalAreaM2)
    : 0.5 * AIR_DENSITY * spec.downforceCoefficient * spec.frontalAreaM2 * speedTrue * speedTrue;
  const rollingResistanceN = 0.011 * spec.mass * GRAVITY * Math.sign(vLong);
  const totalNormalForceN = spec.mass * GRAVITY + aeroDownforceN;
  const effectiveGripCoeff = spec.tireGripBase * surfaceFriction;

  let effectiveThrottle = inputs.throttle;
  if (isReverse) effectiveThrottle = inputs.brake;

  if (assists.tcsEnabled && next.averageTireSlip > 0.18 && effectiveThrottle > 0.2) {
    effectiveThrottle *= Math.max(0.2, 1.0 - (next.averageTireSlip - 0.18) * 4.0);
  }

  const isEv = spec.idleRpm === 0 || spec.engineType.includes('EV');
  const rawWheelRpm =
    currentRatio > 0
      ? ((Math.abs(vLong) / spec.tireRadiusM) * currentRatio * spec.finalDrive * 60) / (2 * Math.PI)
      : 0;

  let engineTorque = 0;
  if (isEv) {
    const maxPowerW = spec.maxHorsepower * 745.7;
    const motorOmega = Math.max(1, (rawWheelRpm * 2 * Math.PI) / 60);
    const powerLimitedTorque = maxPowerW / motorOmega;
    engineTorque = Math.min(spec.maxTorqueNm, powerLimitedTorque) * effectiveThrottle;
  } else {
    const torqueFactor = getEngineTorqueFactor(next.rpm, spec.idleRpm, spec.redlineRpm);
    engineTorque = spec.maxTorqueNm * torqueFactor * effectiveThrottle;
  }
  const transmissionEfficiency = 0.94;

  const maxTractionLong = totalNormalForceN * effectiveGripCoeff * (spec.drivetrain === 'AWD' ? 1.05 : 0.78);
  let driveForceLong = 0;
  if (next.currentGear !== 0 && !next.isShifting) {
    const totalRatio = currentRatio * spec.finalDrive;
    const rawDriveForce = (engineTorque * totalRatio * transmissionEfficiency) / spec.tireRadiusM;
    if (isReverse) {
      driveForceLong = -Math.min(rawDriveForce * 0.8, maxTractionLong);
    } else if (rawWheelRpm >= spec.redlineRpm && next.currentGear === spec.gearRatios.length && !inputs.nitro) {
      driveForceLong = 0;
    } else {
      driveForceLong = Math.min(rawDriveForce, maxTractionLong);
    }

    if (!isReverse && !isEv && effectiveThrottle < 0.06 && vLong > 2.5) {
      const rpmFrac = Math.max(0, Math.min(1, (next.rpm - spec.idleRpm) / Math.max(1000, spec.redlineRpm - spec.idleRpm)));
      const engineBrakeForce = spec.mass * (0.45 + rpmFrac * 1.45) * Math.min(1.4, totalRatio * 0.14);
      driveForceLong -= engineBrakeForce;
    }
  }

  if (!inputs.nitro && !isReverse && speedTrue >= spec.topSpeedKmh / 3.6) {
    driveForceLong = Math.min(driveForceLong, Math.max(0, aeroDragForce + rollingResistanceN));
  }

  let isBoosting = false;
  const topSpeedMs = spec.topSpeedKmh / 3.6;
  const canTryBoost =
    !next.nitroDepleted &&
    inputs.nitro &&
    next.nitroPercent > 0 &&
    effectiveThrottle > 0.3 &&
    next.currentGear > 0;

  if (canTryBoost) {
    next.nitroPercent = Math.max(0, next.nitroPercent - clampedDt * 26);
    if (next.nitroPercent <= 0) {
      next.nitroPercent = 0;
      next.nitroDepleted = true;
      isBoosting = false;
    } else {
      isBoosting = true;
      const nitroCapMs = topSpeedMs * 1.18;
      if (speedTrue < nitroCapMs) {
        driveForceLong = Math.min(Math.max(driveForceLong, spec.mass * 5.0) * 1.65, maxTractionLong * 1.6);
      } else {
        driveForceLong = Math.max(0, aeroDragForce + rollingResistanceN);
      }
    }
  } else {
    const regen = next.isDrifting ? 16 : 6;
    next.nitroPercent = Math.min(100, next.nitroPercent + clampedDt * regen);
    if (next.nitroDepleted && next.nitroPercent >= NITRO_RECHARGE_UNLOCK_PERCENT) {
      next.nitroDepleted = false;
    }
    if (!isReverse && speedTrue > topSpeedMs + 0.05) {
      const excessMs = speedTrue - topSpeedMs;
      driveForceLong = useWasm
        ? wasmSimdKernel.computeLimiterBleed(spec.mass, speedTrue, topSpeedMs, false)
        : -spec.mass * Math.min(20, 3.2 + excessMs * 0.55);
    } else if (!isReverse && speedTrue >= topSpeedMs) {
      driveForceLong = Math.min(driveForceLong, Math.max(0, aeroDragForce + rollingResistanceN));
    }
  }
  next.isBoosting = isBoosting;

  const easyNoDrift = assists.noDriftEasySteer !== false;
  let effectiveBrake = isReverse ? inputs.throttle : inputs.brake;
  if (inputs.handbrake && !easyNoDrift) effectiveBrake = 1.0;

  let brakeForceLong = effectiveBrake * spec.brakeForceMaxN;

  if (assists.absEnabled && next.averageTireSlip > 0.16 && speedTrue > 4) {
    brakeForceLong *= 0.75 + Math.sin(Date.now() * 0.04) * 0.15;
  }

  let netTireForceLong = driveForceLong;
  if (vLong > 0.1) {
    netTireForceLong -= brakeForceLong;
  } else if (vLong < -0.1) {
    netTireForceLong += brakeForceLong;
  } else if (effectiveBrake > 0.1 && Math.abs(vLong) <= 0.1) {
    netTireForceLong = 0;
  }

  const cgHeightM = 0.42;
  const instantAccelLong = (netTireForceLong - aeroDragForce - rollingResistanceN) / spec.mass;
  next.accelLongMs2 = instantAccelLong;
  next.gForceLong = instantAccelLong / GRAVITY;

  const weightTransferLong = (spec.mass * instantAccelLong * cgHeightM) / spec.wheelbaseM;
  const weightTransferLat = (spec.mass * next.accelLatMs2 * cgHeightM) / spec.trackWidthM;

  const normalFront = Math.max(totalNormalForceN * 0.1, totalNormalForceN * 0.5 - weightTransferLong);
  const normalRear = Math.max(totalNormalForceN * 0.1, totalNormalForceN * 0.5 + weightTransferLong);

  next.wheels[0].normalForceN = normalFront * 0.5 - weightTransferLat * 0.5;
  next.wheels[1].normalForceN = normalFront * 0.5 + weightTransferLat * 0.5;
  next.wheels[2].normalForceN = normalRear * 0.5 - weightTransferLat * 0.5;
  next.wheels[3].normalForceN = normalRear * 0.5 + weightTransferLat * 0.5;

  const shiftPitchImpulse = next.isShifting ? (next.shiftDirection === 1 ? 0.014 : -0.010) : 0;
  const targetPitch = -(instantAccelLong / GRAVITY) * 0.055 + shiftPitchImpulse;
  const targetRoll = (next.accelLatMs2 / GRAVITY) * 0.065;
  next.pitchRad += (targetPitch - next.pitchRad) * Math.min(1.0, clampedDt * 12);
  next.rollRad += (targetRoll - next.rollRad) * Math.min(1.0, clampedDt * 12);

  const speedSteerDamp = 1.0 / (1.0 + (speedTrue / 50) * 1.4);
  const maxSteerAngle = spec.steeringLockRad * (assists.steeringAssist ? speedSteerDamp : Math.max(0.35, speedSteerDamp));
  const steerAngle = inputs.steer * maxSteerAngle;
  next.steerAngleRad = steerAngle;
  const effectiveSteer = vLong < -0.2 ? -steerAngle : steerAngle;

  const distFrontAxle = spec.wheelbaseM * 0.52;
  const distRearAxle = spec.wheelbaseM * 0.48;

  const denomFwd = Math.max(0.6, Math.abs(vLong));
  const slipAngleFront = Math.atan2(vLat - next.yawRateRadS * distFrontAxle, denomFwd) - effectiveSteer;
  const slipAngleRear = Math.atan2(vLat + next.yawRateRadS * distRearAxle, denomFwd);

  const corneringStiffnessFront = normalFront * effectiveGripCoeff;
  const corneringStiffnessRear = normalRear * effectiveGripCoeff;

  const clampedSlipFront = Math.max(-Math.PI * 0.5, Math.min(Math.PI * 0.5, slipAngleFront * 1.8));
  const clampedSlipRear = Math.max(-Math.PI * 0.5, Math.min(Math.PI * 0.5, slipAngleRear * 1.8));
  let lateralForceFront = -Math.sin(clampedSlipFront) * corneringStiffnessFront;
  let lateralForceRear = -Math.sin(clampedSlipRear) * corneringStiffnessRear;

  const easyNoDriftActive = assists.noDriftEasySteer === true;
  const isTrailBraking = effectiveBrake > 0.3 && Math.abs(inputs.steer) > 0.25 && speedTrue > 8;
  const isPowerOversteer =
    effectiveThrottle > 0.82 && Math.abs(inputs.steer) > 0.52 && speedTrue > 10 && spec.drivetrain !== 'FWD';
  const oversteerTriggered = !easyNoDriftActive && (inputs.handbrake || isTrailBraking || isPowerOversteer);

  if (!easyNoDriftActive) {
    if (oversteerTriggered) {
      lateralForceFront *= 1.28;
      lateralForceRear *= inputs.handbrake ? 0.28 : 0.42;
      const yawKick = -inputs.steer * (inputs.handbrake ? 2.8 : 1.7) * Math.min(1, speedTrue / 20);
      lateralForceRear -= yawKick * spec.mass * 0.42;
    } else {
      const frontPushSaturation = 1.0 / (1.0 + Math.abs(slipAngleFront) * 0.65);
      lateralForceFront *= 0.88 * (0.82 + 0.18 * frontPushSaturation);
      lateralForceRear *= 1.16;
    }
  } else if (inputs.handbrake) {
    lateralForceRear *= 0.25;
  }

  if (assists.espEnabled && !oversteerTriggered && Math.abs(slipAngleRear) > 0.26) {
    const counterTorque = -Math.sign(next.yawRateRadS) * spec.mass * 8.0;
    lateralForceRear += counterTorque / distRearAxle;
  }

  const totalForceLong = netTireForceLong - aeroDragForce - rollingResistanceN;
  const totalForceLat = (lateralForceFront * Math.cos(steerAngle) + lateralForceRear);

  const inertiaYaw = spec.mass * (spec.wheelbaseM * spec.wheelbaseM + spec.trackWidthM * spec.trackWidthM) * 0.085;
  const yawTorque = -(lateralForceFront * Math.cos(steerAngle) * distFrontAxle) + (lateralForceRear * distRearAxle);

  const accelLong = totalForceLong / spec.mass;
  const accelLat = totalForceLat / spec.mass;
  const yawAccel = yawTorque / inertiaYaw;

  next.accelLongMs2 = accelLong;
  next.accelLatMs2 = accelLat;
  next.gForceLong = accelLong / GRAVITY;
  next.gForceLat = accelLat / GRAVITY;

  if (easyNoDriftActive) {
    const steerSign = vLong < -0.2 ? -1 : 1;
    const speedFactorTurn = Math.min(1.0, speedTrue / 10);
    const highSpeedStability = 1.0 / (1.0 + (speedTrue / 75) * 0.85);
    const targetYawRate = -inputs.steer * steerSign * 1.85 * speedFactorTurn * highSpeedStability;
    next.yawRateRadS += (targetYawRate - next.yawRateRadS) * Math.min(1.0, clampedDt * 18);
    next.headingRad += next.yawRateRadS * clampedDt;

    const accelLongEasy = (netTireForceLong - aeroDragForce - rollingResistanceN) / spec.mass;
    const newSpeedLong = vLong + accelLongEasy * clampedDt;
    const clampedLong =
      !inputs.nitro && !isReverse && vLong <= topSpeedMs + 0.05 && newSpeedLong > topSpeedMs
        ? topSpeedMs
        : newSpeedLong;
    const newFwdX = -Math.sin(next.headingRad);
    const newFwdZ = -Math.cos(next.headingRad);
    const newRgtX = Math.cos(next.headingRad);
    const newRgtZ = -Math.sin(next.headingRad);
    const residualLat = vLat * Math.exp(-32 * clampedDt);

    next.velX = newFwdX * clampedLong + newRgtX * residualLat;
    next.velZ = newFwdZ * clampedLong + newRgtZ * residualLat;

    next.accelLongMs2 = accelLongEasy;
    next.accelLatMs2 = Math.max(-22, Math.min(22, -next.yawRateRadS * vLong));
    next.gForceLong = next.accelLongMs2 / GRAVITY;
    next.gForceLat = next.accelLatMs2 / GRAVITY;
    next.rollRad += ((next.accelLatMs2 / GRAVITY) * 0.05 - next.rollRad) * Math.min(1.0, clampedDt * 14);
  } else {
    const yawDamp = Math.abs(inputs.steer) < 0.1 ? 4.8 : oversteerTriggered ? 2.1 : 3.4;
    next.yawRateRadS += yawAccel * clampedDt;
    next.yawRateRadS *= Math.max(0.1, 1.0 - clampedDt * yawDamp);
    next.headingRad += next.yawRateRadS * clampedDt;

    const worldAccelX = accelLong * fwdX + accelLat * rgtX;
    const worldAccelZ = accelLong * fwdZ + accelLat * rgtZ;
    next.velX += worldAccelX * clampedDt;
    next.velZ += worldAccelZ * clampedDt;
  }

  const finalSpeedTrue = Math.hypot(next.velX, next.velZ);
  next.speedTrueMs = finalSpeedTrue;
  next.speedKmh = finalSpeedTrue * 3.6;
  next.speedMph = finalSpeedTrue * 2.236936;

  if (finalSpeedTrue < 0.25 && inputs.throttle === 0 && effectiveBrake > 0.05) {
    next.velX = 0;
    next.velZ = 0;
    next.yawRateRadS = 0;
    next.speedTrueMs = 0;
    next.speedKmh = 0;
    next.speedMph = 0;
  }

  next.posX += next.velX * clampedDt;
  next.posZ += next.velZ * clampedDt;

  const slipFront = easyNoDriftActive ? 0.02 * Math.abs(inputs.steer) : Math.min(1.0, Math.abs(slipAngleFront) * 1.2);
  const slipRear = easyNoDriftActive
    ? 0.02 * Math.abs(inputs.steer)
    : Math.min(1.0, Math.abs(slipAngleRear) * (oversteerTriggered ? 1.8 : 1.35) + (inputs.handbrake ? 0.7 : 0));

  next.wheels[0].slipRatio = slipFront;
  next.wheels[1].slipRatio = slipFront;
  next.wheels[2].slipRatio = slipRear;
  next.wheels[3].slipRatio = slipRear;

  next.averageTireSlip = (slipFront + slipRear) * 0.5;
  next.driftAngleDeg = easyNoDriftActive
    ? 0
    : speedTrue > 2
      ? (Math.atan2(vLat, Math.max(0.5, Math.abs(vLong))) * 180) / Math.PI
      : 0;
  next.isDrifting = easyNoDriftActive
    ? false
    : next.averageTireSlip > 0.24 && speedTrue > 6 && Math.abs(next.driftAngleDeg) > 5;
  next.isBurnout = easyNoDriftActive ? false : inputs.throttle > 0.8 && inputs.brake > 0.4 && speedTrue < 4;
  next.isBrakingHard = effectiveBrake > 0.7 && speedTrue > 8;

  for (let i = 0; i < 4; i++) {
    const slipHeat = next.wheels[i].slipRatio * clampedDt * 18;
    const cooling = (next.wheels[i].temperatureC - 65) * clampedDt * 0.08;
    next.wheels[i].temperatureC = Math.max(65, Math.min(125, next.wheels[i].temperatureC + slipHeat - cooling));
  }

  return next;
}
