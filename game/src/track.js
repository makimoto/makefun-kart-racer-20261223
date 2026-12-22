// track.js — builds the harbour circuit as pseudo-3D road segments.
// One lap: dock straight, crane S-curves, hairpin (with pier shortcut),
// lighthouse climb, container chicane, finish straight.
import { CONFIG } from "./config.js";

export function buildTrack() {
  const segments = [];
  let lastY = 0;
  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n, curve, y0: lastY, y1: y,
      sprites: [], crates: [], karts: [],
      pier: false, finish: false, start: false,
    });
    lastY = y;
  }
  function addRoad(enter, hold, leave, curve, dy = 0) {
    const startY = lastY, endY = startY + dy * CONFIG.segmentLength / 100 * 10;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSegment(easeIn(n, enter) * curve, interp(startY, endY, n / total));
    for (let n = 0; n < hold; n++) addSegment(curve, interp(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n++) addSegment(curve - easeInOut(n, leave) * curve, interp(startY, endY, (enter + hold + n) / total));
  }
  const easeIn = (n, t) => (n / t) * (n / t);
  const easeInOut = (n, t) => 0.5 - Math.cos((n / t) * Math.PI) / 2;
  const interp = (a, b, t) => a + (b - a) * t;

  addRoad(25, 25, 25, 0);            // dock straight (start/finish)
  addRoad(30, 30, 30, 2);            // crane curve right
  addRoad(25, 25, 25, -3);           // S left
  addRoad(20, 20, 20, 3);            // S right
  addRoad(35, 40, 35, -5);           // hairpin left (pier shortcut inside)
  addRoad(20, 25, 20, 1, 18);        // lighthouse climb
  addRoad(25, 25, 25, -2, -18);      // descent
  addRoad(20, 20, 20, 4);            // container chicane right
  addRoad(20, 20, 20, -4);           // chicane left
  addRoad(30, 30, 30, 0);            // finish straight

  const total = segments.length;
  for (let i = 0; i < 12; i++) segments[i].start = true;
  segments[0].finish = true;
  // Pier shortcut: inside of the hairpin. Segments in the hairpin band get
  // a plank lane on the left; ending the band on the planks skips ahead.
  const hairpinStart = 300, hairpinEnd = 410; // hairpin is the 5th addRoad block (300-409)
  for (let i = hairpinStart; i < Math.min(hairpinEnd, total); i++) segments[i].pier = true;
  // Scenery + item crates on the racing line.
  const sceneryKinds = ["crane", "containers", "lighthouse", "crane", "containers", "lamp"];
  for (let i = 10; i < total; i += 9) {
    const side = i % 18 < 9 ? -1 : 1;
    segments[i].sprites.push({ kind: sceneryKinds[(i / 9 | 0) % sceneryKinds.length], offset: side * (2.6 + (i % 3) * 0.5) });
  }
  for (let i = 26; i < total; i += 44) {
    segments[i].crates.push({ offset: -0.35, taken: false });
    segments[i].crates.push({ offset: 0.35, taken: false });
  }
  return { segments, trackLength: total * CONFIG.segmentLength, hairpinStart, hairpinEnd };
}

export function findSegment(segments, z) {
  const len = CONFIG.segmentLength;
  const idx = Math.floor(z / len) % segments.length;
  return segments[(idx + segments.length) % segments.length];
}

// Minimap outline: a closed schematic of the harbour circuit (the pseudo-3D
// road itself is an open ribbon; the map is a stylised closed loop with a
// pinch at the hairpin). Points are ordered by race progress.
export function trackOutline(segments) {
  const pts = [];
  const N = 120;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    // harbour loop: wide oval, pinched on the left (hairpin), bump top-right (climb)
    let r = 100 + 16 * Math.sin(a * 2 + 0.6) + 8 * Math.cos(a * 3);
    if (a > Math.PI * 0.85 && a < Math.PI * 1.2) r -= 26 * Math.sin((a - Math.PI * 0.85) / (Math.PI * 0.35) * Math.PI);
    pts.push([Math.cos(a) * r * 1.25, Math.sin(a) * r]);
  }
  return pts;
}
export const SHORTCUT_MAP = { from: 47, to: 61 }; // outline indices joined by the pier chord
