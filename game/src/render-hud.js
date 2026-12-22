// render-hud.js — position, lap counter, item slot, speed, minimap, banners.
import { ITEMS } from "./config.js";

export function drawHUD(ctx, W, H, s) {
  ctx.save();
  // top bar
  ctx.fillStyle = "rgba(20,16,32,.78)"; ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = "#ffd43b"; ctx.font = "bold 30px sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`POS ${s.rank}/8`, 18, 43);
  ctx.fillStyle = "#fff"; ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(s.lap >= 3 ? `LAP ${Math.min(s.lap,3)}/3` : `LAP ${s.lap}/3`, W / 2, 43);
  ctx.font = "bold 22px sans-serif"; ctx.fillStyle = "#ffa8a8"; ctx.textAlign = "right";
  ctx.fillText(`${Math.round(s.speedKmh)} km/h`, W - 190, 43);
  // item slot
  const ix = W - 170, iy = 76;
  ctx.fillStyle = "rgba(20,16,32,.78)"; roundR(ctx, ix, iy, 152, 92, 10); ctx.fill();
  ctx.strokeStyle = "#ffd43b"; ctx.lineWidth = 3; roundR(ctx, ix, iy, 152, 92, 10); ctx.stroke();
  ctx.fillStyle = "#adb5bd"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ITEM", ix + 76, iy + 22);
  if (s.item) {
    ctx.fillStyle = ITEMS[s.item].color; ctx.beginPath(); ctx.arc(ix + 76, iy + 48, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif";
    ctx.fillText(ITEMS[s.item].name, ix + 76, iy + 84);
  } else {
    ctx.fillStyle = "#868e96"; ctx.font = "bold 12px sans-serif";
    ctx.fillText("drive through", ix + 76, iy + 46); ctx.fillText("a crate!", ix + 76, iy + 64);
  }
  drawMinimap(ctx, W, s);
  // banners
  if (s.banner) {
    ctx.fillStyle = "rgba(20,16,32,.72)"; ctx.fillRect(0, H * 0.30, W, 74);
    ctx.fillStyle = "#ffd43b"; ctx.font = "bold 46px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(s.banner, W / 2, H * 0.30 + 52);
  }
  if (s.countdown > 0) {
    ctx.fillStyle = "rgba(20,16,32,.55)"; ctx.fillRect(0, 0, W, H);
    ctx.font = "bold 130px sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = s.countdown === 0.5 ? "#51cf66" : "#ff6b6b";
    ctx.fillText(s.countdown === 0.5 ? "GO!" : String(Math.ceil(s.countdown)), W / 2, H / 2);
    ctx.fillStyle = "#fff"; ctx.font = "bold 34px sans-serif";
    ctx.fillText("SUNSET DOCKS GP", W / 2, H * 0.24);
    ctx.font = "20px sans-serif";
    ctx.fillText("Arrows/WASD drive · Shift drift · E/Enter item", W / 2, H * 0.72);
  }
  if (s.results) {
    ctx.fillStyle = "rgba(20,16,32,.88)"; roundR(ctx, 34, 148, 500, 296, 16); ctx.fill();
    ctx.strokeStyle = "#ffd43b"; ctx.lineWidth = 4; roundR(ctx, 34, 148, 500, 296, 16); ctx.stroke();
    ctx.fillStyle = "#ffd43b"; ctx.font = "bold 52px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`FINISH — ${ordinal(s.results.rank)}!`, 284, 148 + 70);
    ctx.fillStyle = "#fff"; ctx.font = "bold 26px sans-serif";
    s.results.lapTimes.forEach((t, i) => ctx.fillText(`LAP ${i + 1}  ${fmt(t)}`, 284, 148 + 125 + i * 38));
    ctx.fillText(`TOTAL  ${fmt(s.results.total)}`, 284, 148 + 125 + s.results.lapTimes.length * 38 + 12);
  }
  ctx.restore();
}
function drawMinimap(ctx, W, s) {
  const size = 132, ox = W - 160, oy = 186;
  ctx.fillStyle = "rgba(20,16,32,.66)"; roundR(ctx, ox - 8, oy - 8, size + 16, size + 16, 10); ctx.fill();
  const pts = s.outline; if (!pts || !pts.length) return;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const sc = size / Math.max(maxX - minX, maxY - minY);
  const px = (x) => ox + (x - minX) * sc, py = (y) => oy + (y - minY) * sc;
  if (s.shortcut) { const a = pts[s.shortcut.from], b = pts[s.shortcut.to]; ctx.strokeStyle = "#ffd43b"; ctx.lineWidth = 2; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(px(a[0]), py(a[1])); ctx.lineTo(px(b[0]), py(b[1])); ctx.stroke(); ctx.setLineDash([]); }
  ctx.strokeStyle = "#ffe8a3"; ctx.lineWidth = 3; ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y)));
  ctx.closePath(); ctx.stroke();
  for (const d of s.dots) {
    ctx.fillStyle = d.color; ctx.beginPath();
    ctx.arc(px(d.x), py(d.y), d.me ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
    if (d.me) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); }
  }
}
function ordinal(n) { return n === 1 ? "1ST" : n === 2 ? "2ND" : n === 3 ? "3RD" : `${n}TH`; }
function fmt(t) { const m = Math.floor(t / 60), ss = (t % 60).toFixed(1); return `${m}:${ss.padStart(4, "0")}`; }
function roundR(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
export { ordinal, fmt };
