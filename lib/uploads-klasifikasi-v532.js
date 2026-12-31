'use strict';
// v5.32 — Paket E monolit tahap 1 (Fayhsa 31 Des 2026
// 18:29 WIB): domain klasifikasi folder upload (v1.77)
// dipindah utuh dari server.js ke lib, TANPA ubah
// perilaku. Berkas baru terklasifikasi per pemilik +
// jenis memakai id saja (bukan nama klien/pengguna);
// path relatif itulah yang disimpan database. Berkas
// lama di akar uploads/ tetap dihormati resolver.
// Akar folder diberikan server (satu-satunya yang tahu
// lokasi instance); lib tidak membaca database/env.
const fs = require('fs');
const path = require('path');

const SLUG_JENIS_DOKUMEN_V177 = {
  'Surat Permintaan Litmas': 'surat-permintaan-litmas',
  'Putusan Pengadilan': 'putusan-pengadilan',
  'KTP': 'ktp',
  'Surat Penjamin': 'surat-penjamin',
  'Foto Klien (3 posisi)': 'foto-klien',
  'Sidik Jari (Daktiloskopi)': 'sidik-jari',
  'Dokumen Penerimaan Klien': 'dokumen-penerimaan-klien',
  'Dokumen Lain': 'dokumen-lain',
  'Surat Tugas Bertandatangan': 'surat-tugas-bertandatangan',
  'Foto Bukti Pelaksanaan': 'foto-bukti-pelaksanaan',
  'Foto Wawancara Klien': 'foto-wawancara-klien',
  'Foto Penjamin': 'foto-penjamin',
  'Foto RT/RW Perwakilan Wilayah': 'foto-rt-rw-perwakilan-wilayah',
  'Foto Korban': 'foto-korban',
  'Sprint Bertandatangan': 'sprint-bertandatangan',
  'Surat Tugas Srikandi': 'surat-tugas-srikandi',
  'Sprint Litmas': 'sprint-litmas',
  'Laporan Hasil Sidang TPP (Srikandi)':
    'laporan-sidang-tpp-srikandi',
  'Bukti Pelaksanaan': 'bukti-pelaksanaan',
  'Laporan Litmas Draft': 'laporan-litmas-draft',
  'Dokumen Usulan': 'dokumen-usulan',
};

function buatKlasifikasiUploadsV532(folderUploads) {
  const FOLDER_UPLOADS_V177 = folderUploads;
  const FOLDER_SEMENTARA_V177 =
    path.join(FOLDER_UPLOADS_V177, '_sementara');
  fs.mkdirSync(FOLDER_SEMENTARA_V177, { recursive: true });

  function idFolderUploadsV177(id) {
    let t = String(id ?? '').trim();
    // id legacy TEXT '123.0' = klien 123
    const m = t.match(/^(\d+)\.0+$/);
    if (m) t = m[1];
    t = t.replace(/[^0-9A-Za-z_-]/g, '_')
      .replace(/^[_-]+|[_-]+$/g, '');
    return t || 'tanpa-id';
  }
  // Nama berkas unik + aman: cap waktu + acak + nama
  // asli yang dibersihkan (traversal dari nama kiriman
  // hilang, nama klien mentah tidak pernah jadi path).
  function namaBerkasUploadsV177(namaAsli, awalan) {
    const aman = String(namaAsli || 'berkas')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/^\.+/, '').slice(0, 120) || 'berkas';
    const acak = Math.random().toString(36).slice(2, 10);
    return `${Date.now()}-${acak}-`
      + `${awalan ? awalan + '-' : ''}${aman}`;
  }
  function folderKlienV177(klienId, jenis) {
    const slug = SLUG_JENIS_DOKUMEN_V177[jenis]
      || 'dokumen-lain';
    return `klien/${idFolderUploadsV177(klienId)}/${slug}`;
  }
  function folderPenggunaV177(userId) {
    return `pengguna/${idFolderUploadsV177(userId)}/foto-profil`;
  }
  function folderSpesimenTtdV208(userId) {
    return `pengguna/${idFolderUploadsV177(userId)}/spesimen-ttd`;
  }
  // Resolver satu pintu path tersimpan -> path disk.
  // Menerima path klasifikasi DAN nama polos lama.
  // Menolak (null) path absolut, segmen kosong/'.'/'..',
  // dan backslash: nilai database/nama kiriman tidak
  // bisa keluar dari folder uploads instance ini.
  function pathUploadsAmanV177(pathRelatif) {
    const t = String(pathRelatif || '').trim();
    if (!t || t.includes('\\') || t.includes('\0')
        || path.isAbsolute(t)) return null;
    const segmen = t.split('/');
    if (segmen.some(x => !x || x === '.' || x === '..'))
      return null;
    const penuh = path.resolve(FOLDER_UPLOADS_V177, ...segmen);
    if (penuh !== FOLDER_UPLOADS_V177
        && !penuh.startsWith(FOLDER_UPLOADS_V177 + path.sep))
      return null;
    return penuh;
  }
  function hapusBerkasUploadsV177(pathRelatif) {
    const penuh = pathUploadsAmanV177(pathRelatif);
    if (!penuh) return;
    try { fs.unlinkSync(penuh); }
    catch (e) { /* sudah tidak ada */ }
  }
  // Pindah berkas sementara ke folder klasifikasi;
  // mengembalikan path relatif untuk disimpan database.
  // fileObj diperbarui supaya pembersih handler sesudah
  // ini menghapus berkas final, bukan sisa sementara.
  function pindahKeKlasifikasiV177(
      berkasSementara, folderRelatif, namaBerkas, fileObj) {
    const rel = `${folderRelatif}/${namaBerkas}`;
    const tujuan = pathUploadsAmanV177(rel);
    if (!tujuan)
      throw new Error('path klasifikasi upload tidak sah');
    fs.mkdirSync(path.dirname(tujuan), { recursive: true });
    try { fs.renameSync(berkasSementara, tujuan); }
    catch (e) {
      fs.copyFileSync(berkasSementara, tujuan);
      fs.unlinkSync(berkasSementara);
    }
    if (fileObj) { fileObj.path = tujuan; fileObj.filename = rel; }
    return rel;
  }

  return {
    FOLDER_UPLOADS_V177, FOLDER_SEMENTARA_V177,
    SLUG_JENIS_DOKUMEN_V177,
    idFolderUploadsV177, namaBerkasUploadsV177,
    folderKlienV177, folderPenggunaV177,
    folderSpesimenTtdV208, pathUploadsAmanV177,
    hapusBerkasUploadsV177, pindahKeKlasifikasiV177,
  };
}

module.exports = { buatKlasifikasiUploadsV532, SLUG_JENIS_DOKUMEN_V177 };
