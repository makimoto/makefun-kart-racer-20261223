// audio.js — WebAudio synth only: engine, drift, boost, pop, spin, jingle, fanfare.
let ac = null, engineOsc = null, engineGain = null;
function ensure() {
  if (ac) return true;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ac.createOscillator(); engineGain = ac.createGain();
    engineOsc.type = "sawtooth"; engineOsc.frequency.value = 60; engineGain.gain.value = 0.0;
    engineOsc.connect(engineGain).connect(ac.destination); engineOsc.start();
    return true;
  } catch { return false; }
}
export function audioStart() { ensure(); if (ac && ac.state === "suspended") ac.resume(); }
export function engineSound(speedPct) {
  if (!ac || !engineOsc) return;
  engineOsc.frequency.value = 55 + speedPct * 130;
  engineGain.gain.value = 0.015 + speedPct * 0.02;
}
function blip(freq, dur, type = "square", vol = 0.08, when = 0) {
  if (!ensure()) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
export function sfx(name) {
  if (!ac) return;
  if (name === "beep") blip(440, 0.16);
  if (name === "go") blip(880, 0.3);
  if (name === "boost") { blip(220, 0.35, "sawtooth", 0.06); blip(440, 0.35, "sawtooth", 0.05, 0.05); }
  if (name === "pop") { blip(1200, 0.08); blip(300, 0.2, "triangle", 0.1, 0.06); }
  if (name === "drop") blip(180, 0.18, "triangle", 0.09);
  if (name === "spin") { blip(700, 0.12); blip(500, 0.12, "square", 0.08, 0.1); blip(320, 0.2, "square", 0.08, 0.2); }
  if (name === "pickup") { blip(660, 0.09); blip(990, 0.14, "square", 0.08, 0.08); }
  if (name === "fanfare") { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.28, "square", 0.08, i * 0.14)); }
  if (name === "screech") blip(1400, 0.1, "sawtooth", 0.02);
}
