// v3.95 — Registrasi anak data belum lengkap (Fayhsa
// 29 Des 2026 00:53 WIB). Usulan anak pendampingan/Litmas
// dari kepolisian sering datang dengan data klien/penjamin
// belum lengkap; itu tidak boleh menghambat registrasi,
// assign layanan, penunjukan PK, dan PK mulai bekerja.
// Kekurangan adalah pekerjaan Bagian Registrasi meminta
// data ke pemohon (kepolisian), bukan pekerjaan PK.
//
// Status "Data Belum Lengkap" MURNI TURUNAN dari kekosongan
// field wajib-lengkap di bawah — tanpa kolom status manual,
// hilang otomatis begitu field-nya lengkap (melengkapi
// lewat Ubah Data semua klien v3.90). Hanya kategori Anak;
// Dewasa tidak pernah kena definisi ini.
//
// Daftar field wajib-lengkap diturunkan dari form existing
// (Data Klien wizard + form Penjamin), bukan karangan:
// - Klien: nama (minimal simpan), tanggal lahir (umur
//   turunan), jenis kelamin, alamat jalan, kelurahan/
//   kecamatan (kelurahan menentukan kecamatan), dan
//   pasal/dugaan perkara (minimal usulan dari pemohon).
// - Penjamin aktif: nama, hubungan, no HP, alamat.
// Field lain (NIK, tempat lahir, agama, pendidikan,
// pekerjaan, no HP klien, KTP/KK penjamin, dst.) tidak
// menghalangi dan tidak masuk daftar ini.
'use strict';

const LABEL_BELUM_LENGKAP_V395 =
  'Data Belum Lengkap — dilengkapi Bagian Registrasi dari pemohon (kepolisian)';
const PENANGGUNG_JAWAB_V395 = 'Bagian Registrasi';
const SUMBER_DATA_V395 = 'pemohon (kepolisian)';

const FIELD_WAJIB_LENGKAP_ANAK_V395 = [
  { field: 'nama', label: 'Nama anak', kelompok: 'Klien' },
  { field: 'tgl_lahir', label: 'Tanggal lahir anak', kelompok: 'Klien' },
  { field: 'jenis_kelamin', label: 'Jenis kelamin anak', kelompok: 'Klien' },
  { field: 'alamat', label: 'Alamat anak', kelompok: 'Klien' },
  { field: 'kelurahan_kecamatan', label: 'Kelurahan/kecamatan anak', kelompok: 'Klien' },
  { field: 'pasal', label: 'Pasal/dugaan perkara', kelompok: 'Klien' },
  { field: 'penjamin_nama', label: 'Nama penjamin', kelompok: 'Penjamin' },
  { field: 'penjamin_hubungan', label: 'Hubungan penjamin dengan anak', kelompok: 'Penjamin' },
  { field: 'penjamin_no_telp', label: 'No HP penjamin', kelompok: 'Penjamin' },
  { field: 'penjamin_alamat', label: 'Alamat penjamin', kelompok: 'Penjamin' },
];

function terisiV395(nilai) {
  return nilai !== null && nilai !== undefined
    && String(nilai).trim() !== '' && String(nilai).trim() !== '-';
}
function tanggalSahV395(nilai) {
  const t = String(nilai || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(t + 'T00:00:00Z');
  return !Number.isNaN(d.getTime())
    && d.toISOString().slice(0, 10) === t;
}

// Daftar kekurangan satu klien Anak. penjaminAktif = baris
// penjamin status Aktif (atau null bila belum ada).
// Kategori selain Anak selalu kosong (Dewasa tidak berubah).
function kekuranganDataAnakV395(klien, penjaminAktif) {
  if (!klien || klien.kategori !== 'Anak') return [];
  const pj = penjaminAktif || null;
  const nilai = {
    nama: terisiV395(klien.nama),
    tgl_lahir: tanggalSahV395(klien.tgl_lahir),
    jenis_kelamin: ['L', 'P'].includes(
      String(klien.jenis_kelamin || '').trim().toUpperCase()),
    alamat: terisiV395(klien.alamat),
    kelurahan_kecamatan: terisiV395(klien.kelurahan_id)
      || terisiV395(klien.kecamatan_id),
    pasal: terisiV395(klien.pasal)
      || terisiV395(klien.perkara_utama),
    penjamin_nama: !!(pj && terisiV395(pj.nama)),
    penjamin_hubungan: !!(pj && terisiV395(pj.hubungan)),
    penjamin_no_telp: !!(pj && terisiV395(pj.no_telp)),
    penjamin_alamat: !!(pj && terisiV395(pj.alamat)),
  };
  return FIELD_WAJIB_LENGKAP_ANAK_V395
    .filter(f => !nilai[f.field])
    .map(f => ({ ...f }));
}

function statusDataAnakV395(klien, penjaminAktif) {
  const berlaku = !!(klien && klien.kategori === 'Anak');
  const kurang = kekuranganDataAnakV395(klien, penjaminAktif);
  return {
    berlaku,
    belum_lengkap: berlaku && kurang.length > 0,
    lengkap: berlaku && kurang.length === 0,
    label: berlaku && kurang.length
      ? LABEL_BELUM_LENGKAP_V395 : null,
    kurang,
    kurang_label: kurang.map(x => x.label),
    penanggung_jawab: PENANGGUNG_JAWAB_V395,
    sumber_data: SUMBER_DATA_V395,
  };
}

// Pesan gerbang belakang (anev Layak / daftar Sidang TPP):
// menyebut daftar kurangnya + arahan melengkapi lewat
// Ubah Data, dan menegaskan penanggung jawabnya Bagian
// Registrasi dari pemohon — bukan PK.
function pesanGerbangDataAnakV395(konteks, status) {
  const kurang = (status && status.kurang_label) || [];
  return `${konteks} belum bisa dilanjutkan: `
    + `${LABEL_BELUM_LENGKAP_V395}. `
    + `Yang masih kurang: ${kurang.join(', ')}. `
    + 'Bagian Registrasi melengkapi data itu dari pemohon '
    + '(kepolisian) lewat menu Registrasi → Ubah Data Klien '
    + '(data klien + penjamin), sesudah lengkap proses ini '
    + 'bisa dilanjutkan. PK tetap bisa melanjutkan '
    + 'pelaksanaan dan draft Litmas.';
}

module.exports = {
  LABEL_BELUM_LENGKAP_V395,
  PENANGGUNG_JAWAB_V395,
  SUMBER_DATA_V395,
  FIELD_WAJIB_LENGKAP_ANAK_V395,
  kekuranganDataAnakV395,
  statusDataAnakV395,
  pesanGerbangDataAnakV395,
};
