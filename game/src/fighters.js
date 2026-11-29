// fighters.js — data petarung CORAL CLASH (Penjaga Terumbu vs Belut Dalam).
// Satu-satunya sumber data petarung: jurus, reach, recovery, warna, siluet.
// Logika tanding tinggal di combat.js; gambar tinggal di render.js.

export const ARENA = { width: 1280, height: 800, floorY: 700, left: 70, right: 1210 };

// Tuning per varian tangga duel (dipilih lewat ?variant=A|B; default A).
// A: panggung biru dalam, thrust panjang, kamera goyang kuat.
// B: panggung senja karang, jab lebih cepat pulih, kamera denyut zoom.
export const VARIANTS = {
  A: {
    label: "Deep Reef",
    palette: "deep",
    thrustRange: 150, jabRecovery: 8, whipRecovery: 10,
    shake: 6, zoomPulse: 0, lunge: 26,
  },
  B: {
    label: "Coral Dusk",
    palette: "dusk",
    thrustRange: 165, jabRecovery: 6, whipRecovery: 8,
    shake: 3, zoomPulse: 0.012, lunge: 30,
  },
};

export function variantOf(params) {
  const v = (params.get("variant") || "A").toUpperCase();
  return VARIANTS[v] ? v : "A";
}

// Satu jurus: startup/active/recovery dalam frame (60fps), jangkauan px,
// damage, knockback px, hitstop frame. Reach + recovery berbeda tiap jurus.
function move(name, kind, o) {
  return { name, kind, startup: o.startup, active: o.active, recovery: o.recovery,
    range: o.range, damage: o.damage, knockback: o.knockback, hitstop: o.hitstop,
    lunge: o.lunge || 0, grab: !!o.grab, chip: o.chip ?? 1 };
}

export const FIGHTERS = [
  {
    id: "reef",
    name: "REEF",
    title: "Penjaga Terumbu",
    colors: { body: "#2dd4bf", dark: "#0f766e", accent: "#ff7a59", belly: "#ccfbf1", eye: "#082f49" },
    width: 74, height: 168, walkSpeed: 3.4, jumpVel: -13.5,
    silhouette: "guardian", // humanoid tegak + trident
    moves: {
      jab: move("Coral Jab", "jab", { startup: 4, active: 3, recovery: 8, range: 72, damage: 6, knockback: 3, hitstop: 3, lunge: 6 }),
      special: move("Trident Thrust", "special", { startup: 10, active: 4, recovery: 18, range: 150, damage: 12, knockback: 8, hitstop: 5, lunge: 26 }),
      air: move("Bubble Dive", "air", { startup: 6, active: 6, recovery: 12, range: 62, damage: 9, knockback: 6, hitstop: 4 }),
    },
    blockStyle: "coral-shell", // block = cangkang karang
  },
  {
    id: "abyss",
    name: "ABYSS",
    title: "Belut Dalam",
    colors: { body: "#7c3aed", dark: "#4c1d95", accent: "#a3e635", belly: "#ede9fe", eye: "#fef08a" },
    width: 84, height: 150, walkSpeed: 3.8, jumpVel: -13.0,
    silhouette: "eel", // tubuh panjang berliku, tanpa kaki
    moves: {
      jab: move("Tail Whip", "jab", { startup: 5, active: 4, recovery: 10, range: 92, damage: 7, knockback: 4, hitstop: 3, lunge: 8 }),
      special: move("Eel Coil Grab", "special", { startup: 12, active: 5, recovery: 24, range: 58, damage: 16, knockback: 10, hitstop: 6, grab: true, chip: 16 }),
      air: move("Abyss Dive", "air", { startup: 7, active: 6, recovery: 14, range: 66, damage: 10, knockback: 7, hitstop: 4 }),
    },
    blockStyle: "ink-cloud", // block = awan tinta, chip 0
  },
];

export function getFighter(id) {
  return FIGHTERS.find((f) => f.id === id);
}

// Terapkan tuning varian ke salinan data jurus (data dasar tidak berubah).
export function tunedMoves(fighter, variantKey) {
  const v = VARIANTS[variantKey] || VARIANTS.A;
  const m = JSON.parse(JSON.stringify(fighter.moves));
  if (fighter.id === "reef") {
    m.special.range = v.thrustRange;
    m.special.lunge = v.lunge;
    m.jab.recovery = v.jabRecovery;
  } else {
    m.jab.recovery = v.whipRecovery;
    m.special.lunge = v.lunge;
  }
  return m;
}
