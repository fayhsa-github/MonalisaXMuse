// v5.33 — Paket A fondasi: runner test resmi Monalisa.
// Sebelumnya 415 berkas tools/test-v*.mjs tanpa gerbang
// tunggal; tiap paket menjalankan test-nya sendiri-sendiri
// dan pin versi di test lama basi tiap naik versi.
//
// Pakai:
//   npm test                 semua test sejak v5.00
//   npm test -- --sejak v530 sejak versi itu
//   npm test -- --hanya v533 satu berkas test
//   npm test -- --daftar     daftar saja, tidak jalan
//
// Lingkungan anak disanitasi: hanya PATH/HOME/TMPDIR +
// penanda test yang diteruskan, rahasia .env proses
// induk tidak ikut mewarisi ke test.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = path.dirname(path.dirname(
  fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const ambil = (nama) => {
  const i = args.indexOf(nama);
  return i >= 0 ? args[i + 1] : null;
};
const keAngka = (v) => {
  const m = /^v?(\d)(\d\d)$/.exec(String(v || '').trim());
  return m ? Number(m[1]) * 100 + Number(m[2]) : null;
};

const semua = readdirSync(path.join(akar, 'tools'))
  .map(nama => {
    const m = /^test-v(\d)(\d\d)\.mjs$/.exec(nama);
    return m ? { nama, versi: Number(m[1]) * 100
      + Number(m[2]) } : null;
  })
  .filter(Boolean)
  .sort((a, b) => a.versi - b.versi);

const hanya = keAngka(ambil('--hanya'));
const sejak = keAngka(ambil('--sejak')) ?? 500;
const dipilih = hanya
  ? semua.filter(t => t.versi === hanya)
  : semua.filter(t => t.versi >= sejak);

if (!dipilih.length) {
  console.error('Tidak ada test yang cocok.');
  process.exit(2);
}
if (args.includes('--daftar')) {
  for (const t of dipilih) console.log(t.nama);
  console.log(dipilih.length + ' berkas test');
  process.exit(0);
}

const envAnak = {
  PATH: process.env.PATH || '',
  HOME: process.env.HOME || '',
  TMPDIR: process.env.TMPDIR || '',
  MONALISA_TEST: '1'
};
let lulus = 0;
const gagal = [];
for (const t of dipilih) {
  const mulai = Date.now();
  const hasil = spawnSync(process.execPath,
    [path.join('tools', t.nama)],
    { cwd: akar, env: envAnak, encoding: 'utf8',
      timeout: 180000 });
  const detik = ((Date.now() - mulai) / 1000).toFixed(1);
  if (hasil.status === 0) {
    lulus++;
    console.log('✓ ' + t.nama + ' (' + detik + ' dtk)');
  } else {
    gagal.push(t.nama);
    console.log('✗ ' + t.nama + ' (' + detik + ' dtk)');
    const ekor = String(hasil.stdout || '')
      .trim().split('\n').slice(-15).join('\n');
    if (ekor) console.log(ekor);
    const galat = String(hasil.stderr || '')
      .trim().split('\n').slice(-5).join('\n');
    if (galat) console.log(galat);
  }
}
console.log('\n' + lulus + '/' + dipilih.length
  + ' berkas test lulus'
  + (gagal.length ? '; gagal: ' + gagal.join(', ') : ''));
process.exit(gagal.length ? 1 : 0);
