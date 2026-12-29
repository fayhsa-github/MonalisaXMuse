'use strict';
// v4.35 — DOCX -> PDF printout memakai LibreOffice headless
// lokal PC bila terpasang. Jalur paling setia untuk tabel
// lebar (mesin tata letak office sungguhan), tanpa kirim
// dokumen keluar: berkas sementara di folder temp sistem,
// profil LibreOffice sekali pakai, antre satu konversi,
// batas waktu/ukuran, hasil PDF di memori (cache kecil),
// temp selalu dibersihkan. Tidak ada LibreOffice = null,
// pemanggil jatuh ke docx-preview di browser.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const MAKS_INPUT = 25 * 1024 * 1024;
const MAKS_OUTPUT = 50 * 1024 * 1024;
const BATAS_MS = 45000;
const cache = new Map(); // sha256 -> Buffer PDF (memori saja)
let cacheByte = 0;
let antre = Promise.resolve();

function kandidatSoffice() {
  const dariEnv = String(process.env.MONALISA_SOFFICE_PATH || '').trim();
  const daftar = [];
  if (dariEnv) daftar.push(dariEnv);
  if (process.platform === 'win32') {
    daftar.push(
      'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
      'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
      'soffice.exe');
  } else {
    daftar.push('/usr/bin/soffice', '/usr/local/bin/soffice',
      '/opt/libreoffice/program/soffice', 'soffice');
  }
  return daftar;
}

function cariSoffice(paksa) {
  if (paksa !== undefined) return paksa || null;
  for (const k of kandidatSoffice()) {
    if (k.includes(path.sep) || /^[a-zA-Z]:\\/.test(k)) {
      try { if (fs.existsSync(k)) return k; } catch (e) { /* lanjut */ }
    } else {
      // Nama di PATH: biarkan spawn yang membuktikan; di
      // Windows soffice.exe hanya ada bila PATH diatur.
      if (process.platform !== 'win32') return k;
    }
  }
  return null;
}

function simpanCache(kunci, pdf) {
  if (pdf.length > 16 * 1024 * 1024) return;
  const lama = cache.get(kunci);
  if (lama) cacheByte -= lama.length;
  cache.set(kunci, pdf);
  cacheByte += pdf.length;
  while (cache.size > 4 || cacheByte > 32 * 1024 * 1024) {
    const [k, v] = cache.entries().next().value;
    cache.delete(k);
    cacheByte -= v.length;
  }
}

async function konversiSekali(soffice, buffer) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'monalisa-docx-'));
  try {
    const input = path.join(dir, 'dokumen.docx');
    const profil = path.join(dir, 'profil');
    fs.writeFileSync(input, buffer);
    const args = [
      '--headless', '--nologo', '--nodefault',
      '--nofirststartwizard', '--norestore',
      '-env:UserInstallation=' + pathToFileURL(profil).href,
      '--convert-to', 'pdf:writer_pdf_Export',
      '--outdir', dir, input,
    ];
    await new Promise((resolve, reject) => {
      const anak = spawn(soffice, args, {
        shell: false,
        windowsHide: true,
        env: {
          ...process.env,
          HOME: dir,
          TMPDIR: dir,
          // Konversi tidak butuh jaringan: proksi buntu
          // mencegah gambar/tautan eksternal dokumen
          // mengambil apa pun dari internet.
          http_proxy: 'http://127.0.0.1:9',
          https_proxy: 'http://127.0.0.1:9',
          HTTP_PROXY: 'http://127.0.0.1:9',
          HTTPS_PROXY: 'http://127.0.0.1:9',
          no_proxy: '',
          NO_PROXY: '',
        },
      });
      let selesai = false;
      const timer = setTimeout(() => {
        if (selesai) return;
        selesai = true;
        try { anak.kill('SIGKILL'); } catch (e) { /* sudah mati */ }
        reject(new Error('konversi DOCX ke PDF melewati batas waktu'));
      }, BATAS_MS);
      anak.on('error', (e) => {
        if (selesai) return;
        selesai = true;
        clearTimeout(timer);
        reject(e);
      });
      anak.on('close', (kode) => {
        if (selesai) return;
        selesai = true;
        clearTimeout(timer);
        if (kode === 0) resolve();
        else reject(new Error('LibreOffice gagal mengonversi DOCX'));
      });
      if (anak.stdout) anak.stdout.resume();
      if (anak.stderr) anak.stderr.resume();
    });
    const output = path.join(dir, 'dokumen.pdf');
    const stat = fs.statSync(output);
    if (!stat.isFile() || stat.size < 5 || stat.size > MAKS_OUTPUT) {
      throw new Error('hasil PDF pratinjau tidak sah');
    }
    const pdf = fs.readFileSync(output);
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') {
      throw new Error('hasil pratinjau bukan PDF');
    }
    return pdf;
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* temp sistem */ }
  }
}

// Mengembalikan Buffer PDF, atau null bila LibreOffice tidak
// tersedia/gagal — pemanggil wajib punya cadangan tampilan.
async function docxKePdfLibreOffice(buffer, opsi = {}) {
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAKS_INPUT) {
    return null;
  }
  const soffice = cariSoffice(opsi.sofficePath);
  if (!soffice) return null;
  const kunci = crypto.createHash('sha256').update(buffer).digest('hex');
  const tersimpan = cache.get(kunci);
  if (tersimpan) return tersimpan;
  const kerja = antre.then(async () => {
    const lagi = cache.get(kunci);
    if (lagi) return lagi;
    const pdf = await konversiSekali(soffice, buffer);
    simpanCache(kunci, pdf);
    return pdf;
  });
  antre = kerja.catch(() => {});
  try {
    return await kerja;
  } catch (e) {
    return null;
  }
}

module.exports = { docxKePdfLibreOffice, cariSoffice };
