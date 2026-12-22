// config.js — single source of truth for SUNSET DOCKS GP tuning.
export const CONFIG = {
  laps: 3,
  fieldSize: 8,
  segmentLength: 200,
  rumbleLength: 3,
  drawDistance: 90,
  cameraHeight: 1050,
  centrifugal: 0.31,
  maxSpeed: 12000,
  accel: 2400,
  braking: -5200,
  decel: -900,
  offRoadDecel: -4200,
  offRoadLimit: 3000,
  driftChargeTime: 0.85,
  driftBoostTime: 0.9,
  pepperBoostTime: 1.6,
  spinTime: 1.0,
  itemWeightsBehind: { pepper: 0.5, firework: 0.3, oil: 0.2 },
  itemWeightsAhead: { pepper: 0.2, firework: 0.35, oil: 0.45 },
  kartColors: ["#e33b2f", "#1f8ac0", "#f2b01e", "#37b24d", "#9775fa", "#ff7a1a", "#e64980", "#22b8cf"],
  kartNames: ["YOU", "AZURE", "SOL", "VERDE", "VIOLET", "EMBER", "ROSE", "CYAN"],
};
export const ITEMS = {
  pepper: { name: "PEPPER TURBO", color: "#ff3b1f" },
  firework: { name: "FIREWORK", color: "#ffd43b" },
  oil: { name: "OIL DRUM", color: "#343a40" },
};
