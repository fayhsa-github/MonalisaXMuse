// v4.98 — Mobile Daftar Sidang TPP rapi + perkara otomatis
// (Fayhsa 31 Des 2026 13:52 WIB): tulisan isian otomatis
// tidak dimunculkan sebagai daftar teks lepas, cukup ringkasan
// hitungan; perkara terisi otomatis dari data perkara/
// tindak pidana tertaut, tidak diketik ulang PK.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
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
cek('daftar tulisan isian otomatis tidak dimunculkan',
  !layar.includes('{label}: {isianOtomatis[kunci]}')
  && !layar.includes('Yang otomatis terisi tidak usah diisi lagi'));
cek('ringkasan hitungan otomatis rapi satu kotak',
  layar.includes('isian sudah terisi otomatis. Lengkapi yang bertanda * saja.')
  && layar.includes('g.kabarKotak'));
cek('field belum otomatis tetap form bertanda *',
  layar.includes('fieldBelumOtomatis.map'));
cek('penanda bundle TPP dropdown kriminogenik',
  mobile.includes('Bundle 31 Des 2026 · TPP dropdown kriminogenik'));
cek('perkara otomatis dari perkara utama/tindak pidana/kategori',
  server.includes('perkaraKlien(k, l)')
  && server.includes('k.kategori_tindak_pidana')
  && server.includes('namaPerkara !== pasalPerkara'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
