// ai.js — rival racing lines, rubber-banding, AI item use.
import { CONFIG } from "./config.js";
import { updateKartPhysics } from "./physics.js";
import { useItem } from "./items.js";

export function updateAI(kart, dt, segment, state, allKarts, trackLength, now) {
  // Target lane follows the curve (racing line) with per-kart variation.
  const lineTarget = -segment.curve * 0.16 + Math.sin(kart.seed + kart.position * 0.00004) * 0.35;
  const input = { up: true, down: false, left: false, right: false, drift: false };
  if (kart.offset < lineTarget - 0.08) input.right = true;
  if (kart.offset > lineTarget + 0.08) input.left = true;
  if (Math.abs(segment.curve) >= 3 && kart.speed > CONFIG.maxSpeed * 0.55 && Math.random() < 0.9) {
    input.drift = true;
  }
  // Rubber-banding: karts far behind the player gain a little, leaders ease.
  const res = updateKartPhysics(kart, dt, input, segment, trackLength, now);
  return res;
}

export function rubberBand(karts, player) {
  const pProg = player.lap * 100000 + player.position;
  for (const k of karts) {
    if (k.isPlayer || k.finished) continue;
    const gap = (k.lap * 100000 + k.position) - pProg;
    const target = CONFIG.maxSpeed * k.skill;
    if (gap < -26000) k.speed = Math.min(k.speed + 14, target * 1.05);
    if (gap > 30000) k.speed = Math.max(k.speed - 10, target * 0.9);
  }
}

export function aiMaybeUseItem(kart, state, allKarts, trackLength) {
  if (!kart.item || kart.spin > 0) return;
  if (Math.random() < 0.006) useItem(kart, state, allKarts, trackLength);
}
