// v4.64 — SATU MODUL SUMBER alur episode (Fayhsa 29 Des 2026
// 23:29–23:30 WIB: "kenapa tidak satu sumber").
//
// Semua keputusan murni tentang episode tinggal di sini dan
// dipakai bersama oleh Alur Kasus, menu Litmas, Detail Tugas,
// Monitoring, Beranda, Mona, dan mobile (mobile/Mona membaca
// field API yang dihitung server dari modul ini):
//   - tahap Monitoring 9 tahap + labelnya + pemetaan tahap lama
//   - label progres Litmas dari fakta episode
//   - checkpoint tanggal tahap (modul checkpoint v4.02, diimpor
//     ulang dari sini supaya satu pintu)
//   - tenggat resmi tugas (hanya Litmas)
//   - hari kerja tenggat Litmas per jenis/kategori
//   - normalisasi badge risiko
// Pengambilan fakta dari database tetap di server.js; keputusan
// dari fakta itu tidak boleh dihitung ulang di tempat lain.
'use strict';

const checkpoint = require('./checkpoint-tahap-v402');

// Tahap turunan lama (alur_kasus) -> label tampil.
const ALUR_TAHAP_LABEL = {
  USULAN_MASUK: 'Usulan Masuk', REGISTRASI: 'Registrasi',
  PENJAMIN: 'Penjamin', LAYANAN: 'Assign Layanan',
  SURAT_TUGAS: 'Surat Tugas', PELAKSANAAN: 'Pelaksanaan PK',
  LITMAS_SELESAI: 'Litmas Selesai Draft', ANEV: 'Anev',
  ANTRIAN_TPP: 'Antrean Sidang TPP', SIDANG_TPP: 'Sidang TPP',
  FINALISASI: 'Litmas Final Pengiriman Srikandi',
  SELESAI: 'Alur Selesai', DITOLAK: 'Ditolak',
  PERLU_PERBAIKAN: 'Perlu Perbaikan',
};

// Pipeline Monitoring 9 tahap (v1.61): urutan + label persis
// untuk pipeline, grafik, daftar Alur Kasus, menu Litmas,
// Detail Tugas, Beranda, Mona, mobile.
const TAHAP_MONITORING = [
  { tahap: 'USULAN_MASUK', label: 'Usulan Masuk' },
  { tahap: 'REGISTRASI', label: 'Registrasi' },
  { tahap: 'PELAKSANAAN', label: 'Pelaksanaan PK' },
  { tahap: 'LITMAS_SELESAI', label: 'Litmas Selesai Draft' },
  { tahap: 'ANEV', label: 'Anev' },
  { tahap: 'ANTRIAN_TPP', label: 'Antrean Sidang TPP' },
  { tahap: 'SIDANG_TPP', label: 'Sidang TPP' },
  { tahap: 'FINALISASI', label: 'Litmas Final Pengiriman Srikandi' },
  { tahap: 'SELESAI', label: 'Alur Selesai' },
];

// Tahap turunan lama -> tahap Monitoring. Penjamin bagian
// Registrasi; Assign/Surat Tugas episode bertugas = Pelaksanaan
// PK; Perlu Perbaikan hasil Anev = Anev. Ditolak tidak dipetakan.
const PETA_TAHAP_MONITORING = {
  USULAN_MASUK: 'USULAN_MASUK', REGISTRASI: 'REGISTRASI',
  PENJAMIN: 'REGISTRASI', LAYANAN: 'PELAKSANAAN',
  SURAT_TUGAS: 'PELAKSANAAN', PELAKSANAAN: 'PELAKSANAAN',
  LITMAS_SELESAI: 'LITMAS_SELESAI', ANEV: 'ANEV',
  PERLU_PERBAIKAN: 'ANEV', ANTRIAN_TPP: 'ANTRIAN_TPP',
  SIDANG_TPP: 'SIDANG_TPP', FINALISASI: 'FINALISASI',
  SELESAI: 'SELESAI',
};

const LABEL_TAHAP_MONITORING = Object.fromEntries(
  TAHAP_MONITORING.map((t) => [t.tahap, t.label]));

function tahapMonitoringDari(tahap) {
  return PETA_TAHAP_MONITORING[tahap] || null;
}

// Label progres menu Litmas -> kode tahap yang sama, supaya
// Alur Kasus menampilkan tahap persis menu Litmas.
function tahapMonitoringDariLabel(label) {
  const t = TAHAP_MONITORING.find((x) => x.label === label);
  return t ? t.tahap : null;
}

// Kebalikan pemetaan di atas (filter Daftar Alur Kasus).
function tahapLamaUntukMonitoring(tahapMonitoring) {
  return Object.keys(PETA_TAHAP_MONITORING)
    .filter((t) => PETA_TAHAP_MONITORING[t] === tahapMonitoring);
}

// Cermin SQL pemetaan yang sama, DIBANGKITKAN dari
// PETA_TAHAP_MONITORING di atas — bukan salinan tangan kedua.
// tahapSQL/statusSQL adalah ekspresi turunan episode server.
function tahapMonitoringSQL(tahapSQL, statusSQL) {
  const kelompok = {};
  for (const [lama, mon] of Object.entries(PETA_TAHAP_MONITORING)) {
    if (lama === mon) continue;
    (kelompok[mon] = kelompok[mon] || []).push(lama);
  }
  const cabang = Object.entries(kelompok).map(([mon, lama]) =>
    `WHEN ${tahapSQL} IN (${lama.map((t) => `'${t}'`).join(',')}) THEN '${mon}'`);
  return `(CASE WHEN ${statusSQL}='SELESAI' THEN 'SELESAI'\n    `
    + cabang.join('\n    ')
    + `\n    WHEN ${tahapSQL} IN (${TAHAP_MONITORING
      .map((t) => `'${t.tahap}'`).join(',')}) THEN ${tahapSQL}`
    + '\n    ELSE NULL END)';
}

// Tahap pelaksanaan Litmas (statusPelaksanaanLitmas) -> label
// progres yang sama. Satu peta untuk semua permukaan; tahap
// SELESAI pelaksanaan berarti finalisasi Srikandi, kecuali
// laporan final memang sudah ter-upload (selesaiFinal).
const PETA_PELAKSANAAN_KE_LABEL = {
  BELUM_DIMULAI: 'Usulan Masuk', PELAKSANAAN: 'Pelaksanaan PK',
  BUKTI_LENGKAP: 'Pelaksanaan PK',
  LITMAS_SELESAI_DRAFT: 'Litmas Selesai Draft', ANEV: 'Anev',
  PERLU_PERBAIKAN: 'Anev', ANTRIAN_TPP: 'Antrean Sidang TPP',
  SIDANG_TPP: 'Sidang TPP',
  SELESAI: 'Litmas Final Pengiriman Srikandi',
};
function labelDariPelaksanaan(tahapPelaksanaan, labelPelaksanaan,
  selesaiFinal) {
  if (selesaiFinal) return 'Alur Selesai';
  if (tahapPelaksanaan === 'SELESAI' && labelPelaksanaan === 'Alur Selesai')
    return 'Litmas Final Pengiriman Srikandi';
  return PETA_PELAKSANAAN_KE_LABEL[tahapPelaksanaan]
    || labelPelaksanaan || null;
}

// Keputusan label progres satu Litmas dari faktanya:
//   dianggapSelesai  historis pasif -> Alur Selesai
//   punyaTugas       episode bertugas -> label episode
//   labelEpisode     label dari proyeksi alur episode
//   tahapPelaksanaan/labelPelaksanaan cadangan pelaksanaan
//   selesaiFinal     laporan final Srikandi ter-upload
// Tanpa tugas & belum selesai -> null (status berkas tampil).
function labelProgresLitmas(fakta) {
  const f = fakta || {};
  if (f.dianggapSelesai) return 'Alur Selesai';
  if (f.selesaiFinal) return 'Alur Selesai';
  if (!f.punyaTugas && !f.wajibLabel) return null;
  if (f.labelEpisode && f.labelEpisode !== 'Alur Selesai')
    return f.labelEpisode;
  const dariPelaksanaan = labelDariPelaksanaan(
    f.tahapPelaksanaan, f.labelPelaksanaan, false);
  if (dariPelaksanaan) return dariPelaksanaan;
  return f.labelEpisode || 'Pelaksanaan PK';
}

// Tenggat resmi tugas: hanya Litmas yang bertenggat (v3.97);
// layanan lain mengikuti jadwal layanannya.
function tenggatDariJadwal(jadwal) {
  return jadwal && jadwal.jenis === 'LITMAS'
    ? (jadwal.tanggal || null) : null;
}

// Hari kerja tenggat Litmas per jenis/kategori. hariKerjaTabel
// = isi kolom hari_kerja tabel jenis_litmas (bila ada);
// pengecualian ANTAR_BAPAS anak mendahului tabel.
const LITMAS_3_HARI = new Set(['DIVERSI', 'SIDANG',
  'DIVERSI_PENGADILAN', 'PERADILAN_ANAK', 'ANAK_DI_BAWAH_12',
  'PERAWATAN_LPAS', 'LPAS']);
const LITMAS_7_HARI = new Set(['PEMBINAAN_LPKA', 'SAKSI_KORBAN',
  'ASIMILASI_PIHAK3', 'CUTI_KELUARGA', 'ASIMILASI_NON_PIHAK3',
  'ASIMILASI', 'PB', 'CB', 'CMB', 'MUTASI', 'PEMBIMBINGAN_AWAL',
  'PERADILAN_DEWASA', 'PELAYANAN_RUTAN', 'PEMBINAAN_AWAL',
  'PRA_PENUNTUTAN', 'PENDAMPINGAN']);
function hariKerjaLitmas(kodeJenis, kategori, hariKerjaTabel) {
  const kode = String(kodeJenis || '').trim().toUpperCase();
  if (kode === 'ANTAR_BAPAS') return kategori === 'Anak' ? 3 : 7;
  if (kode) {
    if (hariKerjaTabel !== null && hariKerjaTabel !== undefined
      && hariKerjaTabel !== '') return Number(hariKerjaTabel);
    if (LITMAS_3_HARI.has(kode)) return 3;
    if (LITMAS_7_HARI.has(kode)) return 7;
  }
  return kategori === 'Anak' ? 3 : 7;
}

// Badge risiko satu sumber: Rendah/Sedang/Tinggi dari teks
// asesmen_risiko tersimpan (asesmen lengkap terakhir atau
// isian daftar Sidang TPP terakhir).
// Hitungan pipeline per tahap Monitoring dari baris episode
// bertugas (status/tahap turunan server): Beranda, Monitoring,
// Monitoring Litmas, Mona, mobile membaca hasil yang sama.
// Alur Selesai = selesai bulan ini (dihitung pemanggil dari
// tanggal selesai bisnis).
function hitungPerTahap(rows, selesaiBulanIni, agregatCheckpoint) {
  const perTahapRows = [];
  for (const r of rows || []) {
    if (r.status_turunan !== 'BERJALAN') continue;
    if (('litmas_id' in r || 'litmas_episode_id' in r) && !(r.litmas_episode_id || r.litmas_id)) continue; // v5.12 pipeline Litmas saja
    const ada = perTahapRows.find(
      (x) => x.tahap_turunan === r.tahap_turunan);
    if (ada) ada.c += 1;
    else perTahapRows.push({ tahap_turunan: r.tahap_turunan, c: 1 });
  }
  return TAHAP_MONITORING.map(({ tahap, label }) => ({
    tahap, label,
    jumlah: tahap === 'SELESAI' ? (selesaiBulanIni || 0)
      : perTahapRows
        .filter((r) => tahapMonitoringDari(r.tahap_turunan) === tahap)
        .reduce((total, r) => total + r.c, 0),
    ...((agregatCheckpoint || {})[tahap] || {}),
  }));
}

function normalRisiko(nilai) {
  const m = String(nilai || '').match(/tinggi|sedang|rendah/i);
  return m ? m[0].charAt(0).toUpperCase()
    + m[0].slice(1).toLowerCase() : null;
}

module.exports = {
  ALUR_TAHAP_LABEL,
  TAHAP_MONITORING,
  PETA_TAHAP_MONITORING,
  LABEL_TAHAP_MONITORING,
  tahapMonitoringDari,
  tahapMonitoringDariLabel,
  tahapLamaUntukMonitoring,
  tahapMonitoringSQL,
  PETA_PELAKSANAAN_KE_LABEL,
  labelDariPelaksanaan,
  labelProgresLitmas,
  tenggatDariJadwal,
  LITMAS_3_HARI,
  LITMAS_7_HARI,
  hariKerjaLitmas,
  normalRisiko,
  hitungPerTahap,
  checkpoint,
};
