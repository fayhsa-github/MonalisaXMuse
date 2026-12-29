// v4.55 — info PK Sidang TPP (Fayhsa 29 Des 2026 22:36 WIB):
// kolom Nama PK + jenjang lengkap di tabel jadwal, antrean, dan
// daftar peserta (desktop + HP), jumlah per PK, filter PK.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.55', app.includes("APP_VERSION = 'v4.57'"));
cek('server satu definisi PK peserta + jenjang',
  server.includes('function pkPesertaSidangV455')
  && server.includes('labelJabatanPK(u)')
  && server.includes('jenjangEfektifPK(u)'));
cek('server ringkasan PK per sidang scope peran',
  server.includes('function ringkasanPkPerSidangV455')
  && server.includes('pesertaSidangMilikPk(it, user.id)')
  && server.includes('ringkasan_pk: ringkasanPk.get'));
cek('server filter PK daftar jadwal',
  server.includes('req.query.pk_id')
  && server.includes('filter PK jadwal'));
cek('server peserta detail bawa info PK + ringkasan',
  server.includes('...pkPesertaSidangV455(it)')
  && server.includes('ringkasan_pk: ringkasDaftarPkV455(items)'));
cek('server antrean bawa jenjang + jumlah per PK',
  server.includes('pk_jumlah_antrean')
  && server.includes('...infoPkV455(pkEfektif)'));
cek('UI kolom Nama PK jadwal hasil + antrean + peserta',
  (app.match(/<th>Nama PK<\/th>/g) || []).length >= 4);
cek('UI sel Nama PK berlabel kartu HP',
  (app.match(/data-label="Nama PK"/g) || []).length >= 4
  && app.includes('sidang-tabel-v455'));
cek('UI nama + jenjang + jumlah tampil',
  app.includes('function infoPkHTMLV455')
  && app.includes('pk_jabatan_label')
  && app.includes('function ringkasanPkHTMLV455'));
cek('UI filter PK jadwal/antrean/peserta + reset',
  app.includes('id="sdPkFilter"')
  && app.includes('filterPkAntreanV455')
  && app.includes('filterPkDetailV455')
  && app.includes('Reset filter'));
cek('UI chip jumlah peserta/antrean per PK',
  app.includes('function chipPkV455')
  && app.includes("'peserta', 'filterPkDetailV455'")
  && app.includes("'antrean', 'filterPkAntreanV455'"));
cek('CSS v4.55 chip + tabel + HP',
  css.includes('/* v4.55')
  && css.includes('.pk-chip-v455')
  && css.includes('table.sidang-tabel-v455'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
