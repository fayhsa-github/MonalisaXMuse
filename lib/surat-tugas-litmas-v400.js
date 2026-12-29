// v4.00 — dua surat tugas Litmas bukan limpahan
// (Fayhsa 29 Des 2026 08:25-08:27 WIB).
//
// Litmas bukan limpahan: PK berkunjung ke dua tempat —
// klien di Lapas/Rutan/Kepolisian sesuai asal usulan, dan
// penjamin di rumahnya — sehingga Surat Perintahnya dua,
// nomor sendiri, tanggal pelaksanaan sendiri, terbit
// terpisah. Litmas limpahan (usulan dari Bapas lain): klien
// di Bapas asal, PK di sini hanya ke rumah penjamin — satu
// Surat Perintah Kunjungan Penjamin.
//
// Penanda limpahan hanya dari data existing (surat
// pelimpahan, Bapas asal, jenis Litmas limpah, pemohon
// Bapas lain). Tidak ada penanda dan pemohon kosong =
// ambigu: keperluan dua-duanya ditawarkan dan PK mengoreksi
// pilihannya sebelum terbit, sistem tidak mengarang.

const KEPERLUAN_KUNJUNGAN_KLIEN = 'KUNJUNGAN_KLIEN';
const KEPERLUAN_KUNJUNGAN_PENJAMIN = 'KUNJUNGAN_PENJAMIN';
const DAFTAR_KEPERLUAN = [KEPERLUAN_KUNJUNGAN_KLIEN,
  KEPERLUAN_KUNJUNGAN_PENJAMIN];
const LABEL_KEPERLUAN = {
  KUNJUNGAN_KLIEN: 'Kunjungan Klien',
  KUNJUNGAN_PENJAMIN: 'Kunjungan Penjamin',
};

function teksBersih(v) {
  return String(v || '').trim();
}

// Deteksi limpahan dari baris litmas/kedudukan + teks tugas.
// Mengembalikan { limpah, ambigu, penanda } — penanda menyebut
// sumber datanya supaya bisa ditampilkan jujur ke PK.
function deteksiLimpahLitmasV400(o) {
  const lit = (o && o.litmas) || {};
  const ked = (o && o.kedudukan) || {};
  const teks = teksBersih(o && o.teks).toLowerCase();
  const penanda = [];
  if (teksBersih(lit.no_surat_pelimpahan)
      || teksBersih(lit.tgl_surat_pelimpahan)) {
    penanda.push('surat pelimpahan tercatat');
  }
  if (teksBersih(lit.bapas_asal)) penanda.push('Bapas asal tercatat');
  const jenisLitmas = teksBersih(lit.jenis_litmas).toLowerCase();
  if (/limpah|pelimpahan/.test(jenisLitmas)) {
    penanda.push('jenis Litmas limpah');
  }
  const pemohon = teksBersih(lit.pemohon);
  const pemohonBapasLain = /\bbapas\b/i.test(pemohon)
    && !/jakarta barat/i.test(pemohon);
  if (pemohonBapasLain) penanda.push('pemohon Bapas lain');
  if (/limpah|pelimpahan|antar[- ]bapas/.test(teks)
      && !penanda.length) {
    penanda.push('tugas menyebut limpah');
  }
  const jenisKed = teksBersih(ked.jenis).toUpperCase();
  if (jenisKed === 'PELIMPAHAN') penanda.push('kedudukan pelimpahan');
  const limpah = penanda.length > 0;
  // Ambigu: tidak ada penanda limpah dan asal usulan tidak
  // jelas (pemohon kosong) — PK yang menentukan keperluan.
  const ambigu = !limpah && !pemohon;
  return { limpah, ambigu, penanda };
}

// Daftar keperluan Surat Perintah untuk satu Litmas.
// Bukan limpahan: Kunjungan Klien + Kunjungan Penjamin.
// Limpahan: Kunjungan Penjamin saja. Ambigu: dua-duanya
// ditawarkan berlabel dapat dikoreksi.
function keperluanSuratTugasLitmasV400(o) {
  const deteksi = (o && o.deteksi) || { limpah: false, ambigu: false };
  const pemohon = teksBersih(o && o.pemohon);
  const penjaminNama = teksBersih(o && o.penjaminNama);
  const penjaminAlamat = teksBersih(o && o.penjaminAlamat);
  const tempatPenjamin = 'Rumah penjamin'
    + (penjaminNama ? ' (' + penjaminNama + ')' : '')
    + (penjaminAlamat ? ' — ' + penjaminAlamat : '');
  const penjamin = {
    kode: KEPERLUAN_KUNJUNGAN_PENJAMIN,
    label: LABEL_KEPERLUAN[KEPERLUAN_KUNJUNGAN_PENJAMIN],
    tempat: tempatPenjamin,
    bukti: 'Foto penjamin',
  };
  if (deteksi.limpah) return [penjamin];
  const klien = {
    kode: KEPERLUAN_KUNJUNGAN_KLIEN,
    label: LABEL_KEPERLUAN[KEPERLUAN_KUNJUNGAN_KLIEN],
    tempat: pemohon || 'Lapas/Rutan/Kepolisian asal usulan',
    bukti: 'Foto wawancara klien',
  };
  return [klien, penjamin];
}

// Keperluan kiriman PK sah untuk keadaan Litmas ini?
// Limpahan pasti: Kunjungan Klien ditolak jujur. Ambigu:
// dua-duanya boleh (koreksi PK). Bukan Litmas: keperluan
// tidak dipakai (null).
function validasiKeperluanV400(deteksi, keperluan) {
  const kode = teksBersih(keperluan).toUpperCase();
  if (!kode) return { keperluan: null };
  if (!DAFTAR_KEPERLUAN.includes(kode)) {
    return { error: 'Keperluan Surat Perintah tidak dikenal — '
      + 'pilih Kunjungan Klien atau Kunjungan Penjamin.' };
  }
  if (deteksi && deteksi.limpah
      && kode === KEPERLUAN_KUNJUNGAN_KLIEN) {
    return { error: 'Litmas ini limpahan dari Bapas lain — '
      + 'Surat Perintahnya satu, Kunjungan Penjamin saja. '
      + 'Nomor belum diambil.' };
  }
  return { keperluan: kode };
}

module.exports = {
  KEPERLUAN_KUNJUNGAN_KLIEN,
  KEPERLUAN_KUNJUNGAN_PENJAMIN,
  DAFTAR_KEPERLUAN,
  LABEL_KEPERLUAN,
  deteksiLimpahLitmasV400,
  keperluanSuratTugasLitmasV400,
  validasiKeperluanV400,
};
