// v4.72 — Download Catatan Hasil Bimbingan "Klien tidak
// ditemukan" (Fayhsa 30 Des 2026 19:10 WIB): nama fungsi
// cetakCatatanBimbingan dobel, versi lama (klienId)
// menimpa v3.75 (catatanId) sehingga id catatan terkirim
// sebagai id klien. Sapuan nama fungsi dobel app+server.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.72', app.includes("APP_VERSION = 'v5.16'"));
const namaFungsi = (src) => [...src.matchAll(/^(?:async )?function ([A-Za-z0-9_$]+)/gm)]
  .map((m) => m[1]);
const dobel = (src) => { const n = namaFungsi(src);
  return [...new Set(n.filter((x, i) => n.indexOf(x) !== i))]; };
cek('app.js tanpa nama fungsi dobel', dobel(app).length === 0, dobel(app));
cek('server.js tanpa nama fungsi dobel', dobel(server).length === 0, dobel(server));
cek('tombol Profil cetak catatan hasil bimbingan id catatan',
  app.includes('onclick="cetakCatatanHasilBimbinganV375(${c.id},')
  && app.includes('function cetakCatatanHasilBimbinganV375(catatanId, tanggal)'));
cek('unduh PDF catatan endpoint cetak format pdf',
  app.includes("'/api/catatan-bimbingan/' + catatanId + '/cetak'")
  && app.includes("{ unduhUrl: url + '?format=pdf', cetak: true }"));
cek('cetak catatan lama usulan pencabutan tetap klienId',
  app.includes('async function cetakCatatanBimbingan(klienId)')
  && app.includes('cetakCatatanBimbingan(u.klien_id)'));
cek('asesmen kemandirian nama unik + tombolnya',
  app.includes('function openAsesmenKemandirianModal()')
  && app.includes('onclick="openAsesmenKemandirianModal()">+ Asesmen Kemandirian')
  && app.includes('async function openAsesmenModal(kid, asesmenId, konteks)'));
cek('migrasi ref UPT nama unik + dipanggil',
  server.includes('function migrateV181RefUpt()')
  && server.includes('\nmigrateV181RefUpt();')
  && server.includes('function migrateV181()'));
cek('endpoint cetak catatan scope getKlienFor tetap',
  server.includes("app.get('/api/catatan-bimbingan/:id/cetak'")
  && server.includes('const k = getKlienFor(req.user, cb.klien_id);'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
