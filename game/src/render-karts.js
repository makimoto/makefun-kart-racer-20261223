// render-karts.js — kart sprites (drawn, original), spin/boost/drift states.
export function drawKart(ctx, x, yBase, w, kart, opts = {}) {
  const h = w * 0.62;
  ctx.save();
  ctx.translate(x, yBase);
  if (kart.spin > 0 || opts.spinning) ctx.rotate(Math.sin((opts.spinPhase || 2.2)) * 0.9);
  if (opts.tilt) ctx.rotate(opts.tilt * 0.10);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  // boost flames
  if (kart.boost > 0 || opts.boost) {
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath(); ctx.moveTo(-w * 0.28, -h * 0.10); ctx.lineTo(-w * 0.10, -h * 0.34); ctx.lineTo(0, -h * 0.02); ctx.closePath(); ctx.fill();
    // flames point down-screen (behind kart, toward viewer bottom) — draw at rear bottom
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath(); ctx.moveTo(-w * 0.30, -h * 0.02); ctx.lineTo(0, h * 0.30); ctx.lineTo(w * 0.30, -h * 0.02); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath(); ctx.moveTo(-w * 0.16, -h * 0.02); ctx.lineTo(0, h * 0.18); ctx.lineTo(w * 0.16, -h * 0.02); ctx.closePath(); ctx.fill();
  }
  // drift sparks
  if (kart.drifting || opts.drift) {
    ctx.fillStyle = kart.driftCharge >= 1.15 ? "#ff7a1a" : "#4dabf7";
    for (let i = 0; i < 6; i++) {
      const sx = (Math.random() - 0.5) * w * 0.9, sy = -Math.random() * h * 0.12;
      ctx.fillRect(sx, sy, Math.max(2, w * 0.05), Math.max(2, w * 0.05));
    }
  }
  // wheels
  ctx.fillStyle = "#212529";
  for (const [wx, wy, ww] of [[-0.48, -0.16, 0.20], [0.48, -0.16, 0.20], [-0.44, -0.52, 0.16], [0.44, -0.52, 0.16]]) {
    ctx.beginPath(); ctx.ellipse(w * wx, h * wy, w * ww * 0.5, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  }
  // body (chase view: rear of kart)
  ctx.fillStyle = kart.color;
  roundRect(ctx, -w * 0.42, -h * 0.78, w * 0.84, h * 0.62, w * 0.10); ctx.fill();
  ctx.fillStyle = shade(kart.color, -28);
  roundRect(ctx, -w * 0.42, -h * 0.34, w * 0.84, h * 0.18, w * 0.06); ctx.fill();
  // seat + driver helmet
  ctx.fillStyle = "#343a40"; roundRect(ctx, -w * 0.20, -h * 0.86, w * 0.40, h * 0.34, w * 0.08); ctx.fill();
  ctx.fillStyle = "#f1f3f5"; ctx.beginPath(); ctx.arc(0, -h * 0.92, w * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(0, -h * 0.96, w * 0.15, Math.PI, Math.PI * 2); ctx.fill();
  // number plate
  ctx.fillStyle = "#fff"; roundRect(ctx, -w * 0.13, -h * 0.60, w * 0.26, h * 0.26, 3); ctx.fill();
  ctx.fillStyle = "#212529"; ctx.font = `bold ${Math.max(5, w * 0.18)}px sans-serif`; ctx.textAlign = "center";
  ctx.fillText(String(opts.number || ""), 0, -h * 0.40);
  ctx.restore();
  if ((kart.spin > 0 || opts.spinning) && w > 40) {
    ctx.save(); ctx.translate(x, yBase - h * 1.25);
    ctx.fillStyle = "#ffd43b"; ctx.font = `bold ${Math.max(10, w * 0.22)}px sans-serif`; ctx.textAlign = "center";
    ctx.fillText("★ SPIN! ★", 0, 0); ctx.restore();
  }
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return `rgb(${r},${g},${b})`;
}
