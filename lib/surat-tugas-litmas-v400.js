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
// v5.29 (Fayhsa 31 Des 2026 17:19 WIB): Anak keperluan
// sprintnya sendiri-sendiri — Kepolisian, Orang Tua, dan
// Korban — masing-masing satu nomor urut tersimpan.
const KEPERLUAN_KUNJUNGAN_KEPOLISIAN = 'KUNJUNGAN_KEPOLISIAN';
const KEPERLUAN_KUNJUNGAN_ORANG_TUA = 'KUNJUNGAN_ORANG_TUA';
const KEPERLUAN_KUNJUNGAN_KORBAN = 'KUNJUNGAN_KORBAN';
const DAFTAR_KEPERLUAN_DEWASA = [KEPERLUAN_KUNJUNGAN_KLIEN,
  KEPERLUAN_KUNJUNGAN_PENJAMIN];
const DAFTAR_KEPERLUAN_ANAK = [KEPERLUAN_KUNJUNGAN_KEPOLISIAN,
  KEPERLUAN_KUNJUNGAN_ORANG_TUA, KEPERLUAN_KUNJUNGAN_KORBAN];
const DAFTAR_KEPERLUAN = [...DAFTAR_KEPERLUAN_DEWASA,
  ...DAFTAR_KEPERLUAN_ANAK];
const LABEL_KEPERLUAN = {
  KUNJUNGAN_KLIEN: 'Kunjungan Klien',
  KUNJUNGAN_PENJAMIN: 'Kunjungan Penjamin',
  KUNJUNGAN_KEPOLISIAN: 'Kunjungan Kepolisian',
  KUNJUNGAN_ORANG_TUA: 'Kunjungan Orang Tua',
  KUNJUNGAN_KORBAN: 'Kunjungan Korban',
};
// Nomor lama Anak berkode Dewasa tetap nomor keperluan
// padanannya: Klien -> Kepolisian, Penjamin -> Orang Tua.
// Generate PDF lagi memakai nomor lama itu, tidak ambil baru.
const ALIAS_KEPERLUAN_ANAK_V529 = {
  KUNJUNGAN_KLIEN: KEPERLUAN_KUNJUNGAN_KEPOLISIAN,
  KUNJUNGAN_PENJAMIN: KEPERLUAN_KUNJUNGAN_ORANG_TUA,
};
function anakDariOpsiV529(o) {
  if (!o) return false;
  if (typeof o.anak === 'boolean') return o.anak;
  return /anak/i.test(String(o.kategori || ''));
}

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
  // v5.29 — Anak: Kepolisian + Orang Tua + Korban, tiga
  // Surat Perintah bernomor urut sendiri-sendiri tersimpan.
  // Limpahan Anak: Orang Tua saja (anak di Bapas asal).
  if (anakDariOpsiV529(o)) {
    const orangTua = {
      kode: KEPERLUAN_KUNJUNGAN_ORANG_TUA,
      label: LABEL_KEPERLUAN[KEPERLUAN_KUNJUNGAN_ORANG_TUA],
      tempat: 'Rumah orang tua'
        + (penjaminNama ? ' (' + penjaminNama + ')' : '')
        + (penjaminAlamat ? ' — ' + penjaminAlamat : ''),
      bukti: 'Foto penjamin',
    };
    if (deteksi.limpah) return [orangTua];
    return [
      { kode: KEPERLUAN_KUNJUNGAN_KEPOLISIAN,
        label: LABEL_KEPERLUAN[KEPERLUAN_KUNJUNGAN_KEPOLISIAN],
        tempat: pemohon || 'Kepolisian asal usulan',
        bukti: 'Foto wawancara klien' },
      orangTua,
      { kode: KEPERLUAN_KUNJUNGAN_KORBAN,
        label: LABEL_KEPERLUAN[KEPERLUAN_KUNJUNGAN_KORBAN],
        tempat: 'Rumah korban',
        bukti: 'Foto korban' },
    ];
  }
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
function validasiKeperluanV400(deteksi, keperluan, opsi) {
  const kode = teksBersih(keperluan).toUpperCase();
  if (!kode) return { keperluan: null };
  if (!DAFTAR_KEPERLUAN.includes(kode)) {
    return { error: 'Keperluan Surat Perintah tidak dikenal — '
      + 'pilih keperluan kunjungan tugas ini.' };
  }
  const anak = anakDariOpsiV529(opsi);
  if (anak && DAFTAR_KEPERLUAN_DEWASA.includes(kode)) {
    return { error: 'Litmas Anak keperluan Surat Perintahnya '
      + 'Kunjungan Kepolisian, Kunjungan Orang Tua, atau '
      + 'Kunjungan Korban. Nomor belum diambil.' };
  }
  if (!anak && opsi && (opsi.kategori || typeof opsi.anak === 'boolean')
      && DAFTAR_KEPERLUAN_ANAK.includes(kode)) {
    return { error: 'Keperluan Kepolisian/Orang Tua/Korban '
      + 'hanya untuk Litmas Anak — Dewasa Kunjungan Klien '
      + '(Lapas/Rutan) dan Kunjungan Penjamin. '
      + 'Nomor belum diambil.' };
  }
  if (deteksi && deteksi.limpah
      && kode !== KEPERLUAN_KUNJUNGAN_PENJAMIN
      && kode !== KEPERLUAN_KUNJUNGAN_ORANG_TUA) {
    return { error: 'Litmas ini limpahan dari Bapas lain — '
      + 'Surat Perintahnya satu, '
      + (anak ? 'Kunjungan Orang Tua' : 'Kunjungan Penjamin')
      + ' saja. Nomor belum diambil.' };
  }
  return { keperluan: kode };
}

module.exports = {
  KEPERLUAN_KUNJUNGAN_KLIEN,
  KEPERLUAN_KUNJUNGAN_PENJAMIN,
  KEPERLUAN_KUNJUNGAN_KEPOLISIAN,
  KEPERLUAN_KUNJUNGAN_ORANG_TUA,
  KEPERLUAN_KUNJUNGAN_KORBAN,
  DAFTAR_KEPERLUAN,
  DAFTAR_KEPERLUAN_DEWASA,
  DAFTAR_KEPERLUAN_ANAK,
  ALIAS_KEPERLUAN_ANAK_V529,
  anakDariOpsiV529,
  LABEL_KEPERLUAN,
  deteksiLimpahLitmasV400,
  keperluanSuratTugasLitmasV400,
  validasiKeperluanV400,
};
