// v4.45 — mandatori registrasi klien Dewasa (Fayhsa
// 29 Des 2026 20:35 WIB). Satu sumber daftar field wajib
// klien + penjamin Dewasa untuk wizard registrasi dan
// Ubah Data. Anak TIDAK memakai daftar ini (aturan
// v3.95/v4.40: data belum lengkap bisa jalan, fokus
// 2027). Data lama tidak dikunci retroaktif untuk
// dibuka/dilihat; gerbang hanya saat simpan baru/ubah.
'use strict';

const FIELD_KLIEN_DEWASA_V445 = [
  ['nama', 'Nama lengkap klien'],
  ['nik', 'NIK klien'],
  ['tempat_lahir', 'Tempat lahir klien'],
  ['tgl_lahir', 'Tanggal lahir klien'],
  ['jenis_kelamin', 'Jenis kelamin klien', 'pilih'],
  ['kewarganegaraan', 'Kewarganegaraan klien'],
  ['agama', 'Agama klien', 'pilih'],
  ['pekerjaan', 'Pekerjaan Terakhir klien'],
  ['pendidikan_terakhir', 'Pendidikan terakhir klien'],
  ['minat_bakat', 'Minat dan bakat klien'],
  ['kategori', 'Kategori', 'pilih'],
  ['kelurahan_id', 'Kelurahan klien', 'pilih'],
  ['alamat', 'Alamat jalan klien'],
];

const FIELD_PENJAMIN_DEWASA_V445 = [
  ['nama', 'Nama penjamin'],
  ['hubungan', 'Hubungan dengan klien'],
  ['agama', 'Agama penjamin', 'pilih'],
  ['tempat_lahir', 'Tempat lahir penjamin'],
  ['tgl_lahir', 'Tanggal lahir penjamin'],
  ['pendidikan_terakhir', 'Pendidikan penjamin'],
  ['pekerjaan', 'Pekerjaan penjamin'],
  ['alamat', 'Alamat jalan penjamin'],
  ['kelurahan', 'Kelurahan penjamin'],
  ['no_telp', 'No HP penjamin'],
  ['no_ktp', 'No KTP penjamin'],
];

function kosong(v) {
  return v === undefined || v === null || String(v).trim() === '';
}

function kurangDari(b, spesifikasi) {
  const kurang = [];
  for (const [field, label, jenis] of spesifikasi) {
    if (kosong(b ? b[field] : null)) {
      kurang.push({ field, label,
        pesan: label + (jenis === 'pilih' ? ' wajib dipilih.' : ' wajib diisi.') });
    }
  }
  return kurang;
}

// Klien Dewasa: semua field daftar Fayhsa wajib; NIK
// tepat 16 digit angka bila terisi (kosong = kurang).
function kurangKlienDewasaV445(b) {
  const kurang = kurangDari(b, FIELD_KLIEN_DEWASA_V445);
  if (b && !kosong(b.nik) && !/^\d{16}$/.test(String(b.nik).trim())) {
    kurang.push({ field: 'nik', label: 'NIK klien',
      pesan: 'NIK klien harus 16 digit angka.' });
  }
  return kurang;
}

// Penjamin Dewasa: semua field daftar Fayhsa wajib;
// No KTP tepat 16 digit, No HP format Indonesia benar
// (08…/628…/62… 10–15 digit sesudah dibersihkan).
function hpValidV445(v) {
  const d = String(v || '').replace(/[\s.\-()]/g, '').replace(/^\+/, '');
  return /^(08\d{8,12}|628\d{7,12})$/.test(d);
}
function kurangPenjaminDewasaV445(b) {
  const kurang = kurangDari(b, FIELD_PENJAMIN_DEWASA_V445);
  if (b && !kosong(b.no_ktp) && !/^\d{16}$/.test(String(b.no_ktp).trim())) {
    kurang.push({ field: 'no_ktp', label: 'No KTP penjamin',
      pesan: 'No KTP penjamin harus 16 digit angka.' });
  }
  if (b && !kosong(b.no_telp) && !hpValidV445(b.no_telp)) {
    kurang.push({ field: 'no_telp', label: 'No HP penjamin',
      pesan: 'No HP penjamin formatnya belum benar — pakai 08xxxxxxxxxx.' });
  }
  return kurang;
}

module.exports = {
  FIELD_KLIEN_DEWASA_V445,
  FIELD_PENJAMIN_DEWASA_V445,
  kurangKlienDewasaV445,
  kurangPenjaminDewasaV445,
  hpValidV445,
};
