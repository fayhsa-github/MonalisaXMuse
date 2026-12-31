// v4.71 — Mobile Detail Tugas: chip jenis bukti tidak
// keluar layar + thumbnail foto Bukti Pelaksanaan
// (Fayhsa 30 Des 2026 17:26 WIB). Statis + parse,
// data live tidak diubah.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
const api = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  '../monalisa-mobile/src/api.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.71', app.includes("APP_VERSION = 'v4.87'"));
cek('bukti mobile thumbnail_url gambar saja',
  server.includes('thumbnail_url: tugasId')
  && server.includes("startsWith('image/')"));
cek('endpoint thumbnail token PK pemilik + bukti tugas itu',
  server.includes("'/api/mobile/v1/tugas/:id/bukti/:dokumenId/thumbnail'")
  && server.includes('tugasMentahMobileV364(req.user, req.params.id)')
  && server.includes('daftarBuktiTugasMobileV364(t, lit)'));
cek('thumbnail diperkecil server cache private',
  server.includes('width: 240, height: 240')
  && server.includes("Cache-Control', 'private, max-age=300'"));
cek('api mobile ambilThumbnailBuktiDataUri cache sama',
  api.includes('export function ambilThumbnailBuktiDataUri')
  && api.includes('ambilFotoDataUri(bukti.thumbnail_url'));
cek('kartu bukti thumbnail 64 + teks flex',
  mobile.includes('function ThumbnailBukti')
  && mobile.includes('buktiThumbnail: { width: 64, height: 64')
  && mobile.includes('<ThumbnailBukti bukti={b}'));
cek('chip jenis bukti flex sama rata tidak meluber',
  mobile.includes('chipJenisBukti: { flex: 1, minWidth: 0')
  && mobile.includes('g.chipJenisBukti,')
  && !mobile.includes("alignSelf: 'stretch', width: '100%' }"));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
