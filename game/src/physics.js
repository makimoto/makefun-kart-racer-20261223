// physics.js — speed, steering, drift charge, off-road, spin, collisions.
import { CONFIG } from "./config.js";

export function makeKart(color, name, isPlayer) {
  return {
    color, name, isPlayer,
    position: 0, offset: 0, speed: 0,
    lap: 1, finished: false, finishTime: 0,
    spin: 0, boost: 0, driftCharge: 0, drifting: false, driftDir: 0,
    item: null, lapStart: 0, lapTimes: [], bestLap: 0,
    pierUsedLap: -1, skill: 1, seed: Math.random() * 1000,
  };
}

export function spinKart(kart) {
  if (kart.spin > 0 || kart.finished) return false; // hits spin exactly once
  kart.spin = CONFIG.spinTime;
  kart.driftCharge = 0; kart.boost = 0;
  return true;
}

export function updateKartPhysics(kart, dt, input, segment, trackLength, now) {
  if (kart.finished) { kart.speed = Math.max(0, kart.speed - 3000 * dt); return; }
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.speed = Math.max(0, kart.speed - 6000 * dt);
    kart.position += kart.speed * dt;
    return;
  }
  const speedPct = kart.speed / CONFIG.maxSpeed;
  const dx = dt * 2.2 * speedPct;
  // Steering + drift
  kart.drifting = false;
  if (input.left) { kart.offset -= dx * (input.drift ? 0.72 : 1); if (input.drift) kart.driftDir = -1; }
  if (input.right) { kart.offset += dx * (input.drift ? 0.72 : 1); if (input.drift) kart.driftDir = 1; }
  if (input.drift && (input.left || input.right) && speedPct > 0.45) {
    kart.drifting = true;
    kart.driftCharge = Math.min(1.4, kart.driftCharge + dt / CONFIG.driftChargeTime);
    kart.offset += kart.driftDir * dx * 0.35; // drift pushes wide with intent
  } else if (kart.driftCharge > 0) {
    if (kart.driftCharge >= 0.55) kart.boost = Math.max(kart.boost, CONFIG.driftBoostTime * (kart.driftCharge >= 1.15 ? 1.35 : 0.8));
    kart.driftCharge = 0;
  }
  kart.offset -= dx * segment.curve * CONFIG.centrifugal * speedPct;
  // On the pier planks (left lane in the pier band) the surface is firm.
  const onPier = segment.pier && kart.offset < -0.55 && kart.offset > -1.25;
  const offRoad = !onPier && Math.abs(kart.offset) > 1.05;
  if (input.up) kart.speed += CONFIG.accel * dt * (kart.boost > 0 ? 1.25 : 1);
  else if (input.down) kart.speed += CONFIG.braking * dt;
  else kart.speed += CONFIG.decel * dt;
  if (offRoad && kart.speed > CONFIG.offRoadLimit) kart.speed += CONFIG.offRoadDecel * dt;
  if (kart.boost > 0) { kart.boost -= dt; kart.speed += 2600 * dt; }
  kart.speed = Math.max(0, Math.min(CONFIG.maxSpeed * (kart.boost > 0 ? 1.22 : 1), kart.speed));
  kart.offset = Math.max(-2.2, Math.min(2.2, kart.offset));
  const prev = kart.position;
  kart.position += kart.speed * dt;
  // Pier shortcut: leaving the pier band on the planks skips the hairpin tip.
  const segLen = CONFIG.segmentLength;
  const prevSeg = Math.floor(prev / segLen), curSeg = Math.floor(kart.position / segLen);
  return { onPier, offRoad, prevSeg, curSeg };
}

export function wrapPosition(kart, trackLength) {
  if (kart.position >= trackLength) {
    kart.position -= trackLength;
    return true;
  }
  return false;
}
