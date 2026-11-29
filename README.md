# CORAL CLASH — Penjaga Terumbu vs Belut Dalam

Game fighting 2 pemain di arena bawah laut, dibuat untuk bounty
`best-two-player-fighting-game-20261129-1200` (make.fun).

- **REEF — Penjaga Terumbu**: Coral Jab (cepat), Trident Thrust (jangkauan jauh),
  Bubble Dive (serang udara).
- **ABYSS — Belut Dalam**: Tail Whip (jangkauan menengah), Eel Coil Grab
  (jarak dekat, damage besar, tembus block), Abyss Dive.
- Best-of-3, timer 60 detik, block (P1: S, P2: ↓), hitstop, knockback, KO slow-mo.

## Kontrol

- P1: A/D gerak · W lompat · S block · F pukul · G jurus
- P2: ←/→ gerak · ↑ lompat · ↓ block · K pukul · L jurus
- Mouse: klik menu / pause (P atau Esc juga pause)

## Jalan lokal

Buka `game/index.html` lewat server statis apa saja (tanpa network),
atau `node main.ts` dengan `MAKEFUN_OUTPUT_DIR` untuk build dossier.

## Screenshot

`?shot=1..4` menampilkan adegan deterministik (cover, special, block, KO)
untuk screenshot juri; `?variant=A|B` memilih varian duel (default A).
