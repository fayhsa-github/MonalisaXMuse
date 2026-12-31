// v4.02 — checkpoint tanggal tiap status/tahap
// (Fayhsa 29 Des 2026 08:36 WIB): tiap tahap ada
// tanggal checkpoint-nya, turunan aktivitas
// sebenarnya, satu sumber server untuk Monitoring,
// Tugas Saya (Detail), Profil Klien, Beranda, mobile.
// Tahap yang aktivitasnya belum ada tanggalnya kosong
// jujur (null) — tidak dikarang dari updated_at.
'use strict';

const CHECKPOINT_V402 = [
  { kode: 'registrasi', label: 'Registrasi' },
  // v4.12 — Assign Layanan + Penunjukan PK satu wizard,
  // satu checkpoint sekalian (Fayhsa 29 Des 2026 09:43).
  { kode: 'assign_penunjukan', label: 'Assign & Penunjukan PK' },
  { kode: 'bukti', label: 'Bukti Pelaksanaan' },
  { kode: 'draft', label: 'Draft Litmas' },
  { kode: 'anev', label: 'Anev' },
  { kode: 'layak', label: 'Layak Sidang' },
  { kode: 'tpp', label: 'Sidang TPP' },
  { kode: 'srikandi', label: 'Terkirim Srikandi' },
  { kode: 'wajib_lapor', label: 'Wajib Lapor Terakhir' },
  { kode: 'pengakhiran', label: 'Pengakhiran' },
  // v5.13 — checkpoint penutup = action penutup layanan
  // (satu definisi dengan tugas selesai otomatis v4.68).
  { kode: 'laporan_pendampingan', label: 'Laporan Pendampingan' },
  { kode: 'pengawasan_selesai', label: 'Pengawasan Selesai' },
  { kode: 'jam_kerja_sosial', label: 'Jam Kerja Sosial Penuh' },
  { kode: 'masa_after_care', label: 'Masa After Care Berakhir' },
  { kode: 'evaluasi_akhir', label: 'Evaluasi Akhir' },
];

// v4.03 — checkpoint per layanan (Fayhsa 29 Des 2026):
// Litmas berhenti Terkirim Srikandi, tidak sampai Wajib
// Lapor Terakhir/Pengakhiran; Pembimbingan wajib lapor +
// pengakhiran; layanan lain sesuai layanannya.
const CHECKPOINT_PER_LAYANAN_V403 = {
  LITMAS: ['registrasi', 'assign_penunjukan', 'bukti',
    'draft', 'anev', 'layak', 'tpp', 'srikandi'],
  PEMBIMBINGAN: ['registrasi', 'assign_penunjukan',
    'wajib_lapor', 'pengakhiran'],
  PENDAMPINGAN: ['registrasi', 'assign_penunjukan', 'bukti',
    'laporan_pendampingan'],
  PENGAWASAN: ['registrasi', 'assign_penunjukan', 'bukti',
    'pengawasan_selesai'],
  KERJA_SOSIAL: ['registrasi', 'assign_penunjukan',
    'jam_kerja_sosial'],
  AFTER_CARE: ['registrasi', 'assign_penunjukan',
    'masa_after_care'],
  LATIHAN_KERJA: ['registrasi', 'assign_penunjukan',
    'bukti', 'evaluasi_akhir'],
  LAINNYA: ['registrasi', 'assign_penunjukan', 'bukti'],
};

// Tahap pipeline Monitoring (9 tahap) -> checkpoint
// yang menandai masuk tahap itu, untuk tanggal
// checkpoint agregat Beranda/Monitoring.
const CHECKPOINT_TAHAP_MONITORING_V402 = {
  USULAN_MASUK: 'registrasi',
  REGISTRASI: 'assign_penunjukan',
  PELAKSANAAN: 'assign_penunjukan',
  LITMAS_SELESAI: 'draft',
  ANEV: 'anev',
  ANTRIAN_TPP: 'layak',
  SIDANG_TPP: 'tpp',
  FINALISASI: 'tpp',
  SELESAI: 'srikandi',
};

const BULAN_SINGKAT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// Normalisasi nilai tanggal/waktu apa pun ke
// 'YYYY-MM-DD' yang benar-benar tanggal sah;
// selain itu null (kosong jujur).
function tanggalCheckpointV402(nilai) {
  if (nilai === null || nilai === undefined) return null;
  const s = String(nilai).trim().slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const th = Number(m[1]), bl = Number(m[2]), tg = Number(m[3]);
  if (bl < 1 || bl > 12 || tg < 1 || tg > 31) return null;
  const d = new Date(Date.UTC(th, bl - 1, tg));
  if (d.getUTCFullYear() !== th || d.getUTCMonth() !== bl - 1
    || d.getUTCDate() !== tg) return null;
  return s;
}

// Format Indonesia ringkas: '29 Des 2026'.
function labelTanggalCheckpointV402(nilai) {
  const s = tanggalCheckpointV402(nilai);
  if (!s) return null;
  return Number(s.slice(8, 10)) + ' '
    + BULAN_SINGKAT_ID[Number(s.slice(5, 7)) - 1] + ' '
    + s.slice(0, 4);
}

// fakta: { registrasi: tanggal, assign: tanggal, ... }
// -> daftar checkpoint berurutan, tanggal null bila
// aktivitasnya belum ada.
function susunCheckpointV402(fakta, layanan) {
  const f = fakta || {};
  const kodeLayanan = CHECKPOINT_PER_LAYANAN_V403[layanan]
    ? layanan : null;
  const daftarKode = kodeLayanan
    ? CHECKPOINT_PER_LAYANAN_V403[kodeLayanan] : null;
  return CHECKPOINT_V402
    .filter(({ kode }) => !daftarKode || daftarKode.includes(kode))
    .map(({ kode, label }) => {
    // Tanggal checkpoint gabungan = penunjukan yang
    // menyelesaikan wizard; assign saja bila penunjukan
    // belum tercatat. Bukan tanggal karangan.
    const mentah = kode === 'assign_penunjukan'
      ? (f.assign_penunjukan || f.penunjukan || f.assign)
      : f[kode];
    const tanggal = tanggalCheckpointV402(mentah);
    // v4.12 — pemeriksa Anev belum menerima: tahap
    // berikutnya Menunggu Anev (titik emas), walau
    // tanggal masuk Anev sudah tercatat.
    const berikut = kode === 'anev' && !!f.anev_menunggu;
    return {
      kode, label, tanggal,
      tanggal_label: labelTanggalCheckpointV402(tanggal),
      sudah: !!tanggal && !berikut,
      berikut,
    };
  });
}

// Checkpoint terakhir yang sudah tercapai (paling
// kanan berurutan tahap yang tanggalnya ada).
function checkpointTerakhirV402(daftar) {
  const ada = (daftar || []).filter(c => c && c.sudah);
  return ada.length ? ada[ada.length - 1] : null;
}

// Agregat per tahap Monitoring dari banyak episode:
// tanggal checkpoint TERAKHIR ada episode yang masuk
// tahap itu (null bila belum ada), dalam scope yang
// sama dengan hitungan pipeline-nya.
function agregatCheckpointTahapV402(daftarPerEpisode) {
  const hasil = {};
  for (const [tahap, kode] of Object.entries(
    CHECKPOINT_TAHAP_MONITORING_V402)) {
    let terakhir = null;
    for (const daftar of daftarPerEpisode || []) {
      const c = (daftar || []).find(x => x.kode === kode);
      if (c && c.tanggal && (!terakhir || c.tanggal > terakhir)) {
        terakhir = c.tanggal;
      }
    }
    hasil[tahap] = {
      checkpoint_tanggal: terakhir,
      checkpoint_tanggal_label: labelTanggalCheckpointV402(terakhir),
      checkpoint_label: (CHECKPOINT_V402.find(c => c.kode === kode)
        || {}).label || null,
    };
  }
  return hasil;
}

// v4.12 — klasifikasi layanan checkpoint satu sumber.
// Episode Litmas PB/CB/CMB kedudukannya berprogram
// PB/CB/CMB (program reintegrasi tujuannya), jadi program
// TIDAK boleh mengalahkan jenis Litmas/konteks episode:
// itu sebab checkpoint Litmas tampil Pembimbingan
// (Wajib Lapor/Pengakhiran) di screenshot 09:43 WIB.
// Konteks eksplisit pemanggil (layanan) menang; jenis
// kedudukan "Litmas ..." berikutnya; program terakhir.
// litmas_id saja tidak memaksa Litmas, supaya riwayat
// Pembimbingan yang tertaut Litmas lama tetap
// Pembimbingan.
function klasifikasiCheckpointV412(o) {
  const e = o || {};
  const eksplisit = String(e.layanan || '').toUpperCase();
  if (CHECKPOINT_PER_LAYANAN_V403[eksplisit]) return eksplisit;
  const program = String(e.program || '').toUpperCase();
  const jenis = String(e.jenis || '').toLowerCase();
  if (/^litmas\b/.test(jenis) || program === 'LITMAS'
      || /penelitian kemasyarakatan/.test(jenis)) return 'LITMAS';
  if (/^(PB|CB|CMB|ASIMILASI|ASS|PIB|PINDAH)$/.test(program)
      || /pembimbingan/.test(jenis)) return 'PEMBIMBINGAN';
  if (program === 'LATIHAN_KERJA' || /latihan kerja/.test(jenis))
    return 'LATIHAN_KERJA';
  if (program === 'KERJA_SOSIAL' || /kerja sosial/.test(jenis))
    return 'KERJA_SOSIAL';
  if (program === 'AFTER_CARE' || program === 'AFTERCARE'
      || /after ?care/.test(jenis)) return 'AFTER_CARE';
  if (program === 'PENGAWASAN' || /pengawasan/.test(jenis))
    return 'PENGAWASAN';
  if (program === 'PENDAMPINGAN' || /pendampingan/.test(jenis))
    return 'PENDAMPINGAN';
  return 'LAINNYA';
}

module.exports = {
  CHECKPOINT_V402,
  CHECKPOINT_PER_LAYANAN_V403,
  CHECKPOINT_TAHAP_MONITORING_V402,
  tanggalCheckpointV402,
  labelTanggalCheckpointV402,
  susunCheckpointV402,
  checkpointTerakhirV402,
  agregatCheckpointTahapV402,
  klasifikasiCheckpointV412,
};
