// main.js — boot + game loop + state ronde (best-of-3, timer 60 dtk, KO + WINNER).
// CORAL CLASH: Penjaga Terumbu (REEF) vs Belut Dalam (ABYSS), arena bawah laut.

import { ARENA, FIGHTERS, VARIANTS, variantOf } from "./fighters.js";
import { makeFighter, stepCombat, MAX_HP } from "./combat.js";
import { render } from "./render.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { setupShot } from "./shots.js";

const params = new URLSearchParams(location.search);
const variantKey = variantOf(params);
const variant = VARIANTS[variantKey];
const paletteKey = variant.palette;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput();
input.clickAt(canvas);
const audio = createAudio();

window.__shotReady = false;

const g = {
  a: null, b: null,
  phase: "menu", // menu | intro | fight | roundEnd | matchEnd | paused
  round: 1, timer: 60, timerAcc: 0,
  time: 0, shake: 0, hitstop: 0, slowmo: 0,
  phaseFrame: 0, bannerText: "", bannerSub: "",
  winner: null, fx: { sparks: [], rings: [] },
};

window.__game = g; // pegangan uji (playtest headless): baca hp/fase dari luar

function resetFighters() {
  g.a = makeFighter(FIGHTERS[0], variantKey, 420, 1);
  g.b = makeFighter(FIGHTERS[1], variantKey, 860, -1);
  g.a.wins = g._winsA || 0;
  g.b.wins = g._winsB || 0;
}

function startRound() {
  resetFighters();
  g.timer = 60; g.timerAcc = 0;
  g.phase = "intro"; g.phaseFrame = 0;
  g.fx.sparks = []; g.fx.rings = [];
  audio.round();
}

function endRound(winner, reason) {
  winner.wins += 1;
  if (winner === g.a) g._winsA = g.a.wins; else g._winsB = g.b.wins;
  g.winner = winner;
  g.bannerText = reason === "ko" ? "K.O.!" : "TIME UP!";
  g.bannerSub = `${winner.def.name} takes Round ${g.round}`;
  g.phase = "roundEnd"; g.phaseFrame = 0;
  g.slowmo = 0;
  audio.ko();
}

function nextAfterRound() {
  if (g.a.wins >= 2 || g.b.wins >= 2) {
    g.phase = "matchEnd"; g.phaseFrame = 0;
  } else {
    g.round += 1;
    startRound();
  }
}

function spawnSpark(x, y, big) {
  g.fx.sparks.push({ x, y, life: big ? 12 : 8, max: big ? 12 : 8, seed: Math.random() * 6.28 });
  if (big) g.fx.rings.push({ x, y, life: 10, max: 10 });
}

function step() {
  g.time += 16;
  input.tick();
  if (input.takePause()) {
    if (g.phase === "fight") { g.phase = "paused"; }
    else if (g.phase === "paused") { g.phase = "fight"; }
  }
  const click = input.takeClick();
  if (click) {
    audio.unlock();
    if (g.phase === "menu") { g._winsA = 0; g._winsB = 0; g.round = 1; startRound(); }
    else if (g.phase === "paused") { g.phase = "fight"; }
    else if (g.phase === "matchEnd") { g._winsA = 0; g._winsB = 0; g.round = 1; g.phase = "menu"; input.clear(); }
  }
  if (g.phase === "menu") {
    if (input.anyKey()) { audio.unlock(); g._winsA = 0; g._winsB = 0; g.round = 1; startRound(); }
    render(ctx, g, paletteKey);
    return;
  }
  if (g.phase === "intro") {
    g.phaseFrame++;
    if (g.phaseFrame > 70) { g.phase = "fight"; g.phaseFrame = 0; }
    render(ctx, g, paletteKey);
    return;
  }
  if (g.phase === "paused" || g.phase === "matchEnd") {
    g.phaseFrame++;
    render(ctx, g, paletteKey);
    return;
  }
  if (g.phase === "roundEnd") {
    g.phaseFrame++;
    if (g.phaseFrame > 150) nextAfterRound();
    render(ctx, g, paletteKey);
    return;
  }
  // phase === "fight"
  if (g.hitstop > 0) { g.hitstop--; render(ctx, g, paletteKey); return; }
  const scale = g.slowmo > 0 ? 0.3 : 1;
  if (g.slowmo > 0) g.slowmo--;
  const inA = input.fighterInput(1);
  const inB = input.fighterInput(2);
  const ev = stepCombat(g.a, g.b, inA, inB);
  for (const h of ev.hits) {
    const mx = (h.attacker.x + h.target.x) / 2;
    const my = h.target.y - h.target.def.height * 0.55;
    spawnSpark(mx, my, !h.blocked);
    if (h.blocked) audio.block();
    else { audio.hit(); g.shake = variant.shake; }
  }
  if (ev.hits.some((h) => !h.blocked)) {
    const atk = ev.hits.find((h) => !h.blocked).attacker;
    if (atk.attackKey === "special") audio.special();
  }
  if (ev.hitstop > 0) g.hitstop = ev.hitstop;
  if (ev.ko) {
    g.slowmo = 45; // KO slow-mo singkat
    g.shake = variant.shake + 4;
    g._pendingKo = ev.ko === g.a ? g.b : g.a;
    g._koTimer = 55;
  }
  if (g._koTimer !== undefined) {
    g._koTimer -= scale;
    if (g._koTimer <= 0) {
      const w = g._pendingKo;
      g._koTimer = undefined;
      endRound(w, "ko");
      render(ctx, g, paletteKey);
      return;
    }
  }
  // Timer 60 detik.
  g.timerAcc += 1 / 60;
  if (g.timerAcc >= 1) {
    g.timerAcc -= 1;
    g.timer -= 1;
    if (g.timer <= 0) {
      g.timer = 0;
      const w = g.a.hp === g.b.hp ? (g.a.x < g.b.x ? g.a : g.b) : (g.a.hp > g.b.hp ? g.a : g.b);
      endRound(w, "time");
      render(ctx, g, paletteKey);
      return;
    }
  }
  // Efek: padamkan spark/ring, redam goyang.
  g.fx.sparks = g.fx.sparks.filter((s) => --s.life > 0);
  g.fx.rings = g.fx.rings.filter((r) => --r.life > 0);
  g.shake = Math.max(0, g.shake - 0.7);
  render(ctx, g, paletteKey);
}

function frame() {
  step();
  requestAnimationFrame(frame);
}

// Mode screenshot: adegan deterministik, beku, lalu tandai siap.
const shotN = params.has("shot") ? parseInt(params.get("shot") || "1", 10) : 0;
if (shotN >= 1 && shotN <= 4) {
  g._winsA = 0; g._winsB = 0;
  g.round = 1;
  resetFighters();
  setupShot(g, shotN);
  render(ctx, g, paletteKey);
  requestAnimationFrame(() => {
    render(ctx, g, paletteKey);
    window.__shotReady = true;
  });
} else {
  resetFighters();
  requestAnimationFrame(frame);
}
