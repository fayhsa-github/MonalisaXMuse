'use strict';
// v4.62 — isian daftar Sidang TPP dibedakan per jenis
// (Fayhsa 29 Des 2026 23:06 WIB): Litmas, izin keluar negeri,
// pencabutan, diversi, pengadilan anak, lainnya. Field wajib
// mengikuti jenisnya; yang otomatis terisi dihitung lengkap
// dan tidak diisi lagi (v4.61), PK hanya melengkapi yang
// belum otomatis + Rekomendasi + Deskripsi Usulan.
// Modul murni tanpa DB; definisi 26 field Litmas tetap
// satu sumber lib/sidang-tpp-v438.js.
const v438 = require('./sidang-tpp-v438');

// Field khusus per jenis di luar 26 field Litmas.
const FIELD_KHUSUS_TPP_V462 = [
  ['tujuan_negara', 'Negara Tujuan'],
  ['alasan_izin_keluar_negeri', 'Alasan Izin Keluar Negeri'],
  ['tanggal_berangkat', 'Tanggal Berangkat'],
  ['tanggal_kembali', 'Tanggal Kembali'],
  ['alamat_selama_izin', 'Alamat Selama Izin'],
  ['alasan_pencabutan', 'Alasan Pencabutan'],
  ['pelanggaran_pembimbingan', 'Pelanggaran Pembimbingan'],
  ['tanggal_pelanggaran', 'Tanggal Pelanggaran'],
  ['kesepakatan_diversi', 'Kesepakatan Diversi'],
  ['pihak_korban', 'Pihak Korban'],
  ['tanggal_kejadian', 'Tanggal Kejadian'],
  ['nama_pengadilan', 'Nama Pengadilan'],
  ['nomor_perkara_pengadilan', 'Nomor Perkara Pengadilan'],
  ['tanggal_sidang_pengadilan', 'Tanggal Sidang Pengadilan'],
];
const FIELD_SEMUA_TPP_V462 = [
  ...v438.FIELD_ISIAN_TPP_V438, ...FIELD_KHUSUS_TPP_V462];
const LABEL_FIELD_V462 = new Map(FIELD_SEMUA_TPP_V462);
const FIELD_TANGGAL_KHUSUS_V462 = ['tanggal_berangkat',
  'tanggal_kembali', 'tanggal_pelanggaran', 'tanggal_kejadian',
  'tanggal_sidang_pengadilan'];

// Inti semua jenis daftar Sidang TPP.
const INTI_V462 = ['nama_klien', 'perkara', 'asal_permohonan',
  'nama_pk', 'tanggal_sidang', 'tanggal_lahir_klien',
  'jenis_kelamin_klien', 'pekerjaan_klien', 'jenis_usulan',
  'nama_penjamin', 'hubungan_penjamin', 'pekerjaan_penjamin',
  'alamat_penjamin', 'rekomendasi', 'deskripsi_usulan',
  'kategori'];
const JENIS_DAFTAR_TPP_V462 = {
  LITMAS: { label: 'Litmas',
    field: v438.KUNCI_ISIAN_TPP_V438 },
  IZIN_KELUAR_NEGERI: { label: 'Izin Keluar Negeri',
    field: [...INTI_V462, 'no_register_litmas',
      'lama_pidana_denda_subsider', 'tanggal_ekspirasi',
      'residivisme', 'nilai_rri', 'skor_ispn', 'kriminogenik',
      'tujuan_negara', 'alasan_izin_keluar_negeri',
      'tanggal_berangkat', 'tanggal_kembali',
      'alamat_selama_izin'] },
  PENCABUTAN: { label: 'Pencabutan',
    field: [...INTI_V462, 'no_register_litmas',
      'lama_pidana_denda_subsider', 'tanggal_ekspirasi',
      'residivisme', 'nilai_rri', 'skor_ispn', 'kriminogenik',
      'alasan_pencabutan', 'pelanggaran_pembimbingan',
      'tanggal_pelanggaran'] },
  DIVERSI: { label: 'Diversi',
    field: [...INTI_V462, 'no_register_litmas', 'residivisme',
      'kriminogenik', 'kesepakatan_diversi', 'pihak_korban',
      'tanggal_kejadian'] },
  PENGADILAN_ANAK: { label: 'Pengadilan Anak',
    field: [...INTI_V462, 'no_register_litmas', 'residivisme',
      'skor_ispn', 'kriminogenik', 'nama_pengadilan',
      'nomor_perkara_pengadilan', 'tanggal_sidang_pengadilan'] },
  LAINNYA: { label: 'Lainnya', field: [...INTI_V462] },
};
// Urutan tampil field mengikuti urutan master (26 Litmas lalu
// khusus), bukan urutan susun definisi jenis di atas.
for (const jenis of Object.values(JENIS_DAFTAR_TPP_V462)) {
  const himpunan = new Set(jenis.field);
  jenis.field = FIELD_SEMUA_TPP_V462.map(([k]) => k)
    .filter(k => himpunan.has(k));
}
const KODE_JENIS_V462 = Object.keys(JENIS_DAFTAR_TPP_V462);

function normalV462(v) {
  return String(v || '').trim().toUpperCase()
    .replace(/[\s-]+/g, '_');
}
// Jenis daftar dari pilihan eksplisit form (bila sah), jenis
// jadwal sidang (IZIN/PENCABUTAN), lalu jenis usulan/Litmas
// registrasi. Program Litmas dikenal = LITMAS; jenis usulan
// tidak dikenal = LAINNYA; tanpa petunjuk = LITMAS (jalur
// antrean resmi memang Litmas lulus anev).
const PROGRAM_LITMAS_V462 = new Set(['PB', 'CB', 'CMB',
  'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CMK',
  'CUTI_KELUARGA', 'GRASI', 'MUTASI', 'ANTAR_BAPAS',
  'PEMBINAAN_AWAL', 'PEMBIMBINGAN_AWAL', 'PERUBAHAN_PIDANA',
  'PERAWATAN_LPAS', 'PEMBINAAN_LPKA', 'ASESMEN', 'SAKSI_KORBAN',
  'ANAK_DI_BAWAH_12', 'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE',
  'LATIHAN_KERJA', 'PENDAMPINGAN', 'PRA_PENUNTUTAN',
  'PELAYANAN_RUTAN', 'PERADILAN_DEWASA', 'LITMAS']);
function tentukanJenisDaftarTppV462(o) {
  const p = o || {};
  const eksplisit = normalV462(p.eksplisit);
  if (JENIS_DAFTAR_TPP_V462[eksplisit]) return eksplisit;
  const jadwal = normalV462(p.jenisSidang);
  if (jadwal === 'IZIN') return 'IZIN_KELUAR_NEGERI';
  if (jadwal === 'PENCABUTAN') return 'PENCABUTAN';
  const usulan = normalV462(p.jenisUsulan)
    || normalV462(p.jenisLitmas);
  if (!usulan) return 'LITMAS';
  if (usulan.includes('DIVERSI')) return 'DIVERSI';
  if (usulan.includes('PENCABUTAN')) return 'PENCABUTAN';
  if (usulan.includes('LUAR_NEGERI') || usulan === 'IZIN'
      || usulan.startsWith('IZIN_')) return 'IZIN_KELUAR_NEGERI';
  if (usulan.includes('PERADILAN_ANAK')
      || usulan.includes('PENGADILAN_ANAK')
      || usulan.includes('SIDANG_ANAK')
      || (usulan === 'SIDANG'
        && normalV462(p.kategori) === 'ANAK')) {
    return 'PENGADILAN_ANAK';
  }
  if (PROGRAM_LITMAS_V462.has(usulan)
      || usulan.startsWith('LITMAS')) return 'LITMAS';
  return 'LAINNYA';
}
function infoJenisDaftarTppV462(kode) {
  const k = JENIS_DAFTAR_TPP_V462[kode] ? kode : 'LITMAS';
  const j = JENIS_DAFTAR_TPP_V462[k];
  return { kode: k, label: j.label,
    field: j.field.map(kunci => ({ kunci,
      label: LABEL_FIELD_V462.get(kunci) })) };
}
// Gabung otomatis + manual untuk semua field (26 + khusus):
// otomatis menang kecuali Rekomendasi/Deskripsi Usulan (PK).
function gabungIsianJenisTppV462(otomatis, manual) {
  const o = otomatis || {}, m = manual || {}, hasil = {};
  for (const [kunci] of FIELD_SEMUA_TPP_V462) {
    hasil[kunci] = v438.FIELD_PK_TPP_V438.includes(kunci)
      ? (v438.bersihV438(m[kunci]) || v438.bersihV438(o[kunci]))
      : (v438.bersihV438(o[kunci]) || v438.bersihV438(m[kunci]));
  }
  return hasil;
}
function fieldKurangJenisTppV462(kode, isian) {
  const info = infoJenisDaftarTppV462(kode);
  return info.field
    .filter(({ kunci }) => !v438.bersihV438(isian && isian[kunci]));
}
// Laporan bulanan: kolom Jenis Daftar + gabungan semua field
// (26 Litmas + khusus per jenis) supaya tiap jenis terbaca
// dalam satu laporan Operator TPP.
function laporanBulananCsvV462(baris) {
  const kepala = ['Jenis Daftar',
    ...FIELD_SEMUA_TPP_V462.map(([, l]) => l),
    'Keputusan', 'Catatan Keputusan'];
  const isi = (baris || []).map(r => [
    (r.jenis_daftar && r.jenis_daftar.label) || 'Litmas',
    ...FIELD_SEMUA_TPP_V462.map(([k]) => (r.isian || {})[k] || ''),
    r.keputusan || '', r.catatan_keputusan || '',
  ].map(v438.csvSelV438).join(','));
  return '\uFEFF' + [kepala.map(v438.csvSelV438).join(','),
    ...isi].join('\r\n') + '\r\n';
}
module.exports = {
  FIELD_KHUSUS_TPP_V462, FIELD_SEMUA_TPP_V462,
  FIELD_TANGGAL_KHUSUS_V462, JENIS_DAFTAR_TPP_V462,
  KODE_JENIS_V462, tentukanJenisDaftarTppV462,
  infoJenisDaftarTppV462, gabungIsianJenisTppV462,
  fieldKurangJenisTppV462, laporanBulananCsvV462,
};
