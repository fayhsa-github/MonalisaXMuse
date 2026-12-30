// v4.69 — Nomor register layanan per jenis (Fayhsa
// 30 Des 2026 11:56 WIB): registrasi Pendampingan, Litmas,
// dan jenis layanan lainnya punya tombol Generate di
// samping field nomor registernya; nomor diterbitkan
// server per jenis layanan + tahun, tidak dobel.
// Format sama pola register Litmas existing:
// URUT/KODE/TANGGAL/BULAN_ROMAWI/TAHUN.
// Kode tiap jenis layanan unik supaya nomor dua jenis
// berbeda tidak pernah sama persis walau urutnya sama.

const BULAN_ROMAWI_V469 = ['I', 'II', 'III', 'IV', 'V', 'VI',
  'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// Kode Litmas mengikuti pola nyata existing (cermin
// KODE_NOMOR_LITMAS server.js); anak akhiran .An.
const KODE_LITMAS_V469 = {
  'Litmas PB': 'Lit.PB', 'Litmas CB': 'Lit.CB',
  'Litmas CMB': 'Lit.CMB', 'Litmas Asimilasi': 'Lit.Ass',
  'Litmas CMK': 'Lit.CMK', 'Litmas Mutasi': 'Lit.Mutasi',
  'Litmas Pembinaan Awal': 'Lit.AWAL', 'Litmas Grasi': 'Lit.GRASI',
  'Litmas Perubahan Pidana': 'Lit.PERPID',
  'Litmas Pembinaan LPKA': 'Lit.PEMBINAAN_LPKA',
  'Litmas Diversi': 'Lit.Div',
  'Litmas Peradilan Anak': 'Lit.PA',
  'Litmas Anak <12 thn': 'Lit.12TH',
  'Litmas Perawatan LPAS': 'Lit.Perawatan',
  'Litmas Sidang/Pengadilan': 'Lit.PA',
};
const KODE_LITMAS_ANAK_V469 = {
  'Litmas PB': 'Lit.PB.An', 'Litmas CB': 'Lit.CB.An',
  'Litmas Pembinaan Awal': 'Lit.Awal.An',
  'Litmas Mutasi': 'Lit.Mutasi.An',
  'Litmas Perawatan LPAS': 'Lit.Perawatan.An',
};

// v4.70 (Fayhsa 30 Des 2026 12:19 WIB) — format nomor
// registrasi Pendampingan STANDAR yang berlaku di register
// pendampingan (2025-2026): URUT/PEND.<POL|KJ|PN>.A/
// TANGGAL/BULAN_ROMAWI/TAHUN, diversi PEND.DIV.<...>.A,
// akhiran .A = Anak, .D = Dewasa. Kode singkatan buatan
// v4.69 (Pdp.Pol dst) tidak diterbitkan lagi; nomor lama
// pola itu + pola 2024 (Pendampingan.Pol dst, Div.Pol dst)
// tetap terbaca urutnya supaya urutan standar melanjutkan,
// bukan mulai dari nol / dobel.
const KODE_PENDAMPINGAN_ANAK_V470 = {
  'Pendampingan Kepolisian': 'PEND.POL.A',
  'Pendampingan Kejaksaan': 'PEND.KJ.A',
  'Pendampingan Pengadilan': 'PEND.PN.A',
  'Pendampingan Diversi Kepolisian': 'PEND.DIV.POL.A',
  'Pendampingan Diversi Kejaksaan': 'PEND.DIV.KJ.A',
  'Pendampingan Diversi Pengadilan': 'PEND.DIV.PN.A',
};
const KODE_PENDAMPINGAN_DEWASA_V470 = {
  'Pendampingan Kepolisian': 'PEND.POL.D',
  'Pendampingan Kejaksaan': 'PEND.KJ.D',
  'Pendampingan Pengadilan': 'PEND.PN.D',
  'Pendampingan Diversi Kepolisian': 'PEND.DIV.POL.D',
  'Pendampingan Diversi Kejaksaan': 'PEND.DIV.KJ.D',
  'Pendampingan Diversi Pengadilan': 'PEND.DIV.PN.D',
};
const ALIAS_KODE_PENDAMPINGAN_V470 = {
  'PEND.POL.A': ['Pdp.Pol', 'Pendampingan.Pol'],
  'PEND.KJ.A': ['Pdp.Kjk', 'Pendampingan.Kjk'],
  'PEND.PN.A': ['Pdp.PN', 'Pendampingan.PN'],
  'PEND.DIV.POL.A': ['Pdp.Div.Pol', 'Div.Pol'],
  'PEND.DIV.KJ.A': ['Pdp.Div.Kjk', 'Div.Kjk'],
  'PEND.DIV.PN.A': ['Pdp.Div.PN', 'Div.PN'],
  'PEND.POL.D': ['Pdp.Pol', 'Pendampingan.Pol'],
  'PEND.KJ.D': ['Pdp.Kjk', 'Pendampingan.Kjk'],
  'PEND.PN.D': ['Pdp.PN', 'Pendampingan.PN'],
  'PEND.DIV.POL.D': ['Pdp.Div.Pol', 'Div.Pol'],
  'PEND.DIV.KJ.D': ['Pdp.Div.Kjk', 'Div.Kjk'],
  'PEND.DIV.PN.D': ['Pdp.Div.PN', 'Div.PN'],
};

const KODE_JENIS_LAYANAN_V469 = {
  ...KODE_LITMAS_V469,
  ...KODE_PENDAMPINGAN_ANAK_V470,
  'Pra-Penuntutan': 'PraPen',
  'Diversi Pengadilan': 'Div.Pgd',
  'Pembimbingan PB': 'Bim.PB',
  'Pembimbingan CB': 'Bim.CB',
  'Pembimbingan CMB': 'Bim.CMB',
  'Pembimbingan Asimilasi': 'Bim.Ass',
  'Pembimbingan Latihan Kerja Anak': 'Bim.LK.An',
  'Pidana Pengawasan': 'Pws',
  'Pidana Kerja Sosial': 'KS',
  'After Care': 'AC',
};

function kodeNomorRegisterLayananV469(jenisLayanan, kategori) {
  const jenis = String(jenisLayanan || '').trim();
  if (KODE_PENDAMPINGAN_ANAK_V470[jenis]) {
    return kategori === 'Dewasa'
      ? KODE_PENDAMPINGAN_DEWASA_V470[jenis]
      : KODE_PENDAMPINGAN_ANAK_V470[jenis];
  }
  if (kategori === 'Anak' && KODE_LITMAS_ANAK_V469[jenis]) {
    return KODE_LITMAS_ANAK_V469[jenis];
  }
  if (KODE_JENIS_LAYANAN_V469[jenis]) {
    return KODE_JENIS_LAYANAN_V469[jenis];
  }
  const bersih = jenis.replace(/[^A-Za-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return bersih || 'Layanan';
}

function jenisLayananDikenalV469(jenisLayanan) {
  return Object.prototype.hasOwnProperty.call(
    KODE_JENIS_LAYANAN_V469, String(jenisLayanan || '').trim());
}

function formatNomorRegisterLayananV469(urut, kode, tglISO) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/
    .exec(String(tglISO || '').slice(0, 10));
  if (!m) return null;
  return `${Number(urut)}/${kode}/${m[3]}/`
    + `${BULAN_ROMAWI_V469[Number(m[2]) - 1]}/${m[1]}`;
}

// Baca urut dari nomor pola URUT/KODE/TANGGAL/BULAN/TAHUN
// bila kode + tahunnya cocok; selain itu null (nomor lama
// format lain tidak ikut menggeser urutan, tetapi cek
// dobel persis tetap berlaku di server).
function urutNomorRegisterLayananV469(nomor, kode, tahun) {
  const seg = String(nomor || '').trim().split('/');
  if (seg.length < 5) return null;
  if (!/^\d+$/.test(seg[0])) return null;
  if (seg[seg.length - 1] !== String(tahun)) return null;
  const kodeNomor = seg.slice(1, -3).join('/');
  if (kodeNomor !== kode
      && !(ALIAS_KODE_PENDAMPINGAN_V470[kode] || [])
        .includes(kodeNomor)) return null;
  return Number(seg[0]);
}

function labelNomorRegisterLayananV469(jenisLayanan) {
  const jenis = String(jenisLayanan || '').trim();
  return 'Nomor Register ' + (jenis || 'Layanan');
}

module.exports = {
  KODE_JENIS_LAYANAN_V469,
  KODE_PENDAMPINGAN_ANAK_V470,
  KODE_PENDAMPINGAN_DEWASA_V470,
  kodeNomorRegisterLayananV469,
  jenisLayananDikenalV469,
  formatNomorRegisterLayananV469,
  urutNomorRegisterLayananV469,
  labelNomorRegisterLayananV469,
};
