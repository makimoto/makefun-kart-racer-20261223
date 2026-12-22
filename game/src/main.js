// main.js — race orchestration: state, laps, ranking, rendering, shots.
import { CONFIG } from "./config.js";
import { buildTrack, findSegment, trackOutline, SHORTCUT_MAP } from "./track.js";
import { makeKart, updateKartPhysics, wrapPosition } from "./physics.js";
import { updateAI, rubberBand, aiMaybeUseItem } from "./ai.js";
import { makeItemState, tryPickup, useItem, updateItems } from "./items.js";
import { renderScene } from "./render-road.js";
import { drawKart } from "./render-karts.js";
import { drawHUD } from "./render-hud.js";
import { input, initInput, consumeItemPress } from "./input.js";
import { audioStart, engineSound, sfx } from "./audio.js";
import { applyShotScene } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;

const { segments, trackLength, hairpinStart, hairpinEnd } = buildTrack();
const outline = trackOutline(segments);
const segLen = CONFIG.segmentLength;

const player = makeKart(CONFIG.kartColors[0], "YOU", true);
player.gridNo = 8;
const rivals = [];
for (let i = 1; i < 8; i++) {
  const k = makeKart(CONFIG.kartColors[i], CONFIG.kartNames[i], false);
  k.gridNo = i; k.skill = 0.86 + (i % 4) * 0.035;
  rivals.push(k);
}
const allKarts = [player, ...rivals];
const state = {
  mode: "countdown", countdown: 3.2, raceTime: 0, banner: "", bannerT: 0,
  itemState: makeItemState(), results: null, shotLights: false,
  player, rivals, segments,
};
window.__state = state;

// Grid start: rows ahead of the player (player starts 8th).
function resetGrid() {
  const rows = [[13, 0], [10, -0.45], [10, 0.45], [7, -0.45], [7, 0.45], [4, -0.45], [4, 0.45]];
  rivals.forEach((r, i) => { r.position = rows[i][0] * segLen; r.offset = rows[i][1]; r.speed = 0; r.lap = 1; });
  player.position = 1 * segLen; player.offset = 0; player.speed = 0; player.lap = 1;
}
resetGrid();

function progress(k) { return (k.lap - 1) * trackLength + k.position; }
function rankOf(kart) {
  const p = progress(kart);
  return 1 + allKarts.filter((k) => k !== kart && progress(k) > p).length;
}

function handleLap(kart, now) {
  const t = now - kart.lapStart;
  if (kart.lapStart > 0) kart.lapTimes.push(t);
  kart.lapStart = now;
  if (kart.lap >= CONFIG.laps) {
    kart.finished = true; kart.finishTime = now;
    if (kart.isPlayer) {
      state.results = { rank: rankOf(kart), lapTimes: kart.lapTimes.slice(0, 3), total: kart.lapTimes.reduce((a, b) => a + b, 0) };
      sfx("fanfare");
    }
  } else {
    kart.lap += 1;
    if (kart.isPlayer && kart.lap === CONFIG.laps) { state.banner = "FINAL LAP"; state.bannerT = 2.2; }
    if (kart.isPlayer && kart.lap === 2) { state.banner = "LAP 2"; state.bannerT = 1.6; }
  }
}

let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  if (state.frozen) dt = 0;
  if (state.mode === "countdown") {
    const prev = Math.ceil(state.countdown);
    state.countdown -= dt;
    if (Math.ceil(state.countdown) !== prev && state.countdown > 0) sfx("beep");
    if (state.countdown <= 0) { state.mode = "race"; sfx("go"); allKarts.forEach((k) => { k.lapStart = now; }); }
    dt = 0;
  } else {
    state.raceTime += dt;
  }
  if (state.bannerT > 0) { state.bannerT -= dt; if (state.bannerT <= 0) state.banner = ""; }

  // --- update ---
  if (dt > 0) {
    const pSeg = findSegment(segments, player.position);
    const res = updateKartPhysics(player, dt, state.mode === "race" ? input : {}, pSeg, trackLength, state.raceTime);
    if (res && res.onPier) player._onPier = true;
    // pier shortcut exit: crossing hairpinEnd segment boundary on planks
    if (res) {
      const prevIdx = ((res.prevSeg % segments.length) + segments.length) % segments.length;
      const curIdx = ((res.curSeg % segments.length) + segments.length) % segments.length;
      if (player._onPier && prevIdx === hairpinEnd % segments.length && curIdx !== prevIdx && player.pierUsedLap !== player.lap) {
        player.position += segLen * 14; // skip the hairpin tip — the shortcut pays
        player.pierUsedLap = player.lap; player._onPier = false;
        state.banner = "PIER SHORTCUT!"; state.bannerT = 1.4;
      }
      if (!segments[curIdx]?.pier) player._onPier = segments[prevIdx]?.pier && player._onPier;
    }
    if (wrapPosition(player, trackLength)) handleLap(player, state.raceTime);
    tryPickup(player, findSegment(segments, player.position), rankOf(player)) && sfx("pickup");
    if (consumeItemPress() && player.item) { const u = useItem(player, state.itemState, allKarts, trackLength); if (u) sfx(u.sound); }
    for (const r of rivals) {
      const seg = findSegment(segments, r.position);
      updateAI(r, dt, seg, state.itemState, allKarts, trackLength, state.raceTime);
      if (wrapPosition(r, trackLength)) handleLap(r, state.raceTime);
      tryPickup(r, seg, rankOf(r));
      aiMaybeUseItem(r, state.itemState, allKarts, trackLength);
    }
    rubberBand(allKarts, player);
    updateItems(state.itemState, dt, allKarts, (hit) => { if (hit.isPlayer || hit === player) sfx("spin"); else sfx("pop"); });
    engineSound(player.speed / CONFIG.maxSpeed);
    if (player.drifting && Math.random() < 0.3) sfx("screech");
  } else {
    consumeItemPress();
  }

  // assign karts to segments for rendering
  for (const s of segments) s.karts = [];
  for (const k of allKarts) { if (!k.isPlayer) findSegment(segments, k.position).karts.push(k); }

  // --- render ---
  const pSeg = findSegment(segments, player.position);
  renderScene(ctx, W, H, {
    segments, position: (player.lap - 1) * trackLength + player.position, playerX: player.offset,
    playerSegment: pSeg, oils: state.itemState.oils,
  }, drawKart);
  // player kart (chase centre, large)
  const tilt = (input.left ? -1 : input.right ? 1 : 0) + (player.drifting ? player.driftDir * 0.7 : 0);
  drawKart(ctx, W / 2 - player.offset * 60 + tilt * 6, H - 26, 240, player, { tilt, number: 8, boost: player.boost > 0, drift: player.drifting });
  // start lights overlay for shot 1 / countdown
  if (state.shotLights || state.mode === "countdown") drawStartLights(ctx, W);
  // minimap dots
  const dots = allKarts.map((k) => {
    const frac = ((progress(k) % trackLength) + trackLength) % trackLength / trackLength;
    const pt = outline[Math.floor(frac * outline.length) % outline.length];
    return { x: pt[0], y: pt[1], color: k.color, me: k.isPlayer };
  });
  drawHUD(ctx, W, H, {
    rank: rankOf(player), lap: Math.min(player.lap, 3), speedKmh: player.speed / CONFIG.maxSpeed * 168,
    item: player.item, outline, dots, shortcut: SHORTCUT_MAP,
    banner: state.banner, countdown: state.mode === "countdown" ? state.countdown : 0,
    results: state.results,
  });
  requestAnimationFrame(frame);
}

function drawStartLights(ctx, W) {
  const y = 120;
  ctx.fillStyle = "rgba(20,16,32,.85)"; ctx.fillRect(W / 2 - 130, y, 260, 64);
  const lit = state.mode === "countdown" ? (state.countdown > 2 ? 1 : state.countdown > 1 ? 2 : 3) : 3;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lit ? "#ff3b30" : "#5a2b2b";
    ctx.beginPath(); ctx.arc(W / 2 - 70 + i * 70, y + 32, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffd43b"; ctx.lineWidth = 3; ctx.stroke();
  }
}

initInput(() => audioStart());
const shot = new URLSearchParams(location.search).get("shot");
if (shot) { state.frozen = true;
  applyShotScene(state, parseInt(shot, 10));
  // render two frames so __shotReady scene is fully drawn
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}
requestAnimationFrame(frame);
