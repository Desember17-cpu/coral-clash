// input.js — keyboard P1/P2 + mouse menu/pause, dengan input buffering.
// P1: A/D gerak, W lompat, S block, F pukul, G jurus.
// P2: panah gerak/lompat/block, K pukul, L jurus. Mouse: klik menu/pause.

const BUFFER_FRAMES = 9; // serangan yang ditekan sedikit lebih awal tetap keluar

export function createInput() {
  const down = new Set();
  const pressed = new Map(); // code -> frame ditekan
  let frame = 0;
  let mouseClick = null; // {x, y} klik terakhir (koordinat canvas)
  let pausePressed = false;

  function key(e) { return e.code; }

  window.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      down.add(e.code);
      pressed.set(e.code, frame);
      if (e.code === "KeyP" || e.code === "Escape") pausePressed = true;
    }
  });
  window.addEventListener("keyup", (e) => down.delete(e.code));
  window.addEventListener("blur", () => down.clear());

  return {
    tick() { frame++; },
    clear() { pressed.clear(); mouseClick = null; },
    get frame() { return frame; },
    clickAt(canvas) {
      canvas.addEventListener("click", (e) => {
        const r = canvas.getBoundingClientRect();
        mouseClick = { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
      });
    },
    takeClick() { const c = mouseClick; mouseClick = null; return c; },
    takePause() { const p = pausePressed; pausePressed = false; return p; },
    anyKey() { return pressed.size > 0; },
    consume(code) {
      const t = pressed.get(code);
      if (t !== undefined && frame - t <= BUFFER_FRAMES) { pressed.delete(code); return true; }
      if (t !== undefined && frame - t > BUFFER_FRAMES) pressed.delete(code);
      return false;
    },
    // Snapshot per petarung untuk satu frame tanding.
    fighterInput(which) {
      if (which === 1) {
        return {
          move: (down.has("KeyD") ? 1 : 0) - (down.has("KeyA") ? 1 : 0),
          jump: this.consume("KeyW"),
          block: down.has("KeyS"),
          jab: this.consume("KeyF"),
          special: this.consume("KeyG"),
        };
      }
      return {
        move: (down.has("ArrowRight") ? 1 : 0) - (down.has("ArrowLeft") ? 1 : 0),
        jump: this.consume("ArrowUp"),
        block: down.has("ArrowDown"),
        jab: this.consume("KeyK"),
        special: this.consume("KeyL"),
      };
    },
  };
}
