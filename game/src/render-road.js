// render-road.js — pseudo-3D road renderer (classic segment projection),
// sunset harbour scenery, gantry, item crates and oil slicks.
import { CONFIG } from "./config.js";
function findSeg(segments, z) { const n = segments.length; const i = Math.floor(z / CONFIG.segmentLength); return segments[((i % n) + n) % n]; }
const ROAD_WIDTH = 2200;
const CAMERA_DEPTH = 0.84;

function project(p, cameraX, cameraY, cameraZ, zOffset, W, H) {
  const wz = p.worldZ + (zOffset || 0);
  p.camX = p.worldX - cameraX;
  p.camY = p.worldY - cameraY;
  p.camZ = wz - cameraZ;
  p.scale = p.camZ > 0 ? CAMERA_DEPTH / p.camZ : 0;
  p.screenX = Math.round(W / 2 - p.scale * p.camX * W / 2);
  p.screenY = Math.round(H / 2 - p.scale * p.camY * H / 2);
  p.screenW = Math.round(p.scale * ROAD_WIDTH * W / 2);
}
function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawSky(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.55);
  g.addColorStop(0, "#31135e"); g.addColorStop(0.5, "#b83a5e");
  g.addColorStop(0.8, "#ff7a1a"); g.addColorStop(1, "#ffd23f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,210,63,.35)";
  ctx.beginPath(); ctx.arc(W * 0.70, H * 0.34, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(W * 0.70, H * 0.34, 50, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0b7285"; ctx.fillRect(W * 0.52, H * 0.44, W * 0.48, H * 0.07);
  ctx.fillStyle = "#15aabf"; ctx.fillRect(W * 0.52, H * 0.44, W * 0.48, 3);
  // distant cranes silhouette
  ctx.fillStyle = "rgba(30,20,50,.55)";
  for (const cx of [0.08, 0.22, 0.38]) {
    ctx.fillRect(W * cx, H * 0.30, 6, H * 0.16);
    ctx.fillRect(W * cx, H * 0.30, W * 0.10, 6);
  }
}

// Renders road + scenery + crates + oils + rival karts. view:
// {segments, position, playerX, playerSegment, playerY, oils, drawKartKart(kart,x,y,w,opts)}
export function renderScene(ctx, W, H, view, drawKartFn) {
  const { segments, position, playerX } = view;
  const segLen = CONFIG.segmentLength;
  // Camera sits behind the player kart (playerZ = cameraHeight * cameraDepth),
  // so karts a few segments ahead are on screen, as in classic segment racers.
  const camPos = position - CONFIG.cameraHeight * CAMERA_DEPTH;
  const baseFloat = Math.floor(camPos / segLen);
  const N = segments.length;
  const base = segments[((baseFloat % N) + N) % N];
  const basePct = (((camPos % segLen) + segLen) % segLen) / segLen;
  const pSeg = view.playerSegment;
  const pPct = (((position % segLen) + segLen) % segLen) / segLen;
  const playerY = pSeg.y0 + (pSeg.y1 - pSeg.y0) * pPct;
  drawSky(ctx, W, H);
  let maxY = H;
  let x = 0, dx = -(base.curve * basePct);
  const drawn = [];
  for (let n = 0; n < CONFIG.drawDistance; n++) {
    const unwrapped = baseFloat + n;
    const seg = segments[((unwrapped % N) + N) % N];
    seg.looped = unwrapped !== seg.index;
    seg.clip = maxY;
    const zOff = (unwrapped - seg.index) * segLen;
    seg.p1 = { worldX: 0, worldY: seg.y0, worldZ: seg.index * segLen };
    seg.p2 = { worldX: 0, worldY: seg.y1, worldZ: (seg.index + 1) * segLen };
    project(seg.p1, playerX * ROAD_WIDTH - x, playerY + CONFIG.cameraHeight, camPos, zOff, W, H);
    project(seg.p2, playerX * ROAD_WIDTH - x - dx, playerY + CONFIG.cameraHeight, camPos, zOff, W, H);
    x += dx; dx += seg.curve;
    if (seg.p1.camZ <= CAMERA_DEPTH || seg.p2.screenY >= seg.p1.screenY || seg.p2.screenY >= maxY) continue;
    drawSegment(ctx, W, seg, seg.index % 6 < 3);
    maxY = seg.p1.screenY;
    drawn.push(seg);
  }
  // far-to-near: scenery, crates, oils, rival karts
  for (let i = drawn.length - 1; i >= 0; i--) {
    const seg = drawn[i];
    drawScenery(ctx, seg);
    drawCrates(ctx, seg);
    drawOils(ctx, seg, view.oils);
    if (seg.finish) drawGantry(ctx, seg);
    for (const kart of seg.karts || []) {
      if (kart.isPlayer) continue;
      const pct = (((kart.position % segLen) + segLen) % segLen) / segLen;
      const cx = seg.p1.screenX + (seg.p2.screenX - seg.p1.screenX) * pct;
      const sw = seg.p1.screenW + (seg.p2.screenW - seg.p1.screenW) * pct;
      const kx = cx + sw * kart.offset;
      const ky = seg.p1.screenY + (seg.p2.screenY - seg.p1.screenY) * pct;
      const kw = Math.max(6, sw * 0.34);
      if (ky - kw * 0.5 < seg.clip + kw) drawKartFn(ctx, kx, ky, kw, kart, { number: kart.gridNo, spinning: kart.spin > 0 });
    }
  }
  return playerY;
}

function drawSegment(ctx, W, seg, alt) {
  const { p1, p2 } = seg;
  const y1 = p1.screenY, y2 = p2.screenY;
  ctx.fillStyle = alt ? "#6b5138" : "#634b34";
  ctx.fillRect(0, y2, W, y1 - y2);
  const r1 = p1.screenW / 6, r2 = p2.screenW / 6;
  if (seg.pier) {
    polygon(ctx, p1.screenX - p1.screenW * 1.0, y1, p1.screenX - p1.screenW * 0.12, y1, p2.screenX - p2.screenW * 0.12, y2, p2.screenX - p2.screenW * 1.0, y2, alt ? "#d9a066" : "#c9975c");
    ctx.fillStyle = "rgba(11,114,133,.8)";
    if (p1.screenW > 30) ctx.fillRect(0, y2, Math.max(0, p1.screenX - p1.screenW * 1.6), Math.max(1, y1 - y2));
  }
  polygon(ctx, p1.screenX - p1.screenW - r1, y1, p1.screenX - p1.screenW, y1, p2.screenX - p2.screenW, y2, p2.screenX - p2.screenW - r2, y2, alt ? "#e33b2f" : "#f8f9fa");
  polygon(ctx, p1.screenX + p1.screenW + r1, y1, p1.screenX + p1.screenW, y1, p2.screenX + p2.screenW, y2, p2.screenX + p2.screenW + r2, y2, alt ? "#e33b2f" : "#f8f9fa");
  polygon(ctx, p1.screenX - p1.screenW, y1, p1.screenX + p1.screenW, y1, p2.screenX + p2.screenW, y2, p2.screenX - p2.screenW, y2, alt ? "#f2ead8" : "#eadfc9");
  if (!alt) polygon(ctx, p1.screenX - p1.screenW * 0.035, y1, p1.screenX + p1.screenW * 0.035, y1, p2.screenX + p2.screenW * 0.035, y2, p2.screenX - p2.screenW * 0.035, y2, "#ffffff");
  if (seg.finish) {
    for (let c = 0; c < 12; c++) {
      const xa = p1.screenX - p1.screenW + (2 * p1.screenW * c) / 12;
      const xb = p1.screenX - p1.screenW + (2 * p1.screenW * (c + 1)) / 12;
      ctx.fillStyle = c % 2 ? "#111" : "#fff";
      ctx.fillRect(Math.min(xa, xb), y1 - Math.max(2, p1.screenW * 0.05), Math.abs(xb - xa) + 1, Math.max(2, p1.screenW * 0.05));
    }
  }
}

function drawGantry(ctx, seg) {
  const { p1 } = seg;
  if (p1.screenW < 60) return;
  const topY = p1.screenY - p1.screenW * 0.95;
  ctx.fillStyle = "#212529";
  ctx.fillRect(p1.screenX - p1.screenW * 1.12, topY, Math.max(3, p1.screenW * 0.06), p1.screenY - topY);
  ctx.fillRect(p1.screenX + p1.screenW * 1.06, topY, Math.max(3, p1.screenW * 0.06), p1.screenY - topY);
  ctx.fillStyle = "#212529"; ctx.fillRect(p1.screenX - p1.screenW * 1.12, topY, p1.screenW * 2.24, Math.max(4, p1.screenW * 0.16));
  ctx.fillStyle = "#ffd43b"; ctx.font = `bold ${Math.max(7, p1.screenW * 0.11)}px sans-serif`; ctx.textAlign = "center";
  ctx.fillText("SUNSET DOCKS GP", p1.screenX, topY + Math.max(6, p1.screenW * 0.12));
  // checker strip on gantry
  for (let c = 0; c < 16; c++) { ctx.fillStyle = c % 2 ? "#111" : "#fff"; ctx.fillRect(p1.screenX - p1.screenW * 1.12 + (p1.screenW * 2.24 * c) / 16, topY - Math.max(3, p1.screenW * 0.07), (p1.screenW * 2.24) / 16 + 1, Math.max(3, p1.screenW * 0.07)); }
}

function drawScenery(ctx, seg) {
  const { p1 } = seg; if (!p1 || p1.screenW < 4) return;
  for (const s of seg.sprites) {
    const sx = p1.screenX + s.offset * p1.screenW * 1.25;
    const h = Math.min(250, p1.screenW * 1.15); const yB = p1.screenY;
    if (p1.screenW > 1400) continue;
    if (h < 10 || sx < -300 || sx > 1600) continue;
    if (s.kind === "crane") {
      ctx.strokeStyle = "#212529"; ctx.lineWidth = Math.max(2, h / 26);
      ctx.beginPath(); ctx.moveTo(sx - h * 0.28, yB); ctx.lineTo(sx - h * 0.28, yB - h); ctx.lineTo(sx + h * 0.6, yB - h); ctx.moveTo(sx + h * 0.22, yB); ctx.lineTo(sx + h * 0.22, yB - h * 0.82); ctx.stroke();
      ctx.fillStyle = "#f2b01e"; ctx.fillRect(sx + h * 0.34, yB - h * 0.8, h * 0.15, h * 0.13);
    } else if (s.kind === "containers") {
      const cols = ["#e33b2f", "#1f8ac0", "#37b24d", "#f2b01e"]; const w = h * 0.95, ch = h / 3.2;
      for (let i = 0; i < 3; i++) { ctx.fillStyle = cols[(i + seg.index) % 4]; ctx.fillRect(sx - w / 2, yB - ch * (i + 1), w, ch - 2); }
    } else if (s.kind === "lighthouse") {
      ctx.fillStyle = "#f1f3f5"; ctx.fillRect(sx - h * 0.08, yB - h, h * 0.16, h);
      ctx.fillStyle = "#e33b2f"; ctx.fillRect(sx - h * 0.08, yB - h * 0.7, h * 0.16, h * 0.15); ctx.fillRect(sx - h * 0.08, yB - h * 0.35, h * 0.16, h * 0.15);
      ctx.fillStyle = "#ffd43b"; ctx.beginPath(); ctx.arc(sx, yB - h * 1.03, h * 0.06, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = "#343a40"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, yB); ctx.lineTo(sx, yB - h * 0.5); ctx.stroke();
      ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.arc(sx, yB - h * 0.52, Math.max(2, h * 0.045), 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawCrates(ctx, seg) {
  const { p1 } = seg; if (!p1 || p1.screenW < 6) return;
  for (const c of seg.crates) {
    if (c.taken) continue;
    const sx = p1.screenX + c.offset * p1.screenW;
    const s = Math.max(3, p1.screenW * 0.20); const y = p1.screenY;
    ctx.save(); ctx.shadowColor = "#ffd43b"; ctx.shadowBlur = Math.min(24, s * 0.6);
    ctx.fillStyle = "#ffd43b"; ctx.fillRect(sx - s / 2, y - s, s, s);
    ctx.shadowBlur = 0; ctx.fillStyle = "#e8590c"; ctx.fillRect(sx - s / 2, y - s * 0.6, s, s * 0.22);
    ctx.fillStyle = "#212529"; ctx.font = `bold ${Math.max(5, s * 0.52)}px sans-serif`; ctx.textAlign = "center";
    ctx.fillText("?", sx, y - s * 0.18); ctx.restore();
  }
}
function drawOils(ctx, seg, oils) {
  const { p1 } = seg; if (!p1) return;
  for (const o of oils || []) {
    if (Math.floor(o.z / CONFIG.segmentLength) % 100000 !== seg.index) continue;
    const sx = p1.screenX + o.offset * p1.screenW; const w = Math.max(3, p1.screenW * 0.3);
    ctx.fillStyle = "rgba(20,20,30,.75)";
    ctx.beginPath(); ctx.ellipse(sx, p1.screenY - 1, w / 2, w / 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(120,160,255,.5)";
    ctx.beginPath(); ctx.ellipse(sx - w * 0.15, p1.screenY - 2, w / 5, w / 10, 0, 0, Math.PI * 2); ctx.fill();
  }
}
export { ROAD_WIDTH };
