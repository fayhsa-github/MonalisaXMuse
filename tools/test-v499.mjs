// v5.00 — Mobile Daftar Sidang TPP: perkara tidak
// dimunculkan, hasil risiko diurutkan RRI, Kriminogenik,
// ISPN (Fayhsa 31 Des 2026 13:56 WIB).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.00', app.includes("APP_VERSION = 'v5.00'"));
const a = mobile.indexOf('Form Daftar Sidang TPP');
const b = mobile.indexOf('// ---------- Layar Sidang TPP:', a);
const layar = mobile.slice(a, b);
cek('perkara tidak dimunculkan di form Mobile',
  layar.includes("'perkara'].includes(kunci)")
  && !layar.includes("label: 'Perkara'"));
cek('perkara belum otomatis berkabar jujur, bukan form',
  layar.includes('perkaraBelumOtomatis')
  && layar.includes('Perkara belum terbaca dari registrasi'));
cek('hasil risiko urut RRI, Kriminogenik, ISPN',
  layar.includes("URUT_RISIKO_TPP = ['nilai_rri', 'kriminogenik', 'skor_ispn']"));
cek('label Hasil Risiko (RRI) tampil',
  layar.includes("nilai_rri: 'Hasil Risiko (RRI)'")
  && layar.includes('LABEL_RISIKO_TPP[kunci] || label'));
cek('urutan risiko disisipkan berurutan di daftar field',
  layar.includes('...risikoBelum,')
  && layar.includes('idxRisiko'));
cek('penanda bundle TPP dropdown kriminogenik',
  mobile.includes('Bundle 31 Des 2026 · TPP dropdown kriminogenik'));
// Simulasi urutan: field mentah acak master -> risiko berurutan.
const URUT = ['nilai_rri', 'kriminogenik', 'skor_ispn'];
const mentah = ['perkaraX', 'nilai_rri', 'residivisme', 'skor_ispn',
  'kategori', 'kriminogenik'].map((kunci) => ({ kunci }));
const risiko = URUT.map((k) => mentah.find((f) => f.kunci === k))
  .filter(Boolean);
const idx = mentah.findIndex((f) => URUT.includes(f.kunci));
const hasil = [...mentah.slice(0, idx).filter((f) => !URUT.includes(f.kunci)),
  ...risiko,
  ...mentah.slice(idx).filter((f) => !URUT.includes(f.kunci))]
  .map((f) => f.kunci).join(',');
cek('simulasi urutan risiko berurutan', hasil ===
  'perkaraX,nilai_rri,kriminogenik,skor_ispn,residivisme,kategori',
  hasil);
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
