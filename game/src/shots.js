// shots.js — deterministic screenshot scenes (?shot=1..4), real renders only.
import { CONFIG } from "./config.js";

// Positions the race into a staged, seeded scene. Called by main.js.
export function applyShotScene(state, n) {
  const { player, rivals, segments } = state;
  const segLen = CONFIG.segmentLength;
  const total = segments.length;
  const place = (kart, segIdx, offset, speed) => {
    kart.position = ((segIdx % total) + total) % total * segLen + segLen * 0.4;
    kart.offset = offset; kart.speed = speed;
  };
  state.mode = "race"; state.countdown = 0; state.raceTime = 40;
  if (n === 1) {
    // Grid: player at back-centre, 7 rivals in staggered rows ahead.
    place(player, 2, 0, 0);
    player.lap = 1; player.item = null;
    const grid = [[4, -0.45], [4, 0.45], [7, -0.45], [7, 0.45], [10, -0.45], [10, 0.45], [13, 0]];
    rivals.forEach((r, i) => { place(r, grid[i][0], grid[i][1], 0); r.lap = 1; });
    state.banner = ""; state.shotLights = true;
  } else if (n === 2) {
    place(player, 198, 0.25, CONFIG.maxSpeed * 0.82);
    player.lap = 2; player.item = "firework"; player.drifting = true; player.driftCharge = 1.25; player.boost = 0.5;
    const ahead = [[201, -0.3], [205, 0.4], [209, -0.1]];
    rivals.forEach((r, i) => { if (i < 3) place(r, ahead[i][0], ahead[i][1], CONFIG.maxSpeed * 0.8); else place(r, 150 + i * 3, 0, CONFIG.maxSpeed * 0.7); r.lap = 2; });
    state.banner = "";
  } else if (n === 3) {
    place(player, 430, 0.05, CONFIG.maxSpeed * 0.95);
    player.lap = 3; player.item = null; player.boost = 1.0;
    rivals.forEach((r, i) => {
      if (i === 0) { place(r, 433, 0.15, CONFIG.maxSpeed * 0.4); r.spin = 0.7; }
      else if (i === 1) place(r, 438, -0.4, CONFIG.maxSpeed * 0.85);
      else place(r, 395 + i * 4, 0, CONFIG.maxSpeed * 0.75);
      r.lap = 3;
    });
    state.itemState.oils.push({ z: 432 * segLen, offset: 0.55, owner: rivals[2], lap: 3 });
    state.banner = "FINAL LAP";
  } else if (n === 4) {
    place(player, total - 4, 0, CONFIG.maxSpeed * 0.7);
    player.lap = 3; player.finished = true;
    player.lapTimes = [58.4, 55.1, 53.8];
    rivals.forEach((r, i) => { if (i < 2) { place(r, total - 2 + i, i % 2 ? 0.42 : -0.42, CONFIG.maxSpeed * 0.65); r.lap = 2; } else { place(r, total - 8 - i * 2, i % 2 ? 0.4 : -0.4, CONFIG.maxSpeed * 0.65); r.lap = 3; } });
    state.results = { rank: 1, lapTimes: player.lapTimes, total: 167.3 };
    state.banner = "";
  }
  window.__shotReady = true;
}
