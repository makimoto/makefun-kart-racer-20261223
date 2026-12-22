// items.js — item crates, Pepper Turbo / Firework / Oil Drum, projectiles, slicks.
import { CONFIG, ITEMS } from "./config.js";
import { spinKart } from "./physics.js";

export function rollItem(positionRank) {
  const w = positionRank >= 5 ? CONFIG.itemWeightsBehind : CONFIG.itemWeightsAhead;
  const r = Math.random();
  if (r < w.pepper) return "pepper";
  if (r < w.pepper + w.firework) return "firework";
  return "oil";
}

export function makeItemState() {
  return { fireworks: [], oils: [] }; // firework: {z, target, t}; oil: {z, offset, owner}
}

export function tryPickup(kart, segment, rank) {
  if (kart.item || kart.finished) return false;
  for (const crate of segment.crates) {
    if (!crate.taken && Math.abs(kart.offset - crate.offset) < 0.45) {
      crate.taken = true;
      setTimeout(() => { crate.taken = false; }, 6000);
      kart.item = rollItem(rank);
      return true;
    }
  }
  return false;
}

export function useItem(kart, state, allKarts, trackLength) {
  if (!kart.item || kart.spin > 0) return null;
  const kind = kart.item; kart.item = null;
  if (kind === "pepper") { kart.boost = Math.max(kart.boost, CONFIG.pepperBoostTime); return { kind, sound: "boost" }; }
  if (kind === "firework") {
    // target: nearest kart ahead of the user (by race progress)
    let best = null, bestGap = Infinity;
    for (const other of allKarts) {
      if (other === kart || other.finished) continue;
      let gap = (other.lap * trackLength + other.position) - (kart.lap * trackLength + kart.position);
      if (gap > 0 && gap < bestGap) { bestGap = gap; best = other; }
    }
    if (best && bestGap < trackLength * 0.25) state.fireworks.push({ target: best, t: 0.65, from: kart });
    return { kind, sound: "pop" };
  }
  if (kind === "oil") { state.oils.push({ z: kart.position, offset: kart.offset, owner: kart, lap: kart.lap }); return { kind, sound: "drop" }; }
  return null;
}

export function updateItems(state, dt, allKarts, onHit) {
  for (const fw of state.fireworks) {
    fw.t -= dt;
    if (fw.t <= 0 && fw.target) { if (spinKart(fw.target)) onHit && onHit(fw.target); fw.done = true; }
  }
  state.fireworks = state.fireworks.filter((f) => !f.done);
  for (const oil of state.oils) {
    for (const kart of allKarts) {
      if (kart === oil.owner || kart.finished || kart.spin > 0) continue;
      if (kart.lap !== oil.lap) continue;
      let dz = Math.abs(kart.position - oil.z);
      if (dz < 260 && Math.abs(kart.offset - oil.offset) < 0.4) {
        if (spinKart(kart)) { oil.dead = true; onHit && onHit(kart); }
      }
    }
  }
  state.oils = state.oils.filter((o) => !o.dead);
}
export { ITEMS };
