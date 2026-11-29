// main.ts — entrypoint build CORAL CLASH (akun desember179).
// Menyalin game/ + screenshots/ ke MAKEFUN_OUTPUT_DIR, lalu membangun
// dossier.json lewat buildDossier dari vendor kit. Tanpa network, tanpa
// library luar: Node 22 stdlib saja. Deterministik: dua run menulis byte
// yang sama (salin terurut, tanpa timestamp di output).
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// Root repo absolut dari lokasi file ini (bukan cwd, bukan "~").
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Caps gerbang gate (SPEC §3): game/ <=993 entri / <=48 MiB,
// index.html <=1 MiB, tiap screenshot <=256 KiB, teks source <=160 KiB,
// dossier <=1,5 MiB.
const CAPS: DossierCaps = {
  text_max_bytes: 160 * 1024,
  game_max_entries: 993,
  game_max_bytes: 48 * 1024 * 1024,
  index_html_max_bytes: INDEX_HTML_MAX_BYTES,
  screenshot_max_bytes: 256 * 1024,
  dossier_max_bytes: 1572864,
  max_images: DOSSIER_MAX_IMAGES,
};

// Batas-batas kit (dipakai sebagai pengaman nyata, bukan pajangan).
const DOSSIER_LIMIT_BYTES = 1572864; // SPEC §3: dossier <=1,5 MiB (lebih ketat dari kit)

// Salin direktori secara rekursif dengan urutan entri terurut,
// supaya isi output deterministik antar run. Tiap path game dicek
// terhadap GAME_PATH_MAX_BYTES kit (<=1.000 byte per path).
function copyTree(src: string, dest: string, rel = ""): number {
  let files = 0;
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src).sort();
  for (const name of entries) {
    const from = join(src, name);
    const to = join(dest, name);
    const relPath = rel ? `${rel}/${name}` : name;
    if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES) {
      throw new Error(`game path too long: ${relPath}`);
    }
    if (statSync(from).isDirectory()) files += copyTree(from, to, relPath);
    else {
      copyFileSync(from, to);
      files += 1;
    }
  }
  return files;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) throw new Error("MAKEFUN_OUTPUT_DIR is not set");
  const out = resolve(outDir);
  // Jangan pernah menghapus outDir: hanya buat bila belum ada.
  mkdirSync(out, { recursive: true });

  const gameSrc = join(repoRoot, "game");
  const shotsSrc = join(repoRoot, "screenshots");
  if (!existsSync(gameSrc)) throw new Error("game/ not found in repo");
  if (!existsSync(shotsSrc)) throw new Error("screenshots/ not found in repo");

  const copiedGame = copyTree(gameSrc, join(out, "game"));
  const copiedShots = copyTree(shotsSrc, join(out, "screenshots"));

  const dossier = buildDossier(out, CAPS);
  if (dossier.length > DOSSIER_LIMIT_BYTES) throw new Error(`dossier too large: ${dossier.length} bytes`);
  if (dossier.length > DOSSIER_MAX_BYTES) throw new Error(`dossier exceeds kit cap: ${dossier.length} bytes`);
  writeFileSync(join(out, "dossier.json"), dossier);

  console.log(`CORAL CLASH build OK: game files=${copiedGame} shots=${copiedShots} dossier=${dossier.length} bytes -> ${out}`);
}

main();
