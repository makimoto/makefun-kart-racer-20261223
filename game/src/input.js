// input.js — keyboard state (arrows/WASD, drift, item).
export const input = { up: false, down: false, left: false, right: false, drift: false, itemPressed: false };
const down = {};
export function initInput(onFirst) {
  const map = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ShiftLeft: "drift", ShiftRight: "drift", Space: "drift",
  };
  addEventListener("keydown", (e) => {
    if (onFirst) onFirst();
    if (map[e.code]) { input[map[e.code]] = true; e.preventDefault(); }
    if ((e.code === "Enter" || e.code === "KeyE") && !down[e.code]) input.itemPressed = true;
    down[e.code] = true;
  });
  addEventListener("keyup", (e) => {
    if (map[e.code]) input[map[e.code]] = false;
    down[e.code] = false;
  });
}
export function consumeItemPress() { const v = input.itemPressed; input.itemPressed = false; return v; }
