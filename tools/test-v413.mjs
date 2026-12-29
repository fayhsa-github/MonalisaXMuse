// v4.13 — Surat Perintah di sistem: tanpa Draft/KONSEP Google,
// notifikasi WA/email tanpa lampiran/tautan draft, link login
// Monalisa + arahan nomor otomatis Buku Surat Perintah.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const fonnte = require('../lib/fonnte.js');
const email = require('../lib/email-resend.js');
let lulus = 0, gagal = 0;
function cek(nama, ok) {
  if (ok) { lulus++; console.log('  ok -', nama); }
  else { gagal++; console.log('  GAGAL -', nama); }
}
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const mobile = fs.readFileSync(new URL('../../monalisa-mobile/App.js', import.meta.url), 'utf8');

cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v4.56';"));

const wa = fonnte.renderPesanPenunjukan({
  namaPk: 'PK Contoh', noRegister: '1/2026', namaWbp: 'Klien Contoh',
  sprintUrl: 'https://docs.google.com/document/d/contoh-draft',
});
cek('WA berisi link login Monalisa', wa.includes('https://monalisa.elbar.my.id/'));
cek('WA arahan buat Surat Perintah di sistem',
  wa.includes('Perencanaan & Surat Perintah') && wa.includes('Nomornya otomatis dari Buku Surat Perintah'));
cek('WA tanpa tautan draft Google', !wa.includes('docs.google.com'));
cek('WA tanpa kata draft surat perintah', !/draft surat perintah/i.test(wa));

const em = email.renderEmailPenunjukan({
  namaPk: 'PK Contoh', noRegister: '1/2026', namaKlien: 'Klien Contoh',
  sprintUrl: 'https://docs.google.com/document/d/contoh-draft',
});
cek('email berisi link login Monalisa', em.teks.includes('https://monalisa.elbar.my.id/')
  && em.html.includes('https://monalisa.elbar.my.id/'));
cek('email tanpa tautan draft Google', !em.teks.includes('docs.google.com')
  && !em.html.includes('docs.google.com'));
cek('email arahan nomor otomatis', /Nomornya otomatis dari Buku Surat Perintah/.test(em.teks));

// Kipas aksi: tanpa lingkaran KONSEP, Perencanaan tetap.
const fan = app.slice(app.indexOf('function aksiTugasHTML(t)'),
  app.indexOf('function renderTugasSayaTable()'));
cek('kipas tanpa KONSEP', !fan.includes("'Surat Perintah KONSEP'")
  && !fan.includes('konsep ='));
cek('kipas Perencanaan & Surat Perintah tetap',
  fan.includes("'Perencanaan & Surat Perintah'") && fan.includes("'Lihat Surat Perintah'"));
cek('kipas items tanpa konsep', fan.includes('const items = [rencana, unggah, asesmen];'));

// Permukaan lain: tombol sprint lama kosong.
cek('sprintButtonsHTML dipensiunkan',
  /function sprintButtonsHTML\([^)]*\) \{\s*\/\/ v4\.13[\s\S]*?return '';\s*\}/.test(app));
cek('Admin kartu Surat Perintah di sistem',
  app.includes('Surat Perintah di Sistem') && app.includes('Riwayat Draft Lama'));
cek('Admin tanpa kirim ulang draft', !app.includes('afKirimUlangSprint'));
cek('mobile tanpa teks draft surat perintah', !/draft surat perintah/i.test(mobile));

// Server: penunjukan tidak membuat draft backend Google lagi.
const proses = server.slice(server.indexOf('async function prosesPenunjukanSatuPesan(o)'),
  server.indexOf('const antreanPenunjukan', server.indexOf('async function prosesPenunjukanSatuPesan(o)')));
cek('penunjukan tanpa prosesSprintAppsScript', !proses.includes('prosesSprintAppsScript'));
cek('penunjukan tetap kirim notifikasi', proses.includes('kirimPengingatPenunjukanSegar(o)'));
cek('kirim ulang draft ditolak 410',
  server.includes("res.status(410).json({ error: 'Draft Surat Perintah Google tidak dipakai lagi"));
cek('log draft tanpa tautan/kirim ulang',
  server.includes('sprint_url: null, // v4.13') && server.includes('bisa_kirim_ulang: false, // v4.13'));

console.log(`\ntest-v413: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
