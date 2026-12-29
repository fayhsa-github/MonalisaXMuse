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
  { kode: 'assign', label: 'Assign Layanan' },
  { kode: 'penunjukan', label: 'Penunjukan PK' },
  { kode: 'bukti', label: 'Bukti Pelaksanaan' },
  { kode: 'draft', label: 'Draft Litmas' },
  { kode: 'anev', label: 'Anev' },
  { kode: 'layak', label: 'Layak Sidang' },
  { kode: 'tpp', label: 'Sidang TPP' },
  { kode: 'srikandi', label: 'Kirim Srikandi' },
  { kode: 'wajib_lapor', label: 'Wajib Lapor Terakhir' },
  { kode: 'pengakhiran', label: 'Pengakhiran' },
];

// Tahap pipeline Monitoring (9 tahap) -> checkpoint
// yang menandai masuk tahap itu, untuk tanggal
// checkpoint agregat Beranda/Monitoring.
const CHECKPOINT_TAHAP_MONITORING_V402 = {
  USULAN_MASUK: 'registrasi',
  REGISTRASI: 'assign',
  PELAKSANAAN: 'penunjukan',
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
function susunCheckpointV402(fakta) {
  const f = fakta || {};
  return CHECKPOINT_V402.map(({ kode, label }) => {
    const tanggal = tanggalCheckpointV402(f[kode]);
    return {
      kode, label, tanggal,
      tanggal_label: labelTanggalCheckpointV402(tanggal),
      sudah: !!tanggal,
    };
  });
}

// Checkpoint terakhir yang sudah tercapai (paling
// kanan berurutan tahap yang tanggalnya ada).
function checkpointTerakhirV402(daftar) {
  const ada = (daftar || []).filter(c => c && c.tanggal);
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

module.exports = {
  CHECKPOINT_V402,
  CHECKPOINT_TAHAP_MONITORING_V402,
  tanggalCheckpointV402,
  labelTanggalCheckpointV402,
  susunCheckpointV402,
  checkpointTerakhirV402,
  agregatCheckpointTahapV402,
};
