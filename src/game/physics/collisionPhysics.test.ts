import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CollidableCar,
  resolveCarToCarCollision,
  resolveBarrierCollision,
} from './collisionPhysics';

test('Overlapping side-by-side cars separate and transfer momentum weighted by mass', () => {
  const heavy: CollidableCar = {
    posX: 0,
    posZ: 0,
    velX: 12,
    velZ: -40,
    headingRad: 0,
    mass: 2000,
    lengthM: 4.5,
    widthM: 2.0,
  };
  const light: CollidableCar = {
    posX: 1.1,
    posZ: 0,
    velX: 0,
    velZ: -40,
    headingRad: 0,
    mass: 1000,
    lengthM: 4.2,
    widthM: 1.85,
  };

  const hit = resolveCarToCarCollision(heavy, light, 0.35);
  assert.equal(hit.collided, true, 'Expected collision to register');
  assert.ok(hit.impactSpeedMs > 10, `Expected strong impact speed, got ${hit.impactSpeedMs}`);
  assert.ok(heavy.posX < 0, 'Heavy car should be pushed left');
  assert.ok(light.posX > 1.1, 'Light car should be pushed right');
  assert.ok(
    Math.abs(light.velX) > Math.abs(heavy.velX - 12),
    'Lighter car should absorb larger velocity change than heavier car'
  );
  assert.ok(
    light.posX - heavy.posX > 1.7,
    `Cars must be separated without overlapping, gap=${light.posX - heavy.posX}`
  );
});

test('Parallel cars in separate lanes do not trigger phantom collisions', () => {
  const a: CollidableCar = {
    posX: 0,
    posZ: -20,
    velX: 0,
    velZ: -60,
    headingRad: 0,
    mass: 1500,
    lengthM: 4.5,
    widthM: 2.0,
  };
  const b: CollidableCar = {
    posX: 3.6,
    posZ: -20,
    velX: 0,
    velZ: -60,
    headingRad: 0,
    mass: 1500,
    lengthM: 4.5,
    widthM: 2.0,
  };

  const hit = resolveCarToCarCollision(a, b);
  assert.equal(hit.collided, false, 'Cars 3.6m apart in neighboring lanes should not collide');
});

test('Bonneville Infinite Strip guardrail contains car and reflects outward velocity', () => {
  const car: CollidableCar = {
    posX: 17.5,
    posZ: -120,
    velX: 18,
    velZ: -90,
    headingRad: -0.2,
    mass: 1600,
    lengthM: 4.5,
    widthM: 2.0,
  };

  const hit = resolveBarrierCollision(car, true, 17.075, [], 0.35);
  assert.equal(hit.collided, true, 'Expected guardrail collision');
  assert.ok(car.posX < 17.075, `Car should be pushed inside guardrail, posX=${car.posX}`);
  assert.ok(car.velX < 0, `Outward +X velocity should bounce inward (-X), velX=${car.velX}`);
  assert.ok(hit.normalX < 0, 'Inward normal should point left (-X)');
  assert.ok(Math.abs(car.velZ) < 90, 'Wall scrape should scrub slight forward speed');
});

test('Closed-circuit spline barrier pushes car inward along track normal', () => {
  const straightSpline = [
    { x: 0, z: 0 },
    { x: 0, z: -20 },
    { x: 0, z: -40 },
    { x: 0, z: -60 },
  ];
  const car: CollidableCar = {
    posX: -14.2,
    posZ: -30,
    velX: -12,
    velZ: -50,
    headingRad: 0.25,
    mass: 1500,
    lengthM: 4.4,
    widthM: 1.9,
  };

  const hit = resolveBarrierCollision(car, false, 12.0, straightSpline, 0.3);
  assert.equal(hit.collided, true, 'Expected circuit wall collision');
  assert.ok(car.posX > -12.0, `Expected car pushed inside barrier wall, posX=${car.posX}`);
  assert.ok(car.velX > 0, `Expected bounce velocity inward (+X), velX=${car.velX}`);
});
