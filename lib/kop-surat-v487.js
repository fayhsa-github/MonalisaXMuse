// v4.87 — kop semua surat satu sumber, format persis lampiran
// Nota Dinas Penyampaian Email Dinas Bapas Kelas I Jakarta
// Barat (Fayhsa 31 Des 2026 09:22 WIB): logo Kemenimipas di
// kiri, empat baris instansi, alamat, Telepon, Pos-el email
// dinas, garis ganda hitam. Tanpa baris website/laman dan
// tanpa faksimile. Data dari config instansi supaya Bapas
// lain cukup mengganti config-nya.
function kopBarisSuratV487(instansi) {
  const c = instansi || {};
  return [
    { teks: 'KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA', bold: true, ukuran: 11 },
    { teks: 'DIREKTORAT JENDERAL PEMASYARAKATAN', bold: true, ukuran: 11 },
    { teks: String(c.kanwil || 'Kantor Wilayah Daerah Khusus Jakarta').toUpperCase(), bold: true, ukuran: 11 },
    { teks: String(c.nama_panjang || c.nama || '').toUpperCase(), bold: true, ukuran: 13 },
    { teks: c.alamat_kop || c.alamat || '', bold: false, ukuran: 9.5 },
    { teks: c.telepon ? 'Telepon : ' + c.telepon : '', bold: false, ukuran: 9.5 },
    { teks: c.email ? 'Pos-el : ' + c.email : '', bold: false, ukuran: 9.5 },
  ].filter((b) => String(b.teks || '').trim());
}

// Kop HTML mandiri (gaya sebaris, tanpa CSS halaman) untuk
// dokumen HTML server yang tidak punya kelas .kop sendiri.
function kopSuratHTMLV487(instansi, logoDataUrl, esc) {
  const e = typeof esc === 'function' ? esc : (s) => String(s);
  const baris = kopBarisSuratV487(instansi).map((b) =>
    `<div style="font-size:${b.ukuran}pt${b.bold ? ';font-weight:bold' : ''}">${e(b.teks)}</div>`).join('');
  return `<div style="display:flex;gap:12px;align-items:center;font-family:Arial,Helvetica,sans-serif;color:#111">`
    + (logoDataUrl ? `<img src="${logoDataUrl}" alt="Logo Kementerian Imigrasi dan Pemasyarakatan" style="width:84px;height:84px;object-fit:contain;flex:none">` : '')
    + `<div style="text-align:center;flex:1;line-height:1.35">${baris}</div></div>`
    + `<div style="border-top:2.4px solid #111;border-bottom:.8px solid #111;height:3px;margin:6px 0 14px"></div>`;
}

module.exports = { kopBarisSuratV487, kopSuratHTMLV487 };
