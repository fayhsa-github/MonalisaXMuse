// v3.03 — pembaca surat usulan/SK untuk Assign Layanan
// (Fayhsa 22 Des 2026 23:44 WIB: "ini kita coba bangun ya",
// sesudah ditunda malam yang sama dengan "Nanti aja... Kamu
// ingetin aja yah"). Dokumen usulan yang wajib diunggah di
// Assign Layanan dibaca LOKAL di server Monalisa sendiri —
// data klien tidak pernah ke layanan luar — dan hasil bacaan
// menjadi CLUE di samping field yang berkaitan. Petugas
// mengklik untuk memakai; bacaan tidak pernah langsung
// mengisi dan tidak menimpa isian petugas. Alasan model ini:
// bacaan mesin bisa salah, mata petugas tetap memutuskan.
//
// Dua jalur baca:
// 1. PDF berteks (mis. SK PB Integrasi): teks diekstrak lokal
//    (pdf-parse yang sudah ada) lalu dipetakan per label.
// 2. PDF font terkunci/scan/foto (mis. surat permintaan
//    Litmas Lapas yang ekstraksi teksnya rusak): halaman
//    dirender lokal (pdfjs-dist + @napi-rs/canvas) lalu OCR
//    lokal Bahasa Indonesia (tesseract.js, model
//    model/ocr/ind.traineddata.gz di PC, di luar GitHub).
// Paket OCR adalah optionalDependencies: selama paket/model
// belum terpasang di PC, jalur OCR menjawab jujur
// "belum-aktif" dan alur assign tetap jalan manual seperti
// sebelumnya — unggahan tidak pernah rusak karenanya.
// Proses berantre satu per satu supaya aplikasi tidak berat
// untuk pemakaian lain; hanya berjalan saat dokumen dipilih.
//
// Hasil bacaan tidak disimpan di database/audit/WA/email:
// clue hanya dikembalikan ke petugas yang berhak Assign
// Layanan pada permintaan itu juga.
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const pasalMajemukV394 = require('./pasal-majemuk-v394');

let pdfParse = null;
try { pdfParse = require('pdf-parse'); } catch (e) { pdfParse = null; }

// ---------- definisi field clue ----------
// target = id input di langkah Assign Layanan wizard;
// info = clue tampil di panel saja (tidak ada field tujuan,
// mis. nama pada surat untuk dicocokkan petugas).
// v4.46 — label bawaan clue nomor/tanggal dokumen adalah
// label dokumennya (SK untuk dasar hukum, Surat Masuk
// untuk surat permintaan Litmas); tampilan chip
// menyesuaikan lagi dengan jenis layanan terpilih
// (labelClueSuratV446, cermin lib/label-dokumen-assign-v446.js).
const FIELD_CLUE_V303 = {
  dasar_hukum_nomor: { label: 'Nomor SK', target: 'wNoSuratMasuk' },
  dasar_hukum_tanggal: { label: 'Tanggal SK', target: 'wTglSuratMasuk', tipe: 'tanggal' },
  no_surat_permintaan: { label: 'Nomor Surat Masuk', target: 'wNoSuratMasuk' },
  tgl_surat_permintaan: { label: 'Tanggal Surat Masuk', target: 'wTglSuratMasuk', tipe: 'tanggal' },
  pemohon: { label: 'Pemohon', target: 'wPemohon' },
  asal: { label: 'Asal Lapas/Rutan', target: 'wLayananAsal' },
  pasal: { label: 'Pasal & tindak pidana', target: 'wLayananPasal' },
  lama_pidana: { label: 'Vonis / lama pidana', target: 'wLayananVonis' },
  vonis: { label: 'Vonis pidana', target: 'wLayananVonis' },
  no_putusan: { label: 'Nomor Putusan', target: 'wLayananNoPutusan' },
  tgl_putusan: { label: 'Tanggal Putusan', target: 'wLayananTglPutusan', tipe: 'tanggal' },
  no_register_lapas_rutan: { label: 'No register Lapas/Rutan', target: 'wLayananNoRegLapasRutan' },
  denda: { label: 'Denda', target: 'wLayananDenda' },
  subsider_pidana: { label: 'Subsider pidana', target: 'wLayananSubsiderPidana' },
  uang_pengganti: { label: 'Uang pengganti', target: 'wLayananUangPengganti' },
  subsider_uang_pengganti: { label: 'Subsider uang pengganti', target: 'wLayananSubsiderUangPengganti' },
  tgl_mulai_ditahan: { label: 'Mulai Ditahan', target: 'wLayananTglDitahan', tipe: 'tanggal' },
  tgl_duapertiga: { label: '2/3 Masa Pidana', target: 'wLayananTglDuapertiga', tipe: 'tanggal' },
  tgl_ekspirasi: { label: 'Ekspirasi (tanggal akhir)', target: 'wLayananTglEkspirasi', tipe: 'tanggal' },
  tgl_mulai_layanan: { label: 'Tanggal Registrasi', target: 'wLayananMulai', tipe: 'tanggal' }, // v4.46 label baru, field tujuan sama
  nama_klien: { label: 'Nama pada surat', info: true },
  program: { label: 'Program pada surat', info: true },
  agama: { label: 'Agama pada surat', info: true },
  umur: { label: 'Umur pada surat', info: true },
  tempat_tanggal_lahir: { label: 'Tempat/tanggal lahir pada surat', info: true },
  alamat_klien: { label: 'Alamat pada surat', info: true },
  remisi: { label: 'Jumlah remisi', info: true },
  tgl_bebas_awal: { label: 'Tgl. bebas awal', info: true, tipe: 'tanggal' },
  masa_percobaan_berakhir: { label: 'Masa percobaan berakhir', info: true, tipe: 'tanggal' },
  bapas_tujuan: { label: 'Bapas tujuan', info: true },
};

const BULAN_ID = {
  januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
  juli: 7, agustus: 8, september: 9, oktober: 10, november: 11,
  desember: 12,
};
function isoTanggal(y, m, d) {
  y = Number(y); m = Number(m); d = Number(d);
  if (!(y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
// Tanggal Indonesia dari teks surat/OCR: "12 November 2022",
// "12-11-2022", "12/11/2022", "2022-11-12". Null bila tidak
// yakin — tanggal tidak pernah dikarang.
function parseTanggalV303(s) {
  const t = String(s || '').trim();
  let m = t.match(/(\d{1,2})\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+(\d{4})/i);
  if (m) return isoTanggal(m[3], BULAN_ID[m[2].toLowerCase()], m[1]);
  m = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return isoTanggal(m[1], m[2], m[3]);
  m = t.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b/);
  if (m) return isoTanggal(m[3], m[2], m[1]);
  return null;
}
function tampilTanggalV303(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || '');
  const nama = Object.keys(BULAN_ID).find(k => BULAN_ID[k] === Number(m[2]));
  return Number(m[3]) + ' ' + (nama ? nama[0].toUpperCase() + nama.slice(1) : m[2]) + ' ' + m[1];
}
function rapikanNilaiV303(s) {
  return String(s || '').replace(/\s+/g, ' ').replace(/^[:\-–—]\s*/, '').trim();
}

// Kualitas teks hasil ekstraksi: PDF font terkunci menghasilkan
// karakter kontrol/simbol berantakan. Di bawah ambang ini teks
// dianggap tidak terbaca dan jalur OCR yang dipakai.
function kualitasTeksV303(teks) {
  const t = String(teks || '');
  if (t.trim().length < 120) return 0;
  let baik = 0, total = 0;
  for (const c of t) {
    if (/\s/.test(c)) continue;
    total++;
    if (/[A-Za-z0-9.,:;()\/\-]/.test(c)) baik++;
  }
  return total ? baik / total : 0;
}

// ---------- pemetaan teks -> clue ----------
function parseTeksSuratUsulanV303(teksMentah, jalur) {
  const yakinDasar = jalur === 'ocr' ? 'sedang' : 'tinggi';
  const clueMap = new Map();
  const tambah = (field, nilai, opsi = {}) => {
    const def = FIELD_CLUE_V303[field];
    if (!def || nilai === null || nilai === undefined) return;
    let v = rapikanNilaiV303(nilai);
    if (!v || v === '-' || /^[-–—]+$/.test(v)) return;
    if (def.tipe === 'tanggal') {
      const iso = parseTanggalV303(v);
      if (!iso) return;
      v = iso;
    }
    if (clueMap.has(field)) return; // bacaan pertama yang menang
    clueMap.set(field, {
      field, label: def.label, target: def.target || null,
      info: !!def.info, tipe: def.tipe || 'teks',
      nilai: v,
      tampil: def.tipe === 'tanggal' ? tampilTanggalV303(v) : v,
      yakin: opsi.yakin || yakinDasar,
      catatan: opsi.catatan || null,
      // v3.94 — clue pasal membawa daftar terstruktur
      // (rantai jo. terpecah), Pakai mengisi daftar pasal.
      ...(opsi.daftar_pasal ? { daftar_pasal: opsi.daftar_pasal } : {}),
    });
  };

  const teks = String(teksMentah || '').replace(/\r/g, '');
  const baris = teks.split('\n').map(s => s.replace(/\t/g, ' ').replace(/\s+/g, ' ').trim());
  const barisIsi = baris.filter(Boolean);
  const gabung = barisIsi.join('\n');

  // Nilai sesudah label "Label : nilai" atau label di satu baris
  // dan nilai di baris berikutnya (tata letak surat Lapas).
  const nilaiLabel = (reLabel) => {
    for (let i = 0; i < barisIsi.length; i++) {
      const m = barisIsi[i].match(reLabel);
      if (!m) continue;
      const sisa = rapikanNilaiV303(m[1] || '');
      if (sisa) return sisa;
      for (let j = i + 1; j < Math.min(i + 3, barisIsi.length); j++) {
        if (barisIsi[j] && !/^[A-Za-z][A-Za-z /().]{2,40}\s*:$/.test(barisIsi[j])) return barisIsi[j];
      }
      return null;
    }
    return null;
  };

  // --- jenis dokumen + program ---
  let jenisDokumen = 'Dokumen usulan';
  if (/KEPUTUSAN MENTERI|SURAT KEPUTUSAN|\bSK\b.*PEMBEBASAN|DAFTAR LAMPIRAN KEPUTUSAN/i.test(gabung)) jenisDokumen = 'SK reintegrasi';
  else if (/permintaan.*penelitian kemasyarakatan|permintaan litmas|PERLIT/i.test(gabung)) jenisDokumen = 'Surat permintaan Litmas';
  const programM = gabung.match(/PEMBEBASAN BERSYARAT|CUTI BERSYARAT|CUTI MENJELANG BEBAS|ASIMILASI/i);
  if (programM) {
    const p = programM[0].toUpperCase();
    tambah('program', p === 'PEMBEBASAN BERSYARAT' ? 'PB — Pembebasan Bersyarat'
      : p === 'CUTI BERSYARAT' ? 'CB — Cuti Bersyarat'
      : p === 'CUTI MENJELANG BEBAS' ? 'CMB — Cuti Menjelang Bebas' : 'Asimilasi');
  }

  // --- nomor + tanggal SK (kepala SK / lampiran) ---
  if (jenisDokumen === 'SK reintegrasi') {
    const noSk = nilaiLabel(/^NOMOR\s*:\s*(.+)$/i);
    if (noSk) tambah('dasar_hukum_nomor', noSk.replace(/\s+TAHUN\s+/i, ' Tahun '));
    const tglSk = nilaiLabel(/^TANGGAL\s*:\s*(.+)$/i) || nilaiLabel(/^Pada tanggal\s*:\s*(.+)$/i);
    if (tglSk) tambah('dasar_hukum_tanggal', tglSk);
  }

  // --- lampiran SK: blok label a..m lalu blok nilai a..m ---
  // Ekstraksi teks lampiran SK Integrasi membaca kolom label
  // dulu (a. Nama..., b. Kewarganegaraan, ...) baru kolom nilai
  // dengan huruf yang sama. Huruf pertama = label, kedua = nilai.
  const hurufLabel = {};
  const hurufNilai = {};
  // Hanya bagian lampiran: huruf a..d di badan SK (Menimbang/
  // surat usul) bukan label tabel dan tidak boleh mencemari.
  let mulaiLampiran = barisIsi.findIndex(l => /DAFTAR LAMPIRAN/i.test(l));
  if (mulaiLampiran < 0) mulaiLampiran = 0;
  // Tabel utama lampiran mulai di label a. Nama/Umur; blok
  // a/b surat usul sebelum itu bukan bagian tabel.
  const idxNamaLampiran = barisIsi.findIndex((l, i) => i >= mulaiLampiran && /Nama\s*\/\s*Umur/i.test(l));
  if (idxNamaLampiran > 0) mulaiLampiran = idxNamaLampiran - 1;
  for (let i = mulaiLampiran; i < barisIsi.length - 1; i++) {
    const m = barisIsi[i].match(/^([a-m])\.$/i);
    if (!m) continue;
    const huruf = m[1].toLowerCase();
    const isi = barisIsi[i + 1];
    if (!hurufLabel[huruf]) hurufLabel[huruf] = isi;
    else if (!hurufNilai[huruf]) hurufNilai[huruf] = isi;
  }
  const petaLampiran = [
    [/nama.*(umur|narapidana|klien)/i, (v) => {
      const umurM = v.match(/(\d{1,3})\s*(?:tahun|thn|th)\b/i);
      const nama = rapikanNilaiV303(v.replace(/[\/,]?\s*\d{1,3}\s*(?:tahun|thn|th)\b.*$/i, ''));
      if (nama) tambah('nama_klien', nama, { yakin: 'sedang', catatan: 'cocokkan dengan klien yang dipilih' });
      if (umurM) tambah('umur', umurM[1] + ' tahun');
    }],
    [/^agama$/i, v => tambah('agama', v)],
    [/perkara\s*\/\s*pasal|pasal/i, v => tambahPasal(v)],
    [/nomor\s*\/\s*tanggal putusan/i, v => tambahPutusan(v)],
    [/ditahan sejak/i, v => tambah('tgl_mulai_ditahan', v)],
    [/lama pidana/i, v => { tambah('lama_pidana', rapikanLamaPidana(v)); tambah('vonis', rapikanLamaPidana(v), { yakin: 'sedang', catatan: 'dari lama pidana pada SK' }); }],
    [/bebas awal/i, v => tambah('tgl_bebas_awal', v)],
    [/jumlah remisi|remisi/i, v => tambah('remisi', v)],
    [/bebas akhir\s*\+|bebas akhir.*subsider/i, v => tambah('tgl_ekspirasi', v, { yakin: 'sedang', catatan: 'dari Tgl. Bebas akhir + subsider pada SK' })],
    [/bebas akhir/i, v => tambah('tgl_ekspirasi', v, { yakin: 'sedang', catatan: 'dari Tgl. Bebas akhir pada SK' })],
    [/^denda$/i, v => tambahDenda(v)],
    [/uang pengganti/i, v => tambahUangPengganti(v)],
    [/nomor register/i, v => tambah('no_register_lapas_rutan', v)],
  ];
  for (const huruf of Object.keys(hurufLabel)) {
    const label = hurufLabel[huruf];
    const nilai = hurufNilai[huruf];
    if (!nilai) continue;
    for (const [re, fn] of petaLampiran) {
      if (re.test(label)) { fn(nilai); break; }
    }
  }

  function tambahPasal(v) {
    const teksPasal = rapikanNilaiV303(v);
    const m = teksPasal.match(/(?:PSL\.?|PASAL)\s*([0-9]+[A-Za-z]?(?:\s*(?:jo\.?|juncto|dan)\s*(?:PSL\.?|PASAL)?\s*[0-9]+[A-Za-z]?)*)/i);
    const uuM = teksPasal.match(/\b(UU|UNDANG-UNDANG)\s*(?:NO\.?|NOMOR)?\s*([0-9]+)\s*(?:TAHUN|\/)\s*([0-9]{4})/i)
      || teksPasal.match(/\bUU\s*([0-9]+)\/([0-9]{4})\b/i);
    let nilai = teksPasal;
    if (m) {
      nilai = 'Pasal ' + m[1].replace(/\s+/g, ' ');
      if (uuM) nilai += ' (UU ' + (uuM[2] || uuM[1]) + '/' + (uuM[3] || uuM[2]) + ')';
      const tindak = rapikanNilaiV303(teksPasal.split('/')[0]);
      if (tindak && !/pasal|psl/i.test(tindak)) nilai = tindak + ' — ' + nilai;
    }
    const daftarPasal = pasalMajemukV394.pisahPasalJoV394(teksPasal);
    if (daftarPasal.length > 1) {
      nilai = pasalMajemukV394.gabunganPasalV394(daftarPasal);
    }
    tambah('pasal', nilai, { yakin: m ? yakinDasar : 'sedang',
      catatan: daftarPasal.length > 1
        ? daftarPasal.length + ' pasal terbaca (jo.) — Pakai mengisi daftar pasal, isian petugas tidak ditimpa'
        : 'pilih dari referensi bila tersedia',
      daftar_pasal: daftarPasal });
  }
  function tambahPutusan(v) {
    const teksPutusan = rapikanNilaiV303(v);
    const tglM = teksPutusan.match(/(\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+\d{4}|\d{1,2}[-/]\d{1,2}[-/]\d{4})\s*$/i);
    if (tglM) {
      tambah('tgl_putusan', tglM[1]);
      const nomor = rapikanNilaiV303(teksPutusan.slice(0, tglM.index).replace(/[\/,]\s*$/, ''));
      if (nomor) tambah('no_putusan', nomor);
    } else {
      tambah('no_putusan', teksPutusan, { yakin: 'sedang' });
    }
  }
  function rapikanLamaPidana(v) {
    return rapikanNilaiV303(v)
      .replace(/,\s*0\s*Hari\b/i, '')
      .replace(/\s*,\s*/g, ' ')
      .replace(/\bTahun\b/gi, 'tahun').replace(/\bBulan\b/gi, 'bulan').replace(/\bHari\b/gi, 'hari');
  }
  function pisahRupiahSubsider(v) {
    const t = rapikanNilaiV303(v);
    const rpM = t.match(/Rp\.?\s*[0-9][0-9.,]*/i);
    const subsM = t.match(/(?:Subs\.?|Subsider|Pid\.?\s*Penj\.?|Pidana Penjara|Kurungan)\s*:?\s*([0-9]+\s*(?:tahun|bulan|hari)(?:\s*[0-9]+\s*(?:bulan|hari))?)/i);
    return { rupiah: rpM ? rpM[0].replace(/\s+/g, '') : null, subsider: subsM ? rapikanLamaPidana(subsM[1]) : null, utuh: t };
  }
  function tambahDenda(v) {
    const { rupiah, subsider, utuh } = pisahRupiahSubsider(v);
    if (rupiah && !/^Rp\.?0+$/.test(rupiah.replace(/[.,]/g, ''))) tambah('denda', rupiah);
    else if (!rupiah && !/^-$/.test(utuh)) tambah('denda', utuh, { yakin: 'sedang' });
    if (subsider) tambah('subsider_pidana', subsider, { yakin: 'sedang', catatan: 'subsider denda pada surat' });
  }
  function tambahUangPengganti(v) {
    const { rupiah, subsider, utuh } = pisahRupiahSubsider(v);
    if (rupiah && !/^Rp\.?0+$/.test(rupiah.replace(/[.,]/g, ''))) tambah('uang_pengganti', rupiah);
    else if (!rupiah && !/^-$/.test(utuh)) tambah('uang_pengganti', utuh, { yakin: 'sedang' });
    if (subsider) tambah('subsider_uang_pengganti', subsider, { yakin: 'sedang', catatan: 'subsider uang pengganti pada surat' });
  }

  // Nomor register lampiran SK ada di blok a/b kedua sesudah
  // tabel utama (a. Nomor daftar, b. Nomor register, lalu
  // nilainya) — cari nilainya sesudah label itu.
  if (!clueMap.has('no_register_lapas_rutan')) {
    const idxReg = barisIsi.findIndex((l, i) => i >= mulaiLampiran && /^Nomor register$/i.test(l));
    if (idxReg >= 0) {
      for (let j = idxReg + 1; j < Math.min(idxReg + 8, barisIsi.length); j++) {
        const kandidat = barisIsi[j];
        if (/^[a-m]\.$/i.test(kandidat) || kandidat === '-' || /^Nomor daftar$/i.test(kandidat)) continue;
        if (/^[A-Za-z]{1,4}\.?\s*\d+\s*\/\s*\d+$/.test(kandidat) || /^\d{2,}$/.test(kandidat)) {
          tambah('no_register_lapas_rutan', kandidat, { yakin: 'sedang' });
        }
        break;
      }
    }
  }

  // --- baris khusus lampiran SK ---
  const tglPelaksanaan = nilaiLabel(/Tanggal Pelaksanaan[^0-9]*(\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{1,2}\s+\w+\s+\d{4})/i)
    || (() => { const m = gabung.match(/Tanggal Pelaksanaan[^\n]*?(\d{1,2}[-/]\d{1,2}[-/]\d{4})/i); return m && m[1]; })();
  if (tglPelaksanaan) tambah('tgl_mulai_layanan', tglPelaksanaan, { yakin: 'sedang', catatan: 'tanggal pelaksanaan pada SK' });
  const masaPercobaan = (() => {
    const m = gabung.match(/Masa percobaan berakhir[^\n]*?(\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+\d{4})/i);
    return m && m[1];
  })();
  if (masaPercobaan) tambah('masa_percobaan_berakhir', masaPercobaan);
  const asalSk = (() => {
    const m = gabung.match(/Kepala\s+((?:Lapas|Rutan|LPAS|LPKA|Bapas)\s+Kelas\s+[IVX0-9]+[^\n,]*)/i)
      || gabung.match(/((?:Lapas|Rutan)\s+Kelas\s+[IVX0-9]+\s+[A-Z][A-Za-z ]{2,30})/);
    return m && rapikanNilaiV303(m[1]);
  })();
  if (asalSk) tambah('asal', asalSk, { yakin: 'sedang' });
  const bapasTujuan = (() => {
    const m = gabung.match(/Balai Pemasyarakatan[^\n]*?\n\s*([A-Z][A-Za-z ]{2,40})/)
      || gabung.match(/Kepala\s+(Bapas\s+[A-Z][A-Za-z ]{2,30})/);
    return m && rapikanNilaiV303(m[1]);
  })();
  if (bapasTujuan) tambah('bapas_tujuan', bapasTujuan, { yakin: 'sedang' });

  // --- surat permintaan Litmas (label : nilai) ---
  if (jenisDokumen !== 'SK reintegrasi') {
    const nomorSurat = nilaiLabel(/^Nomor\s*:\s*(.+)$/i);
    if (nomorSurat) tambah('no_surat_permintaan', nomorSurat);
    const tglSurat = nilaiLabel(/^Tanggal\s*:\s*(.+)$/i)
      || (() => {
        // Kop surat: "Jakarta, 6 Desember 2026" di awal surat.
        for (const l of barisIsi.slice(0, 12)) {
          const m = l.match(/^[A-Z][A-Za-z ]{2,30},\s*(\d{1,2}\s+\w+\s+\d{4})\s*$/);
          if (m && parseTanggalV303(m[1])) return m[1];
        }
        return null;
      })();
    if (tglSurat) tambah('tgl_surat_permintaan', tglSurat, { yakin: 'sedang' });
  }
  const labelSurat = [
    [/^Nama(?:\s+(?:Narapidana|Klien|WBP))?\s*:\s*(.*)$/i, v => tambah('nama_klien', v, { yakin: 'sedang', catatan: 'cocokkan dengan klien yang dipilih' })],
    [/^(?:No\.?\s*Register|Nomor Register|Register)\s*:\s*(.*)$/i, v => tambah('no_register_lapas_rutan', v)],
    [/^Tempat(?:\s*\/\s*|\s+)T(?:anggal|gl\.?)\s*Lahir(?:\s*\/\s*Umur)?\s*:\s*(.*)$/i, v => tambah('tempat_tanggal_lahir', v)],
    [/^(?:Kebangsaan\s*\/\s*)?Agama\s*:\s*(.*)$/i, v => tambah('agama', v.replace(/^[^/]+\/\s*/, ''))],
    [/^Alamat\s*:\s*(.*)$/i, v => tambah('alamat_klien', v, { yakin: 'sedang' })],
    [/^(?:Ditahan sejak(?:\s+Tanggal)?|Mulai ditahan|Tanggal ditahan)\s*:?\s*(.*)$/i, v => tambah('tgl_mulai_ditahan', v)],
    [/^(?:Perkara\s*\/\s*Pasal|Pasal|Perkara)\s*:\s*(.*)$/i, v => tambahPasal(v)],
    [/^(?:Nomor\s*\/\s*Tanggal Putusan|Putusan)\s*:\s*(.*)$/i, v => tambahPutusan(v)],
    [/^(?:Lama Pidana|Pidana|Vonis(?:\s+Pidana)?)\s*:?\s*(\d.*)$/i, v => {
      // Baris pidana surat permintaan kadang memuat denda +
      // subsidernya sekalian: pisahkan, jangan ditelan utuh.
      const dendaM = v.match(/denda\s*(Rp\.?\s*[0-9][0-9.,]*)/i);
      if (dendaM) tambahDenda(v.slice(v.toLowerCase().indexOf('denda')));
      const lama = rapikanLamaPidana(v.replace(/denda.*$/i, '').replace(/subsider.*$/i, ''));
      if (/\d/.test(lama)) { tambah('lama_pidana', lama); tambah('vonis', lama, { yakin: 'sedang', catatan: 'dari pidana pada surat' }); }
    }],
    [/^Denda(?:\s*\/\s*Subsider)?\s*:\s*(.*)$/i, v => tambahDenda(v)],
    [/^Subsider Denda\s*:?\s*(.*)$/i, v => {
      if (/Rp/i.test(v)) tambahDenda(v);
      else if (/\d/.test(v)) tambah('subsider_pidana', rapikanLamaPidana(v), { yakin: 'sedang', catatan: 'subsider denda pada surat' });
    }],
    [/^Uang Pengganti\s*:\s*(.*)$/i, v => tambahUangPengganti(v)],
    [/^Ekspirasi [Ss]etelah [Rr]emisi\s*:?\s*(.*)$/i, v => tambah('tgl_ekspirasi', v, { yakin: 'sedang', catatan: 'ekspirasi setelah remisi pada surat' })],
    [/^Ekspirasi\s*:?\s*(.*)$/i, v => tambah('tgl_ekspirasi', v, { yakin: 'sedang', catatan: 'ekspirasi pada surat' })],
    [/^2\s*\/\s*3\s*(?:[Mm]asa [Pp]idana)?\s*:?\s*(.*)$/i, v => tambah('tgl_duapertiga', v, { catatan: 'dari surat Lapas, periksa lagi' })],
    [/^Asal(?:\s+Lapas\/Rutan)?\s*:\s*(.*)$/i, v => tambah('asal', v)],
  ];
  for (const [re, fn] of labelSurat) {
    const v = nilaiLabel(re);
    if (v) fn(v);
  }
  // Putusan surat permintaan kadang dua baris: "Putusan : PN ..."
  // lalu "Nomor: ..., Tanggal ..." — nomor/tanggalnya dari situ.
  if (!clueMap.has('no_putusan')) {
    const idxPutusan = barisIsi.findIndex(l => /^Putusan\s*:/i.test(l));
    if (idxPutusan >= 0) {
      for (let j = idxPutusan; j < Math.min(idxPutusan + 3, barisIsi.length); j++) {
        const m = barisIsi[j].match(/^Nomor\s*:\s*(.+?)(?:,\s*Tanggal\s*:?\s*(.+))?$/i);
        if (m) {
          tambah('no_putusan', m[1], { yakin: 'sedang' });
          if (m[2]) tambah('tgl_putusan', m[2], { yakin: 'sedang' });
          break;
        }
      }
    }
  }
  // Kop surat permintaan: nama Lapas/Rutan pengirim = asal +
  // pemohon (clue terpisah, petugas yang memutuskan memakai).
  if (jenisDokumen === 'Surat permintaan Litmas') {
    const kopBaris = barisIsi.slice(0, 8)
      .find(l => /(?:LEMBAGA PEMASYARAKATAN|RUMAH TAHANAN NEGARA|LAPAS|RUTAN)\s+KELAS/i.test(l)) || '';
    const m = kopBaris.match(/((?:LEMBAGA PEMASYARAKATAN|RUMAH TAHANAN NEGARA|LAPAS|RUTAN)\s+KELAS\s+[IVX0-9]+[A-Z]?(?:\s+(?!Nomor\b|Lampiran\b|Hal\b)[A-Z][A-Za-z]+){0,3})/i);
    if (m) {
      const namaUpt = rapikanNilaiV303(m[1]).replace(/\b\w+/g, w =>
        /^(KELAS|I{1,3}|IV|V)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase());
      tambah('asal', namaUpt, { yakin: 'sedang', catatan: 'dari kop surat pengirim' });
      tambah('pemohon', namaUpt, { yakin: 'sedang', catatan: 'dari kop surat pengirim' });
    }
  }

  const urutan = Object.keys(FIELD_CLUE_V303);
  const clue = [...clueMap.values()].sort((a, b) => urutan.indexOf(a.field) - urutan.indexOf(b.field));
  return { jenis_dokumen: jenisDokumen, clue,
    deteksi: deteksiUsulanAssignV393(gabung) };
}


// v3.93 — deteksi kelompok usulan dari isi surat (Fayhsa
// 28 Des 2026 22:46 WIB: unggah lampiran dulu, dibaca
// isinya, judul + field mengikuti usulan itu). Aturan pola
// deterministik dari frasa surat existing, bukan karangan:
// spesifik menang; generik/ambigu mengembalikan kelompok
// + pilihan jenis untuk dipilih petugas, jenis tidak
// ditebak. Petugas tetap bisa mengoreksi manual.
function deteksiUsulanAssignV393(teksMentah) {
  const t = ' ' + String(teksMentah || '').toLowerCase()
    .replace(/\s+/g, ' ') + ' ';
  const ada = (re) => re.test(t);
  const kandidat = [];
  const tambahK = (kelompok, jenis, tahap, skor, alasan, pilihan) =>
    kandidat.push({ kelompok, jenis_layanan: jenis || null,
      tahap: tahap || null, skor, alasan, pilihan: pilihan || [] });
  const programM = t.match(/pembebasan bersyarat|cuti bersyarat|cuti menjelang bebas|asimilasi/);
  let program = programM ? ({ 'pembebasan bersyarat': 'PB',
    'cuti bersyarat': 'CB', 'cuti menjelang bebas': 'CMB',
    asimilasi: 'Asimilasi' })[programM[0]] : null;
  if (!program) {
    const singkatan = t.match(/\blitmas (pb|cb|cmb|cmk|mutasi|grasi)\b/);
    if (singkatan) program = singkatan[1].toUpperCase() === 'MUTASI'
      ? 'Mutasi' : singkatan[1].toUpperCase() === 'GRASI' ? 'Grasi'
      : singkatan[1].toUpperCase();
  }
  const mintaLitmas = ada(/permintaan[^.]{0,60}(penelitian kemasyarakatan|litmas)|usulan[^.]{0,40}litmas|\bperlit\b|penelitian kemasyarakatan/);
  const putusan = ada(/putusan|pengadilan negeri|majelis hakim|menjatuhkan pidana|mengadili/);
  if (ada(/pelatihan kerja|latihan kerja/) && ada(/putusan|pengadilan|anak|bapas|balai pemasyarakatan/)) {
    tambahK('latihan_kerja_anak', 'Pembimbingan Latihan Kerja Anak',
      'PASCA_AJUDIKASI', 95, 'putusan pelatihan/latihan kerja anak');
  }
  if (ada(/pidana kerja sosial|kerja sosial[^.]{0,40}\d+\s*jam/) && !mintaLitmas) {
    tambahK('kerja_sosial', 'Pidana Kerja Sosial', 'PASCA_AJUDIKASI',
      putusan ? 92 : 78, 'putusan pidana kerja sosial');
  }
  if (ada(/pidana pengawasan/) && !mintaLitmas) {
    tambahK('pengawasan', 'Pidana Pengawasan', 'PASCA_AJUDIKASI',
      putusan ? 92 : 76, 'putusan pidana pengawasan');
  }
  if (ada(/after ?care/) && ada(/keputusan|surat keputusan|\bsk\b|kepala bapas|kepala balai/)) {
    tambahK('after_care', 'After Care', 'PASCA_AJUDIKASI', 90,
      'SK Kepala Bapas After Care');
  }
  if (ada(/permintaan pendampingan|pendampingan (anak|klien|tersangka|terdakwa|saksi)/)
    || (ada(/pendampingan/) && ada(/kepolisian|kejaksaan|pengadilan|diversi/) && !mintaLitmas)) {
    let jenis = null;
    if (/pendampingan[^.]{0,40}diversi[^.]{0,30}kepolisian|diversi[^.]{0,30}kepolisian/.test(t)) jenis = 'Pendampingan Diversi Kepolisian';
    else if (/pendampingan[^.]{0,40}diversi[^.]{0,30}kejaksaan|diversi[^.]{0,30}kejaksaan/.test(t)) jenis = 'Pendampingan Diversi Kejaksaan';
    else if (/pendampingan[^.]{0,40}diversi[^.]{0,30}pengadilan|diversi[^.]{0,30}pengadilan/.test(t)) jenis = 'Pendampingan Diversi Pengadilan';
    else if (/pendampingan[^.]{0,60}kepolisian|kepolisian[^.]{0,60}pendampingan/.test(t)) jenis = 'Pendampingan Kepolisian';
    else if (/pendampingan[^.]{0,60}kejaksaan|kejaksaan[^.]{0,60}pendampingan/.test(t)) jenis = 'Pendampingan Kejaksaan';
    else if (/pendampingan[^.]{0,60}pengadilan|pengadilan[^.]{0,60}pendampingan/.test(t)) jenis = 'Pendampingan Pengadilan';
    tambahK('pendampingan', jenis, 'PRA_AJUDIKASI', jenis ? 88 : 72,
      'surat permintaan pendampingan',
      jenis ? [] : ['Pendampingan Kepolisian', 'Pendampingan Kejaksaan',
        'Pendampingan Pengadilan', 'Pendampingan Diversi Kepolisian',
        'Pendampingan Diversi Kejaksaan', 'Pendampingan Diversi Pengadilan']);
  }
  const skReintegrasi = ada(/keputusan menteri|surat keputusan|daftar lampiran keputusan/)
    || (ada(/\bsk\b/) && !!program);
  if (skReintegrasi && program && !mintaLitmas) {
    tambahK('pembimbingan', 'Pembimbingan ' + program, 'PASCA_AJUDIKASI',
      93, 'SK reintegrasi ' + program);
  }
  if (mintaLitmas) {
    if (ada(/di ?bawah 12|dibawah 12|kurang dari 12/)) {
      tambahK('litmas_anak', 'Litmas Anak <12 thn', 'PRA_AJUDIKASI', 90,
        'permintaan Litmas anak di bawah 12 tahun');
    } else if (ada(/perawatan[^.]{0,30}lpas|lpas/)) {
      tambahK('litmas_anak', 'Litmas Perawatan LPAS', 'PRA_AJUDIKASI', 86,
        'permintaan Litmas perawatan LPAS');
    } else if (ada(/diversi/)) {
      tambahK('litmas_anak', 'Litmas Diversi', 'PRA_AJUDIKASI', 88,
        'permintaan Litmas diversi');
    } else if (ada(/peradilan anak|sidang anak|pengadilan anak/)) {
      tambahK('litmas_anak', 'Litmas Peradilan Anak', 'PRA_AJUDIKASI', 86,
        'permintaan Litmas peradilan anak');
    } else if (ada(/pembinaan[^.]{0,30}lpka|lpka/)) {
      tambahK('litmas_pasca', 'Litmas Pembinaan LPKA', 'PASCA_AJUDIKASI', 86,
        'permintaan Litmas pembinaan LPKA');
    } else if (program) {
      tambahK('litmas_pasca', 'Litmas ' + program, 'PASCA_AJUDIKASI', 90,
        'permintaan Litmas ' + program + ' dari Lapas/Rutan/LPKA');
    } else if (ada(/sidang|pengadilan/)) {
      tambahK('litmas_anak', 'Litmas Sidang/Pengadilan', 'AJUDIKASI', 78,
        'permintaan Litmas sidang/pengadilan');
    } else {
      tambahK('litmas_pasca', null, 'PASCA_AJUDIKASI', 65,
        'surat permintaan Litmas, jenisnya belum terbaca',
        ['Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi',
          'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal',
          'Litmas Grasi', 'Litmas Perubahan Pidana', 'Litmas Pembinaan LPKA']);
    }
  }
  if (!kandidat.length) {
    return { kelompok: null, jenis_layanan: null, tahap: null,
      yakin: 'rendah', alasan: 'isi surat belum dikenali kelompok usulannya',
      pilihan: [] };
  }
  kandidat.sort((a, b) => b.skor - a.skor);
  const atas = kandidat[0];
  const saingan = kandidat[1];
  if (saingan && atas.skor - saingan.skor <= 4
    && saingan.kelompok !== atas.kelompok) {
    return { kelompok: null, jenis_layanan: null, tahap: null,
      yakin: 'rendah',
      alasan: 'isi surat mirip dua kelompok usulan, pilih jenis layanan manual',
      pilihan: [...new Set([atas.jenis_layanan, saingan.jenis_layanan]
        .filter(Boolean))] };
  }
  return { kelompok: atas.kelompok, jenis_layanan: atas.jenis_layanan,
    tahap: atas.tahap, yakin: atas.skor >= 85 ? 'tinggi' : 'sedang',
    alasan: atas.alasan, pilihan: atas.pilihan };
}

// ---------- OCR lokal (opsional, antre satu per satu) ----------
function folderOcrV303() {
  return process.env.MONALISA_OCR_DIR || path.join(__dirname, '..', 'model', 'ocr');
}
function berkasModelOcrV303() {
  const dir = folderOcrV303();
  for (const nama of ['ind.traineddata.gz', 'ind.traineddata']) {
    const p = path.join(dir, nama);
    try { if (fs.existsSync(p)) return { dir, berkas: p, gzip: nama.endsWith('.gz') }; } catch (e) { /* abaikan */ }
  }
  return null;
}
function paketOcrAdaV303() {
  try {
    require.resolve('tesseract.js');
    require.resolve('pdfjs-dist/package.json');
    require.resolve('@napi-rs/canvas');
    return true;
  } catch (e) { return false; }
}
function statusOcrV303() {
  if (!paketOcrAdaV303()) return { aktif: false, kode: 'belum-aktif', alasan: 'paket OCR belum terpasang' };
  if (!berkasModelOcrV303()) return { aktif: false, kode: 'belum-aktif', alasan: 'model bahasa OCR belum terpasang' };
  return { aktif: true, kode: 'aktif' };
}

let antreanV303 = Promise.resolve();
function antreV303(tugas) {
  const jalan = antreanV303.then(tugas, tugas);
  antreanV303 = jalan.catch(() => {});
  return jalan;
}

let workerOcrJanji = null;
function workerOcrV303() {
  if (!workerOcrJanji) {
    workerOcrJanji = (async () => {
      const Tesseract = require('tesseract.js');
      const model = berkasModelOcrV303();
      // langPath lokal + cacheMethod none: tidak ada unduhan
      // model dari internet saat jalan, data tidak keluar PC.
      return Tesseract.createWorker('ind', 1, {
        langPath: model.dir, cacheMethod: 'none', gzip: model.gzip,
        logger: () => {},
      });
    })().catch((e) => { workerOcrJanji = null; throw e; });
  }
  return workerOcrJanji;
}

// Render halaman PDF menjadi PNG lokal (maks 4 halaman pertama,
// surat usulan/SK pendek). pdfjs-dist ESM dimuat dinamis.
async function renderPdfKeGambarV303(bufferPdf) {
  const canvasPaket = require('@napi-rs/canvas');
  if (!globalThis.DOMMatrix && canvasPaket.DOMMatrix) globalThis.DOMMatrix = canvasPaket.DOMMatrix;
  if (!globalThis.ImageData && canvasPaket.ImageData) globalThis.ImageData = canvasPaket.ImageData;
  if (!globalThis.Path2D && canvasPaket.Path2D) globalThis.Path2D = canvasPaket.Path2D;
  const dirPdfjs = path.dirname(require.resolve('pdfjs-dist/package.json'));
  const PDFJS = await import(pathToFileURL(path.join(dirPdfjs, 'legacy', 'build', 'pdf.mjs')).href);
  class PabrikKanvasV303 {
    create(w, h) { const canvas = canvasPaket.createCanvas(w, h); return { canvas, context: canvas.getContext('2d') }; }
    reset(c, w, h) { c.canvas.width = w; c.canvas.height = h; }
    destroy(c) { c.canvas.width = 0; c.canvas.height = 0; }
  }
  const doc = await PDFJS.getDocument({
    data: new Uint8Array(bufferPdf), disableFontFace: true,
    canvasFactory: new PabrikKanvasV303(),
    standardFontDataUrl: pathToFileURL(path.join(dirPdfjs, 'standard_fonts') + path.sep).href,
    cMapUrl: pathToFileURL(path.join(dirPdfjs, 'cmaps') + path.sep).href,
    cMapPacked: true, verbosity: 0,
  }).promise;
  const gambar = [];
  const maksHalaman = Math.min(doc.numPages, 4);
  for (let i = 1; i <= maksHalaman; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 2.5 });
    const canvas = canvasPaket.createCanvas(vp.width, vp.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, vp.width, vp.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvasFactory: new PabrikKanvasV303() }).promise;
    gambar.push(canvas.toBuffer('image/png'));
  }
  try { await doc.destroy(); } catch (e) { /* abaikan */ }
  return gambar;
}

async function ocrGambarV303(daftarGambar) {
  const worker = await workerOcrV303();
  const bagian = [];
  let kepercayaan = [];
  for (const gambar of daftarGambar) {
    const r = await worker.recognize(gambar);
    bagian.push(r.data.text || '');
    if (typeof r.data.confidence === 'number') kepercayaan.push(r.data.confidence);
  }
  return {
    teks: bagian.join('\n'),
    kepercayaan: kepercayaan.length
      ? Math.round(kepercayaan.reduce((a, b) => a + b, 0) / kepercayaan.length) : null,
  };
}

// Baca satu dokumen usulan (buffer + nama berkas). Selalu
// menjawab jujur: terbaca / belum-aktif / gagal, tanpa pernah
// mengarang isi. Tidak menyimpan apa pun.
async function bacaDokumenUsulanV303(buffer, namaBerkas) {
  return antreV303(async () => {
    const ext = path.extname(String(namaBerkas || '')).toLowerCase();
    const isPdf = ext === '.pdf' || buffer.subarray(0, 4).toString('latin1') === '%PDF';
    if (isPdf && pdfParse) {
      try {
        const data = await pdfParse(new Uint8Array(buffer), { version: 'v2.0.550' });
        const teks = data.text || '';
        if (kualitasTeksV303(teks) >= 0.82) {
          const hasil = parseTeksSuratUsulanV303(teks, 'teks');
          return {
            terbaca: hasil.clue.length > 0, jalur: 'teks',
            jenis_dokumen: hasil.jenis_dokumen, clue: hasil.clue, deteksi: hasil.deteksi,
            pesan: hasil.clue.length
              ? 'Dokumen terbaca dari teks PDF. Periksa clue di samping field, klik Pakai untuk mengisi.'
              : 'Teks PDF terbaca tetapi tidak ada field yang dikenali — isi manual seperti biasa.',
          };
        }
        // Teks rusak/kosong (font terkunci/scan): lanjut OCR.
      } catch (e) {
        console.warn('v3.03: ekstraksi teks PDF gagal, mencoba OCR:', e.message);
      }
    }
    const status = statusOcrV303();
    if (!status.aktif) {
      return {
        terbaca: false, jalur: 'belum-aktif', jenis_dokumen: 'Dokumen usulan', clue: [], deteksi: null,
        pesan: isPdf
          ? 'Dokumen ini tidak terbaca sebagai teks (font terkunci/scan) dan pembaca OCR lokal belum aktif di server ini — isi manual seperti biasa, dokumen tetap bisa dilampirkan.'
          : 'Foto/scan surat dibaca dengan OCR lokal yang belum aktif di server ini — isi manual seperti biasa, dokumen tetap bisa dilampirkan.',
      };
    }
    try {
      const gambar = isPdf ? await renderPdfKeGambarV303(buffer) : [buffer];
      const { teks, kepercayaan } = await ocrGambarV303(gambar);
      const hasil = parseTeksSuratUsulanV303(teks, 'ocr');
      return {
        terbaca: hasil.clue.length > 0, jalur: 'ocr',
        jenis_dokumen: hasil.jenis_dokumen, clue: hasil.clue, deteksi: hasil.deteksi,
        kepercayaan,
        pesan: hasil.clue.length
          ? 'Dokumen dibaca dengan OCR lokal. Hasil OCR bisa salah baca — periksa tiap clue sebelum klik Pakai.'
          : 'OCR lokal jalan tetapi tidak ada field yang dikenali — isi manual seperti biasa.',
      };
    } catch (e) {
      console.warn('v3.03: OCR dokumen usulan gagal:', e.message);
      return {
        terbaca: false, jalur: 'gagal', jenis_dokumen: 'Dokumen usulan', clue: [], deteksi: null,
        pesan: 'Dokumen gagal dibaca otomatis — isi manual seperti biasa, dokumen tetap bisa dilampirkan.',
      };
    }
  });
}

module.exports = {
  FIELD_CLUE_V303,
  parseTanggalV303,
  kualitasTeksV303,
  parseTeksSuratUsulanV303,
  deteksiUsulanAssignV393,
  statusOcrV303,
  bacaDokumenUsulanV303,
};
