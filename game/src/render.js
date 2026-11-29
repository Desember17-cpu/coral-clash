// render.js — gambar petarung/stage/efek (spark, bayangan, HUD).
// Semua gambar prosedural canvas 2D; tanpa aset luar, tanpa network.

// RNG seeded (mulberry32): gelembung + karang panggung sama di tiap load.
export function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES = {
  deep: { // varian A — biru dalam
    skyTop: "#062a4d", skyMid: "#0b4a6f", skyBot: "#0e6b7a",
    sand: "#c98f4e", sandDark: "#8a5a2b", coral: "#ff7a59", coral2: "#ffb199",
    ray: "rgba(140,220,255,0.10)", bubble: "rgba(190,240,255,0.55)",
  },
  dusk: { // varian B — senja karang
    skyTop: "#2b1055", skyMid: "#7a2d6d", skyBot: "#c65d4e",
    sand: "#d9a05b", sandDark: "#7a4a22", coral: "#ff9e7a", coral2: "#ffd166",
    ray: "rgba(255,190,140,0.12)", bubble: "rgba(255,220,200,0.55)",
  },
};

function buildStage(rng) {
  const bubbles = [];
  for (let i = 0; i < 46; i++) bubbles.push({ x: rng() * 1280, y: 120 + rng() * 560, r: 3 + rng() * 11, s: 0.3 + rng() * 0.9, ph: rng() * 6.28 });
  const corals = [];
  for (let i = 0; i < 14; i++) corals.push({ x: 30 + rng() * 1220, h: 40 + rng() * 110, w: 14 + rng() * 22, hue: rng() });
  return { bubbles, corals };
}

const stageCache = new Map();
function stageFor(paletteKey) {
  if (!stageCache.has(paletteKey)) stageCache.set(paletteKey, buildStage(seededRng(1337)));
  return stageCache.get(paletteKey);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t, paletteKey) {
  const P = PALETTES[paletteKey] || PALETTES.deep;
  const S = stageFor(paletteKey);
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, P.skyTop); g.addColorStop(0.55, P.skyMid); g.addColorStop(1, P.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 800);
  // Sinar cahaya dari permukaan.
  ctx.fillStyle = P.ray;
  for (let i = 0; i < 4; i++) {
    const x = 180 + i * 300 + Math.sin(t * 0.0002 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 210, 800); ctx.lineTo(x + 40, 800);
    ctx.closePath(); ctx.fill();
  }
  // Karang latar.
  for (const c of S.corals) {
    ctx.fillStyle = c.hue > 0.5 ? P.coral : P.coral2;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(c.x - c.w, 700);
    ctx.quadraticCurveTo(c.x - c.w * 0.4, 700 - c.h * 0.7, c.x, 700 - c.h);
    ctx.quadraticCurveTo(c.x + c.w * 0.4, 700 - c.h * 0.7, c.x + c.w, 700);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Pasir.
  ctx.fillStyle = P.sand;
  ctx.fillRect(0, 700, 1280, 100);
  ctx.fillStyle = P.sandDark;
  ctx.fillRect(0, 700, 1280, 6);
  // Gelembung naik (posisi deterministik dari fase waktu).
  ctx.strokeStyle = P.bubble;
  ctx.lineWidth = 2;
  for (const b of S.bubbles) {
    const y = 700 - ((t * 0.02 * b.s + b.ph * 90) % 640);
    const x = b.x + Math.sin(t * 0.001 + b.ph) * 10;
    ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.283); ctx.stroke();
  }
}

function drawShadow(ctx, f) {
  const h = Math.max(0, 1 - (700 - f.y) / 420);
  ctx.fillStyle = `rgba(0,0,0,${0.32 * h})`;
  ctx.beginPath();
  ctx.ellipse(f.x, 704, 52 * h + 12, 9 * h + 3, 0, 0, 6.283);
  ctx.fill();
}

// Pose serang 0..1: 0 idle, memuncak di tengah active.
function attackPose(f) {
  if (f.state !== "attack") return 0;
  const m = f.moves[f.attackKey];
  const total = m.startup + m.active + m.recovery;
  const t = Math.min(1, f.stateFrame / total);
  return Math.sin(t * Math.PI);
}

function drawGuardian(ctx, f) {
  const c = f.def.colors;
  const pose = attackPose(f);
  const dir = f.facing;
  const x = f.x, y = f.y;
  const crouch = f.state === "block" ? 14 : 0;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(x, y - crouch);
  ctx.scale(dir * 1.3, 1.3); // skala visual: petarung besar, terbaca di 768×480
  if (flash) { ctx.globalAlpha = 0.6; ctx.filter = "brightness(2)"; }
  // Kaki.
  ctx.fillStyle = c.dark;
  ctx.fillRect(-16, -52, 12, 52);
  ctx.fillRect(6, -52, 12, 52);
  // Badan (armor karang).
  ctx.fillStyle = c.body;
  roundRect(ctx, -26, -128, 52, 82, 14); ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(-26, -96, 52, 8);
  // Kepala + mahkota karang.
  ctx.fillStyle = c.belly;
  ctx.beginPath(); ctx.arc(0, -146, 20, 0, 6.283); ctx.fill();
  ctx.fillStyle = c.accent;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 12 - 5, -160); ctx.lineTo(i * 12, -178 - Math.abs(i) * -4); ctx.lineTo(i * 12 + 5, -160);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = c.eye;
  ctx.beginPath(); ctx.arc(8, -148, 3.5, 0, 6.283); ctx.fill();
  // Lengan + trident: menjulur saat thrust (special) / jab.
  const reach = f.attackKey === "special" ? 96 * pose : f.attackKey === "jab" ? 44 * pose : 30 * pose;
  const armY = -104 + (f.attackKey === "air" ? -14 * pose : 0);
  ctx.strokeStyle = c.belly;
  ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(10, -112); ctx.lineTo(26 + reach, armY); ctx.stroke();
  // Trident.
  const tx = 26 + reach;
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tx - 14, armY + 26); ctx.lineTo(tx + 30, armY - 30); ctx.stroke();
  ctx.lineWidth = 4;
  for (const dx of [-8, 0, 8]) {
    ctx.beginPath(); ctx.moveTo(tx + 30 + dx, armY - 30); ctx.lineTo(tx + 38 + dx, armY - 52); ctx.stroke();
  }
  ctx.restore();
}

function drawEel(ctx, f) {
  const c = f.def.colors;
  const pose = attackPose(f);
  const dir = f.facing;
  const x = f.x, y = f.y;
  const crouch = f.state === "block" ? 16 : 0;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(x, y - crouch);
  ctx.scale(dir * 1.3, 1.3); // skala visual: petarung besar, terbaca di 768×480
  if (flash) { ctx.globalAlpha = 0.6; ctx.filter = "brightness(2)"; }
  const wig = Math.sin(Date.now() * 0.006 + x * 0.02) * 6;
  // Ekor berliku (3 segmen).
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 26; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-58, -46 + wig);
  ctx.quadraticCurveTo(-30, -70 - wig, -6, -52);
  ctx.stroke();
  ctx.strokeStyle = c.body;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(-58, -46 + wig);
  ctx.quadraticCurveTo(-30, -70 - wig, -6, -52);
  ctx.stroke();
  // Badan.
  ctx.fillStyle = c.body;
  ctx.beginPath();
  ctx.ellipse(6, -78, 34, 52, 0.25, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = c.belly;
  ctx.beginPath();
  ctx.ellipse(14, -62, 20, 34, 0.25, 0, 6.283);
  ctx.fill();
  // Sirip punggung.
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.moveTo(-14, -118); ctx.lineTo(-2, -146); ctx.lineTo(10, -118);
  ctx.closePath(); ctx.fill();
  // Kepala + mata besar.
  ctx.fillStyle = c.body;
  ctx.beginPath(); ctx.arc(26, -122, 20, 0, 6.283); ctx.fill();
  ctx.fillStyle = c.eye;
  ctx.beginPath(); ctx.arc(32, -126, 6, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#1e1b4b";
  ctx.beginPath(); ctx.arc(34, -126, 3, 0, 6.283); ctx.fill();
  // Rahang bergigi saat special.
  if (f.attackKey === "special" && f.state === "attack") {
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 4; i++) ctx.fillRect(30 + i * 7, -106 + pose * 4, 4, 7);
  }
  // Ekor cambuk menjulur saat jab / coil saat special.
  const reach = f.attackKey === "jab" ? 70 * pose : f.attackKey === "special" ? 40 * pose : 34 * pose;
  ctx.strokeStyle = c.body;
  ctx.lineWidth = 14; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-58, -46 + wig);
  ctx.quadraticCurveTo(-90 - reach * 0.5, -30, -104 - reach, -52 + wig);
  ctx.stroke();
  ctx.restore();
}

function drawFighter(ctx, f) {
  drawShadow(ctx, f);
  if (f.def.silhouette === "guardian") drawGuardian(ctx, f);
  else drawEel(ctx, f);
  // Block visual: cangkang karang / awan tinta.
  if (f.state === "block" || f.blocking) {
    if (f.def.blockStyle === "ink-cloud") {
      ctx.fillStyle = "rgba(30,16,60,0.55)";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(f.x + (i - 2) * 18, f.y - 90 + (i % 2) * 14, 22, 0, 6.283);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = "#ffb199";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(f.x, f.y - 84, 62, -1.2, 1.2); ctx.stroke();
    }
  }
}

function drawEffects(ctx, fx) {
  for (const s of fx.sparks) {
    const a = s.life / s.max;
    ctx.strokeStyle = `rgba(255,${200 + Math.floor(55 * a)},80,${a})`;
    ctx.lineWidth = 4 + 4 * a;
    for (let i = 0; i < 6; i++) {
      const ang = s.seed + i * 1.047;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + Math.cos(ang) * 36 * a, s.y + Math.sin(ang) * 36 * a);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,240,180,${a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 14 * a + 4, 0, 6.283); ctx.fill();
  }
  for (const p of fx.rings) {
    const a = p.life / p.max;
    ctx.strokeStyle = `rgba(160,230,255,${a * 0.8})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, (1 - a) * 90 + 12, 0, 6.283); ctx.stroke();
  }
}

function drawHUD(ctx, g) {
  // Judul + papan nama.
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(4,20,36,0.55)";
  roundRect(ctx, 440, 14, 400, 44, 10); ctx.fill();
  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText("CORAL CLASH", 640, 46);
  // Health bar P1 (kiri) & P2 (kanan).
  bar(ctx, 40, 78, 480, 26, g.a.hp / 100, "#2dd4bf", false, g.a.def.name, g.a.def.title);
  bar(ctx, 760, 78, 480, 26, g.b.hp / 100, "#a78bfa", true, g.b.def.name, g.b.def.title);
  // Timer.
  ctx.fillStyle = "rgba(4,20,36,0.55)";
  roundRect(ctx, 592, 70, 96, 52, 10); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText(String(Math.max(0, Math.ceil(g.timer))), 640, 108);
  // Poin ronde.
  ctx.textAlign = "center";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillStyle = "#fef3c7";
  ctx.fillText("●".repeat(g.a.wins) + "○".repeat(Math.max(0, 2 - g.a.wins)), 280, 142);
  ctx.fillText("●".repeat(g.b.wins) + "○".repeat(Math.max(0, 2 - g.b.wins)), 1000, 142);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(`ROUND ${g.round}  ·  first to 2`, 640, 142);
}

function bar(ctx, x, y, w, h, frac, color, flip, name, title) {
  ctx.fillStyle = "rgba(4,20,36,0.6)";
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 8); ctx.fill();
  ctx.fillStyle = "#7f1d1d";
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac < 0.3 ? "#ef4444" : color;
  if (flip) { roundRect(ctx, x + w - fw, y, fw, h, 6); ctx.fill(); }
  else { roundRect(ctx, x, y, fw, h, 6); ctx.fill(); }
  ctx.fillStyle = "#fff";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.textAlign = flip ? "right" : "left";
  ctx.fillText(name, flip ? x + w : x, y - 10);
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText(title, flip ? x + w : x, y + h + 20);
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = "rgba(3,12,24,0.62)";
  ctx.fillRect(0, 300, 1280, 170);
  ctx.textAlign = "center";
  ctx.fillStyle = color || "#fef3c7";
  ctx.font = "bold 84px system-ui, sans-serif";
  ctx.fillText(text, 640, 388);
  if (sub) {
    ctx.fillStyle = "#fff";
    ctx.font = "28px system-ui, sans-serif";
    ctx.fillText(sub, 640, 436);
  }
}

export function render(ctx, g, paletteKey) {
  ctx.save();
  // Goyang kamera saat hit (varian A lebih kuat).
  if (g.shake > 0) {
    const s = g.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, g.time, paletteKey);
  // Urutan gambar: yang lebih jauh (y lebih kecil) dulu.
  const order = [g.a, g.b].sort((p, q) => p.y - q.y);
  for (const f of order) drawFighter(ctx, f);
  drawEffects(ctx, g.fx);
  ctx.restore();
  drawHUD(ctx, g);
  if (g.phase === "menu") {
    ctx.fillStyle = "rgba(3,12,24,0.55)";
    ctx.fillRect(0, 0, 1280, 800);
    drawBanner(ctx, "CORAL CLASH", "Penjaga Terumbu  vs  Belut Dalam", "#7dd3fc");
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "26px system-ui, sans-serif";
    ctx.fillText("Best of 3  ·  60 detik per ronde", 640, 500);
    ctx.font = "21px system-ui, sans-serif";
    ctx.fillText("P1: A/D gerak · W lompat · S block · F pukul · G jurus", 640, 548);
    ctx.fillText("P2: ←/→ gerak · ↑ lompat · ↓ block · K pukul · L jurus", 640, 580);
    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText("Klik atau tekan tombol apa saja untuk mulai", 640, 636);
  } else if (g.phase === "intro") {
    drawBanner(ctx, `ROUND ${g.round}`, "FIGHT!", "#7dd3fc");
  } else if (g.phase === "roundEnd") {
    drawBanner(ctx, g.bannerText, g.bannerSub, "#fef3c7");
  } else if (g.phase === "matchEnd") {
    drawBanner(ctx, "WINNER", `${g.winner.def.name} — ${g.winner.def.title}`, "#fde68a");
  } else if (g.phase === "paused") {
    drawBanner(ctx, "PAUSED", "P / Esc untuk lanjut  ·  klik untuk lanjut", "#e2e8f0");
  }
}
