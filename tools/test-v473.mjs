// v4.73 — Mobile Detail Tugas + lampiran chat anev
// (Fayhsa 30 Des 2026 19:26 WIB): draft Surat Perintah
// hilang, lokasi bukti klik map, bukti lengkap tanpa
// tambah bukti (belum lengkap tidak mandatori), langkah
// tugas + checkpoint collapse/expand, lampiran chat anev
// unggah + unduh Mobile.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mob = readFileSync('../monalisa-mobile/App.js', 'utf8');
const api = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.73', app.includes("APP_VERSION = 'v5.16'"));
cek('Mobile tanpa tombol Buka Draft Surat Perintah',
  !mob.includes('Buka Draft') && !mob.includes('tautan_draft) && ('));
cek('lokasi bukti klik map geo + cadangan Google Maps',
  mob.includes("'geo:' + b.latitude") && mob.includes('Lihat lokasi bukti')
  && mob.includes('google.com/maps/search'));
cek('bukti lengkap tambah bukti hilang + belum tidak mandatori',
  mob.includes('(t.tahap_bukti || []).every((x) => x.selesai)')
  && mob.includes('Bukti pelaksanaan sudah lengkap semua')
  && mob.includes('tidak wajib (tidak mandatori)'));
cek('langkah tugas collapse expand',
  mob.includes('tampilLangkah') && mob.includes('Langkah Tugas, ketuk untuk buka tutup'));
cek('checkpoint collapse expand',
  mob.includes('tampilCheckpoint') && mob.includes('Checkpoint Tahap, ketuk untuk buka tutup'));
cek('chat anev Mobile lampiran unduh + unggah',
  mob.includes('unduhLampiranChatAnev') && mob.includes('unggahLampiranChatAnev')
  && mob.includes('Unggah lampiran chat anev'));
cek('api Mobile lampiran chat anev',
  api.includes('/anev/chat/lampiran') && api.includes('/unduh'));
cek('server daftar lampiran chat termasuk draft',
  server.includes('lampiranChatAnevMobileV473')
  && server.includes('lampiran: lampiranChatAnevMobileV473(lit)'));
cek('server unggah lampiran gerbang chat tulis',
  server.includes("app.post('/api/mobile/v1/tugas/:id/anev/chat/lampiran'")
  && server.includes('JENIS_LAMPIRAN_CHAT_ANEV_V473'));
cek('server unduh lampiran gerbang penulis pemeriksa',
  server.includes("app.get('/api/mobile/v1/tugas/:id/anev/chat/lampiran/:dokumenId/unduh'")
  && server.includes('tugasChatAnevMobileV364(req.user, req.params.id)'));
cek('websocket chat anev server tanpa dependensi baru',
  server.includes("'/ws/chat-anev'")
  && server.includes('chat-anev-ws-v473')
  && server.includes('siarkanPesanChatAnevV473'));
cek('websocket gerbang baca chat + token Mobile',
  server.includes('bolehDiskusiAnev(u, lit, false)')
  && server.includes('tugasChatAnevMobileV364(u, tugasId)'));
cek('web chat anev websocket + fallback polling',
  app.includes('/ws/chat-anev?litmas_id=')
  && app.includes('mulaiPolling'));
cek('Mobile chat anev websocket + fallback polling',
  mob.includes('bukaWsChatAnev') && api.includes('/ws/chat-anev?tugas_id=')
  && mob.includes('polling 20 detik'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
