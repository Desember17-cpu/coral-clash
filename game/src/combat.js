// combat.js — hitbox, hitstop, block, knockback, KO.
// Murni logika tanding: tidak menggambar, tidak membaca input langsung.

import { ARENA, tunedMoves } from "./fighters.js";

export const GRAVITY = 0.7;
export const MAX_HP = 100;

export function makeFighter(def, variantKey, x, facing) {
  return {
    def, moves: tunedMoves(def, variantKey),
    x, y: ARENA.floorY, vx: 0, vy: 0, facing,
    hp: MAX_HP, onGround: true,
    state: "idle", // idle | walk | jump | attack | block | hit | ko | win
    stateFrame: 0, attackKey: null, attackHasHit: false,
    blocking: false, flash: 0, wins: 0,
  };
}

export function startAttack(f, key) {
  if (f.state === "ko") return false;
  if (f.state === "attack" || f.state === "hit") return false;
  const move = f.moves[key];
  if (!move) return false;
  f.state = "attack";
  f.attackKey = key;
  f.stateFrame = 0;
  f.attackHasHit = false;
  if (move.lunge) f.vx = f.facing * move.lunge * 0.28;
  return true;
}

function attackPhase(f) {
  const m = f.moves[f.attackKey];
  const t = f.stateFrame;
  if (t < m.startup) return "startup";
  if (t < m.startup + m.active) return "active";
  if (t < m.startup + m.active + m.recovery) return "recovery";
  return "done";
}

// Kotak serang aktif: di depan petarung, selebar reach jurus.
export function attackHitbox(f) {
  const m = f.moves[f.attackKey];
  const w = m.range;
  const x0 = f.facing > 0 ? f.x + f.def.width / 2 : f.x - f.def.width / 2 - w;
  return { x: x0, y: f.y - f.def.height + 26, w, h: f.def.height - 26 };
}

export function bodyBox(f) {
  return { x: f.x - f.def.width / 2, y: f.y - f.def.height, w: f.def.width, h: f.def.height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Satu frame tanding. Kembalikan event: { hit, blocked, ko, hitstop }.
export function stepCombat(a, b, inputA, inputB) {
  const events = { hits: [], hitstop: 0, ko: null };
  for (const [me, foe, input] of [[a, b, inputA], [b, a, inputB]]) {
    if (me.state === "ko") continue;
    me.flash = Math.max(0, me.flash - 1);

    // Block: tahan tombol block di tanah (ink cloud / coral shell).
    me.blocking = me.onGround && me.state !== "attack" && me.state !== "hit" && !!input.block;

    if (me.state === "attack") {
      const m = me.moves[me.attackKey];
      const phase = attackPhase(me);
      if (phase === "done") { me.state = "idle"; me.attackKey = null; me.vx = 0; }
      else if (phase === "active" && !me.attackHasHit) {
        const hb = attackHitbox(me);
        if (boxesOverlap(hb, bodyBox(foe)) && foe.state !== "ko") {
          me.attackHasHit = true;
          const foeBlocking = foe.blocking && foe.facing !== me.facing;
          const grabIgnoresBlock = m.grab;
          if (foeBlocking && !grabIgnoresBlock) {
            const chip = foe.def.blockStyle === "ink-cloud" ? 0 : m.chip; // ink cloud ABYSS: chip 0
            foe.hp = Math.max(0, foe.hp - chip); // chip kecil
            foe.x += me.facing * 4;
            events.hits.push({ attacker: me, target: foe, blocked: true, damage: chip });
            events.hitstop = Math.max(events.hitstop, 3);
          } else {
            foe.hp = Math.max(0, foe.hp - m.damage);
            foe.state = "hit";
            foe.stateFrame = 0;
            foe.vx = me.facing * m.knockback;
            foe.flash = 6;
            events.hits.push({ attacker: me, target: foe, blocked: false, damage: m.damage });
            events.hitstop = Math.max(events.hitstop, m.hitstop);
            if (foe.hp <= 0) { foe.state = "ko"; foe.stateFrame = 0; events.ko = foe; }
          }
        }
      }
      me.stateFrame++;
    } else if (me.state === "hit") {
      me.stateFrame++;
      if (me.stateFrame > 12) { me.state = "idle"; me.stateFrame = 0; }
    } else {
      // Gerak + lompat (bukan saat block).
      if (!me.blocking) {
        me.vx = input.move * me.def.walkSpeed;
        me.state = me.onGround ? (input.move !== 0 ? "walk" : "idle") : "jump";
        if (input.jump && me.onGround) { me.vy = me.def.jumpVel; me.onGround = false; me.state = "jump"; }
      } else {
        me.vx = 0;
        me.state = "block";
      }
      if (input.jab) startAttack(me, me.onGround ? "jab" : "air");
      else if (input.special) startAttack(me, me.onGround ? "special" : "air");
      me.stateFrame++;
    }

    // Fisika: gravitasi + lantai + batas arena + dorong lawan.
    me.vy += GRAVITY;
    me.x += me.vx;
    me.y += me.vy;
    if (me.y >= ARENA.floorY) { me.y = ARENA.floorY; me.vy = 0; me.onGround = true; }
    me.x = Math.max(ARENA.left, Math.min(ARENA.right, me.x));
    if (me.state !== "attack") me.vx *= 0.8;
  }
  // Jaga jarak: badan tidak boleh saling tembus.
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && a.state !== "ko" && b.state !== "ko") {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push; b.x += dir * push;
  }
  // Hadap lawan.
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
  return events;
}
