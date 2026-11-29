// shots.js — mode ?shot=N: adegan deterministik + window.__shotReady.
// Dipakai hanya untuk screenshot juri; tidak mengubah jalannya permainan normal.

export function setupShot(g, n) {
  const { a, b } = g;
  g.time = 5000; // fase gelembung tetap
  g.shake = 0;
  g.fx.sparks = [];
  g.fx.rings = [];
  a.vx = 0; b.vx = 0;
  a.flash = 0; b.flash = 0;

  if (n === 1) {
    // 1-cover: tengah clash, HP penuh, hit spark besar.
    g.phase = "fight";
    a.x = 520; b.x = 760; a.hp = 100; b.hp = 100;
    a.state = "attack"; a.attackKey = "special"; a.stateFrame = 10; a.facing = 1;
    b.state = "hit"; b.stateFrame = 2; b.flash = 6; b.facing = -1;
    g.fx.sparks.push({ x: 640, y: 560, life: 10, max: 10, seed: 0.4 });
    g.fx.rings.push({ x: 640, y: 560, life: 8, max: 8 });
  } else if (n === 2) {
    // 2-special: Trident Thrust aktif, proyektil gelembung di udara.
    g.phase = "fight";
    a.x = 470; b.x = 690; a.hp = 88; b.hp = 62;
    a.state = "attack"; a.attackKey = "special"; a.stateFrame = 11; a.facing = 1;
    b.state = "idle"; b.facing = -1;
    g.fx.sparks.push({ x: 640, y: 540, life: 10, max: 10, seed: 1.9 });
    g.fx.rings.push({ x: 660, y: 520, life: 8, max: 8 });
  } else if (n === 3) {
    // 3-block: ABYSS menahan dengan ink cloud, HP REEF rendah.
    g.phase = "fight";
    a.x = 560; b.x = 720; a.hp = 28; b.hp = 41;
    a.state = "attack"; a.attackKey = "jab"; a.stateFrame = 4; a.facing = 1;
    b.state = "block"; b.blocking = true; b.facing = -1;
    g.fx.sparks.push({ x: 648, y: 570, life: 6, max: 10, seed: 3.1 });
  } else {
    // 4-ko: KO + banner WINNER.
    g.phase = "matchEnd";
    a.x = 480; b.x = 780; a.hp = 54; b.hp = 0;
    a.state = "idle"; a.facing = 1; a.wins = 2;
    b.state = "ko"; b.stateFrame = 30; b.facing = -1; b.wins = 1;
    g.winner = a;
    g.timer = 12;
    g.fx.sparks.push({ x: 780, y: 560, life: 10, max: 10, seed: 0.9 });
    g.fx.rings.push({ x: 780, y: 560, life: 8, max: 8 });
  }
  g.timer = n === 4 ? 12 : n === 3 ? 23 : n === 2 ? 41 : 57;
}
