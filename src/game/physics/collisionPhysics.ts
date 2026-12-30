export interface CollidableCar {
  posX: number;
  posZ: number;
  velX: number;
  velZ: number;
  headingRad: number;
  mass: number;
  lengthM: number;
  widthM: number;
}

export interface CollisionEvent {
  collided: boolean;
  impactSpeedMs: number;
  intensity: number;
  contactX: number;
  contactZ: number;
  normalX: number;
  normalZ: number;
}

const NO_COLLISION: CollisionEvent = {
  collided: false,
  impactSpeedMs: 0,
  intensity: 0,
  contactX: 0,
  contactZ: 0,
  normalX: 0,
  normalZ: 0,
};

export function resolveCarToCarCollision(
  a: CollidableCar,
  b: CollidableCar,
  restitution = 0.32
): CollisionEvent {
  const maxReach = (a.lengthM + b.lengthM) * 0.65;
  const cdx = b.posX - a.posX;
  const cdz = b.posZ - a.posZ;
  if (cdx * cdx + cdz * cdz > maxReach * maxReach) {
    return NO_COLLISION;
  }

  const fwdAx = -Math.sin(a.headingRad);
  const fwdAz = -Math.cos(a.headingRad);
  const fwdBx = -Math.sin(b.headingRad);
  const fwdBz = -Math.cos(b.headingRad);

  const rA = Math.max(0.85, a.widthM * 0.48);
  const rB = Math.max(0.85, b.widthM * 0.48);
  const offA = Math.max(0.6, a.lengthM * 0.25);
  const offB = Math.max(0.6, b.lengthM * 0.25);

  let bestOverlap = 0;
  let bestNx = 1;
  let bestNz = 0;
  let bestCx = 0;
  let bestCz = 0;

  const aOffsets = [-offA, offA];
  const bOffsets = [-offB, offB];
  const minDist = rA + rB;

  for (let i = 0; i < 2; i++) {
    const ax = a.posX + fwdAx * aOffsets[i];
    const az = a.posZ + fwdAz * aOffsets[i];
    for (let j = 0; j < 2; j++) {
      const bx = b.posX + fwdBx * bOffsets[j];
      const bz = b.posZ + fwdBz * bOffsets[j];
      const dx = bx - ax;
      const dz = bz - az;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        const overlap = minDist - dist;
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          if (dist > 0.0001) {
            bestNx = dx / dist;
            bestNz = dz / dist;
          } else {
            bestNx = 1;
            bestNz = 0;
          }
          bestCx = (ax + bx) * 0.5;
          bestCz = (az + bz) * 0.5;
        }
      }
    }
  }

  if (bestOverlap <= 0) {
    return NO_COLLISION;
  }

  const invMassA = 1 / Math.max(400, a.mass);
  const invMassB = 1 / Math.max(400, b.mass);
  const invSum = invMassA + invMassB;

  const sep = bestOverlap + 0.015;
  a.posX -= bestNx * sep * (invMassA / invSum);
  a.posZ -= bestNz * sep * (invMassA / invSum);
  b.posX += bestNx * sep * (invMassB / invSum);
  b.posZ += bestNz * sep * (invMassB / invSum);

  const rvx = b.velX - a.velX;
  const rvz = b.velZ - a.velZ;
  const velAlongNormal = rvx * bestNx + rvz * bestNz;

  let impactSpeedMs = 0;
  if (velAlongNormal < 0) {
    impactSpeedMs = -velAlongNormal;
    const jImpulse = (-(1 + restitution) * velAlongNormal) / invSum;
    const impX = jImpulse * bestNx;
    const impZ = jImpulse * bestNz;
    a.velX -= impX * invMassA;
    a.velZ -= impZ * invMassA;
    b.velX += impX * invMassB;
    b.velZ += impZ * invMassB;

    const tx = -bestNz;
    const tz = bestNx;
    const vt = rvx * tx + rvz * tz;
    const frictionImpulse = Math.max(
      -jImpulse * 0.14,
      Math.min(jImpulse * 0.14, -vt / invSum)
    );
    a.velX -= frictionImpulse * tx * invMassA;
    a.velZ -= frictionImpulse * tz * invMassA;
    b.velX += frictionImpulse * tx * invMassB;
    b.velZ += frictionImpulse * tz * invMassB;
  }

  const intensity = Math.max(0.12, Math.min(1.0, Math.max(impactSpeedMs / 22, bestOverlap * 0.85)));

  if (velAlongNormal < 0 || bestOverlap > 0.02) {
    const minBounce = Math.min(18, Math.max(6, Math.hypot(a.velX, a.velZ) * 0.34));
    const currentOutA = -(a.velX * bestNx + a.velZ * bestNz);
    if (currentOutA < minBounce) {
      const kick = (minBounce - currentOutA) * (invMassA / invSum);
      a.velX -= bestNx * kick * 1.4;
      a.velZ -= bestNz * kick * 1.4;
      b.velX += bestNx * kick * 0.8;
      b.velZ += bestNz * kick * 0.8;
    }
  }

  return {
    collided: true,
    impactSpeedMs,
    intensity,
    contactX: bestCx,
    contactZ: bestCz,
    normalX: bestNx,
    normalZ: bestNz,
  };
}

export function resolveBarrierCollision(
  car: CollidableCar,
  isInfinite: boolean,
  barrierHalfWidthM: number,
  splinePoints: { x: number; z: number }[],
  restitution = 0.82
): CollisionEvent {
  const halfCar = Math.max(0.95, car.widthM * 0.52);
  const maxAllowed = Math.max(3, barrierHalfWidthM - halfCar);

  if (isInfinite) {
    if (Math.abs(car.posX) <= maxAllowed) return NO_COLLISION;

    const side = car.posX > 0 ? 1 : -1;
    const normalX = -side;
    const penetration = Math.abs(car.posX) - maxAllowed;
    const totalSpeed = Math.hypot(car.velX, car.velZ);
    car.posX = side * (maxAllowed - 0.18);

    const outwardSpeed = Math.max(0, car.velX * side);
    const bounceSpeed = Math.max(outwardSpeed * restitution, Math.min(28, totalSpeed * 0.45));
    car.velX = -side * bounceSpeed;
    const scrubFactor = Math.max(0.84, 1 - Math.min(0.16, (outwardSpeed / 38) * 0.16));
    car.velZ *= scrubFactor;

    const impactSpeedMs = Math.max(outwardSpeed, bounceSpeed * 0.5);
    const intensity = Math.max(0.14, Math.min(1.0, Math.max(impactSpeedMs / 24, penetration * 0.55)));

    return {
      collided: true,
      impactSpeedMs,
      intensity,
      contactX: side * barrierHalfWidthM,
      contactZ: car.posZ,
      normalX,
      normalZ: 0,
    };
  }

  if (splinePoints.length < 3) return NO_COLLISION;

  let bestIdx = 0;
  let bestSq = Infinity;
  for (let i = 0; i < splinePoints.length; i++) {
    const p = splinePoints[i];
    const dx = car.posX - p.x;
    const dz = car.posZ - p.z;
    const sq = dx * dx + dz * dz;
    if (sq < bestSq) {
      bestSq = sq;
      bestIdx = i;
    }
  }

  const dist = Math.sqrt(bestSq);
  if (dist <= maxAllowed) return NO_COLLISION;

  const p = splinePoints[bestIdx];
  const dx = car.posX - p.x;
  const dz = car.posZ - p.z;
  const outX = dist > 0.0001 ? dx / dist : 1;
  const outZ = dist > 0.0001 ? dz / dist : 0;

  const totalSpeed = Math.hypot(car.velX, car.velZ);
  car.posX = p.x + outX * (maxAllowed - 0.18);
  car.posZ = p.z + outZ * (maxAllowed - 0.18);

  const outwardSpeed = Math.max(0, car.velX * outX + car.velZ * outZ);
  const bounceSpeed = Math.max(outwardSpeed * restitution, Math.min(28, totalSpeed * 0.45));
  const deltaV = outwardSpeed + bounceSpeed;
  car.velX -= deltaV * outX;
  car.velZ -= deltaV * outZ;

  const tx = -outZ;
  const tz = outX;
  const vt = car.velX * tx + car.velZ * tz;
  const scrub = Math.max(0.86, 1 - Math.min(0.14, (outwardSpeed / 36) * 0.14));
  const dvT = vt * (scrub - 1);
  car.velX += tx * dvT;
  car.velZ += tz * dvT;

  const impactSpeedMs = Math.max(outwardSpeed, bounceSpeed * 0.5);
  const intensity = Math.max(0.14, Math.min(1.0, Math.max(impactSpeedMs / 24, (dist - maxAllowed) * 0.55)));

  return {
    collided: true,
    impactSpeedMs,
    intensity,
    contactX: p.x + outX * barrierHalfWidthM,
    contactZ: p.z + outZ * barrierHalfWidthM,
    normalX: -outX,
    normalZ: -outZ,
  };
}
