// Uji v2.34 — label Kasubsi/Kasi jelas Anak/Dewasa: keenam
// Kasubsi (Registrasi/Bimbingan Kemasyarakatan/Bimbingan Kerja
// x Anak/Dewasa) + Kasi Bimbingan Klien Anak (BKA) / Dewasa
// (BKD) di API akun login, daftar user, matriks hak akses,
// deskripsi peran, dan UI; PK tetap tanpa seksi (v2.33).
// Jalankan: node tools/test-v234.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

const ENAM_KASUBSI = [
  'Kasubsi Registrasi Anak', 'Kasubsi Bimbingan Kemasyarakatan Anak',
  'Kasubsi Bimbingan Kerja Anak', 'Kasubsi Registrasi Dewasa',
  'Kasubsi Bimbingan Kemasyarakatan Dewasa', 'Kasubsi Bimbingan Kerja Dewasa'];
const DUA_KASI = ['Kasi Bimbingan Klien Anak (BKA)', 'Kasi Bimbingan Klien Dewasa (BKD)'];

console.log('== Sintaks + versi + sapuan label ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.41 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.62';"));
cek('definisi v2.34 di arsip sesudah v2.33',
  arsip.indexOf('## Definisi v2.34') > arsip.indexOf('## Definisi v2.33'));
cek('aturan hidup: keenam Kasubsi + Kasi Anak (BKA)/Dewasa (BKD)',
  ENAM_KASUBSI.every(l => agents.replace(/\s+/g, ' ').includes(l))
  && DUA_KASI.every(l => agents.replace(/\s+/g, ' ').includes(l)));
cek('satu helper labelPeranSeksi di server dipakai payload',
  srv.includes('function labelPeranSeksi(peran, seksi)')
  && (srv.match(/labelPeranSeksi\(/g) || []).length >= 6
  && !/peran_label: PERAN_LABEL\[/.test(srv));
// Label Kasubsi/Kasi tampil tanpa Anak/Dewasa: frasa label yang
// langsung ditutup kutip/koma/titik dua di string UI/server,
// di luar definisi dasar PERAN_LABEL dan komentar.
const tanpaSeksi = [];
for (const [nama, teks] of [['app.js', app], ['server.js', srv]]) {
  for (const baris of teks.split('\n')) {
    if (/^\s*\/\//.test(baris) || baris.includes('const PERAN_LABEL')) continue;
    const m = baris.match(/Kasubsi (Registrasi|Bimbingan Kemasyarakatan|Bimbingan Kerja)(?! Anak| Dewasa| Anak\/Dewasa)/g);
    if (m) tanpaSeksi.push(nama + ': ' + baris.trim().slice(0, 120));
    const k = baris.match(/Kasi Bimbingan Klien(?! Anak| Dewasa)/g);
    if (k) tanpaSeksi.push(nama + ': ' + baris.trim().slice(0, 120));
  }
}
cek('tidak ada label Kasubsi/Kasi tanpa Anak/Dewasa di permukaan user',
  tanpaSeksi.length === 0, tanpaSeksi.join(' | '));
cek('UI PERAN_INFO + HAK_PERAN_SINGKAT label Anak/Dewasa',
  app.includes("label: 'Kasubsi Registrasi Anak/Dewasa'")
  && app.includes("label: 'Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa'")
  && app.includes("label: 'Kasubsi Bimbingan Kerja Anak/Dewasa'")
  && app.includes("label: 'Kasi Bimbingan Klien Anak/Dewasa'")); // v2.36 label UI = label generik server

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v234-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32334 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v234-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function login(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  h.id = h.body.user && h.body.user.id;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox v2.34 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  const pejabat = [
    ['kasreg_anak234', 'KASUBSI_REGISTRASI', 'BKA', 'Kasubsi Registrasi Anak'],
    ['kasbimkemas_anak234', 'KASUBSI_BIMKEMAS', 'BKA', 'Kasubsi Bimbingan Kemasyarakatan Anak'],
    ['kasbimker_anak234', 'KASUBSI_BIMKER', 'BKA', 'Kasubsi Bimbingan Kerja Anak'],
    ['kasreg_dewasa234', 'KASUBSI_REGISTRASI', 'BKD', 'Kasubsi Registrasi Dewasa'],
    ['kasbimkemas_dewasa234', 'KASUBSI_BIMKEMAS', 'BKD', 'Kasubsi Bimbingan Kemasyarakatan Dewasa'],
    ['kasbimker_dewasa234', 'KASUBSI_BIMKER', 'BKD', 'Kasubsi Bimbingan Kerja Dewasa'],
    ['kasi_anak234', 'KASI', 'BKA', 'Kasi Bimbingan Klien Anak (BKA)'],
    ['kasi_dewasa234', 'KASI', 'BKD', 'Kasi Bimbingan Klien Dewasa (BKD)'],
  ];
  let nip = 2340;
  for (const [username, peran, seksi] of pejabat) {
    const buat = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama: 'Pejabat Uji ' + username,
        peran, seksi, nip: '19900101202001' + (nip++) });
    cek('Admin membuat ' + username, buat.ok, JSON.stringify(buat.json));
  }
  const users = await api(sv.base, admin.cookie, 'GET', '/api/users');
  for (const [username, , , label] of pejabat) {
    const row = (users.json || []).find(u => u.username === username);
    cek('daftar user ' + username + ' = ' + label,
      !!row && row.peran_label === label, JSON.stringify(row));
  }
  const kasAnak = await login(sv.base, 'kasbimkemas_anak234', 'uji12345');
  const meKas = await api(sv.base, kasAnak.cookie, 'GET', '/api/me');
  cek('akun login Kasubsi Bimbingan Kemasyarakatan Anak',
    meKas.ok && meKas.json.user.peran_label === 'Kasubsi Bimbingan Kemasyarakatan Anak',
    JSON.stringify(meKas.json.user));
  const kasiAnak = await login(sv.base, 'kasi_anak234', 'uji12345');
  const meKasi = await api(sv.base, kasiAnak.cookie, 'GET', '/api/me');
  cek('akun login Kasi Bimbingan Klien Anak (BKA)',
    meKasi.ok && meKasi.json.user.peran_label === 'Kasi Bimbingan Klien Anak (BKA)',
    JSON.stringify(meKasi.json.user));
  const hak = await api(sv.base, admin.cookie, 'GET', '/api/hak-akses');
  const labelHak = Object.fromEntries(((hak.json || {}).peran || []).map(p => [p.kode, p]));
  cek('matriks hak akses label generik Anak/Dewasa + deskripsi jelas',
    labelHak.KASUBSI_REGISTRASI?.label === 'Kasubsi Registrasi Anak/Dewasa'
    && labelHak.KASUBSI_BIMKEMAS?.label === 'Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa'
    && labelHak.KASUBSI_BIMKER?.label === 'Kasubsi Bimbingan Kerja Anak/Dewasa'
    && labelHak.KASI?.label === 'Kasi Bimbingan Klien Anak/Dewasa'
    && DUA_KASI.every(l => (labelHak.KASI?.deskripsi || '').includes(l)),
    JSON.stringify(labelHak));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
