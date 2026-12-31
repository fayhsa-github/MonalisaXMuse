// v5.33 — Paket A fondasi: manifest snapshot rilis.
// Audit Replica Skill menemukan clone repo biasa tidak
// menghasilkan Monalisa sekarang (HEAD lokal lama, banyak
// berkas untracked). Alat ini mencetak daftar berkas yang
// membentuk rilis berjalan + sha256 tiap berkas, supaya
// snapshot yang di-push/pull bisa dibuktikan sama persis
// dengan yang diuji — tanpa menyentuh .env, database,
// uploads, atau node_modules.
//
// Pakai:
//   node tools/manifest-rilis.mjs            cetak manifest
//   node tools/manifest-rilis.mjs > m.txt    simpan
//   node tools/manifest-rilis.mjs --cek m.txt
//     bandingkan pohon sekarang dengan manifest tersimpan
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync,
  statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = path.dirname(path.dirname(
  fileURLToPath(import.meta.url)));

// Berkas/pohon pembentuk rilis. Sengaja daftar putih:
// yang tidak disebut tidak ikut (data/, uploads/, .env,
// node_modules tidak pernah masuk manifest).
const POHON = ['lib', 'public', 'db', 'docs/paket',
  'docs/adr', 'docs/disiplin-paket'];
const BERKAS = ['server.js', 'package.json',
  'package-lock.json', 'AGENTS.md', 'GLOSSARY.md',
  'hari-libur-skb-2026-2027.json', '.env.example',
  '.gitignore'];
const LEWATI = /(^|\/)(node_modules|data|uploads)\//;

function kumpulkan(rel, keluar) {
  const penuh = path.join(akar, rel);
  if (!existsSync(penuh)) return;
  if (statSync(penuh).isFile()) { keluar.push(rel); return; }
  for (const nama of readdirSync(penuh).sort()) {
    kumpulkan(rel + '/' + nama, keluar);
  }
}
const daftar = [];
for (const b of BERKAS) kumpulkan(b, daftar);
for (const p of POHON) kumpulkan(p, daftar);
const bersih = [...new Set(daftar)]
  .filter(r => !LEWATI.test(r) && !r.endsWith('.db'))
  .sort();

const baris = bersih.map(rel => {
  const isi = readFileSync(path.join(akar, rel));
  const hash = createHash('sha256').update(isi).digest('hex');
  return hash + '  ' + isi.length + '  ' + rel;
});

const iCek = process.argv.indexOf('--cek');
if (iCek < 0) {
  const app = readFileSync(path.join(akar, 'public/app.js'),
    'utf8');
  const versi = (/APP_VERSION = '([^']+)'/.exec(app) || [])[1]
    || 'tidak diketahui';
  console.log('# Manifest rilis Monalisa ' + versi
    + ' — ' + baris.length + ' berkas');
  for (const b of baris) console.log(b);
} else {
  const tersimpan = readFileSync(process.argv[iCek + 1],
    'utf8').split('\n')
    .filter(b => /^[0-9a-f]{64}  /.test(b));
  const petaLama = new Map(tersimpan.map(b => {
    const [, , rel] = b.split('  ');
    return [rel, b];
  }));
  const petaBaru = new Map(baris.map(b => {
    const [, , rel] = b.split('  ');
    return [rel, b];
  }));
  let beda = 0;
  for (const [rel, b] of petaBaru) {
    if (!petaLama.has(rel)) {
      console.log('baru: ' + rel); beda++;
    } else if (petaLama.get(rel) !== b) {
      console.log('berubah: ' + rel); beda++;
    }
  }
  for (const rel of petaLama.keys()) {
    if (!petaBaru.has(rel)) {
      console.log('hilang: ' + rel); beda++;
    }
  }
  console.log(beda
    ? beda + ' perbedaan dari manifest'
    : 'Sama persis dengan manifest (' + baris.length
      + ' berkas)');
  process.exit(beda ? 1 : 0);
}
