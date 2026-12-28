// v3.85 — modul dalam status klien + kalender kerja satu
// sumber (Matt Pocock nomor 2, tahap 1 bertahap; Fayhsa
// 27 Des 2026 "Kerjain aja"). Berkas yang sama dipakai
// server (require), browser (window.StatusKalender,
// disajikan server lewat /hari-libur-skb.js bersama daftar
// libur SKB), dan Mona. Murni tanpa dependensi/DB: fakta
// database (predikat SQL status, B1 Diversi, tabel
// jenis_litmas) tetap diserahkan pemanggil server, modul
// ini pemilik aturan murninya — label, partisi, daftar
// program, dan seluruh hitungan hari kerja. Aturan tidak
// berubah dari v3.84: status turunan tidak manual,
// cuti bersama non-kerja, wajib lapor digeser maju,
// H-7 dimajukan, tenggat tersimpan tidak dihitung ulang.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.StatusKalender = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Kalender kerja ----------
  // Tanggal ISO ketat YYYY-MM-DD yang benar-benar ada
  // (2026-02-30 tidak sah, bukan meluber ke Maret).
  // Nilai berjam dipotong ke tanggalnya, seperti pemanggil
  // lama. Tidak sah -> null, tidak pernah dikarang.
  function normalisasiTanggalISO(nilai) {
    const teks = String(nilai || '').trim();
    const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/
      .exec(teks);
    if (!m) return null;
    if (m[2] !== undefined
      && (Number(m[2]) > 23 || Number(m[3]) > 59
        || (m[4] !== undefined && Number(m[4]) > 59))) return null;
    const iso = m[1];
    const d = new Date(iso + 'T00:00:00Z');
    if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) {
      return null;
    }
    return iso;
  }
  function geserHariKalender(iso, n) {
    const sah = normalisasiTanggalISO(iso);
    const langkah = Math.trunc(Number(n));
    if (!sah || !Number.isFinite(langkah)
      || Math.abs(langkah) > 366000) return null;
    try {
      const d = new Date(sah + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + langkah);
      if (isNaN(d.getTime())) return null;
      return normalisasiTanggalISO(d.toISOString().slice(0, 10));
    } catch (e) { return null; }
  }
  function hariDalamMinggu(iso) {
    const sah = normalisasiTanggalISO(iso);
    return sah ? new Date(sah + 'T00:00:00Z').getUTCDay() : null;
  }

  // daftarLibur: array tanggal ISO atau rincian
  // {tanggal, jenis, keterangan} dari JSON SKB satu sumber.
  // opsi.tahunTercatatWajib: tahun di luar daftar dianggap
  // BUKAN hari kerja (kejujuran Mona: belum tercatat, tidak
  // dikarang). Pemanggil deadline server membiarkannya
  // mati: tahun di luar tabel hanya melewati Sabtu/Minggu,
  // persis perilaku lama.
  function buatKalenderKerja(daftarLibur, opsi) {
    const pilihan = opsi || {};
    const tanggalSet = new Set();
    for (const item of Array.isArray(daftarLibur) ? daftarLibur : []) {
      const iso = normalisasiTanggalISO(
        item && typeof item === 'object' ? item.tanggal : item);
      if (iso) tanggalSet.add(iso);
    }
    const daftar = [...tanggalSet].sort();
    const tahunTercatat = [...new Set(
      daftar.map(t => Number(t.slice(0, 4))))].sort((a, b) => a - b);

    function adalahHariKerja(nilai) {
      const iso = normalisasiTanggalISO(nilai);
      if (!iso) return false;
      if (pilihan.tahunTercatatWajib
        && !tahunTercatat.includes(Number(iso.slice(0, 4)))) return false;
      const hari = hariDalamMinggu(iso);
      return hari !== 0 && hari !== 6 && !tanggalSet.has(iso);
    }
    // Tambah n hari kerja; tanggal awal tidak dihitung.
    // n <= 0 mengembalikan tanggal awal apa adanya (walau
    // libur), n pecahan dibulatkan ke bawah — persis lama.
    function tambahHariKerja(tglISO, n) {
      const awal = normalisasiTanggalISO(tglISO);
      const jml = Number(n);
      if (!awal || !Number.isFinite(jml)) return null;
      if (jml <= 0) return awal;
      let sisa = Math.floor(jml);
      if (sisa > 36600) return null;
      let cur = awal;
      for (let langkah = 0; sisa > 0; langkah++) {
        if (langkah >= 36600) return null;
        cur = geserHariKalender(cur, 1);
        if (!cur) return null;
        if (adalahHariKerja(cur)) sisa--;
      }
      return cur;
    }
    // Sisa hari kerja dari `dariISO` s.d. deadline inklusif
    // deadline bila hari kerja; hari yang sama = 0; lewat
    // = negatif. Batas langkah menjaga tanggal rusak jauh
    // tidak memutar selamanya.
    function sisaHariKerja(deadlineISO, dariISO) {
      const dl = normalisasiTanggalISO(deadlineISO);
      const dari = normalisasiTanggalISO(dariISO);
      if (!dl || !dari) return null;
      if (dari === dl) return 0;
      const maju = dl > dari;
      let hitung = 0;
      let cur = dari;
      for (let langkah = 0; langkah < 36600; langkah++) {
        cur = geserHariKalender(cur, maju ? 1 : -1);
        if (adalahHariKerja(cur)) hitung++;
        if (cur === dl) return maju ? hitung : -hitung;
      }
      return null;
    }
    // Wajib lapor jatuh libur digeser MAJU ke hari kerja
    // berikutnya (berantai Sabtu -> Senin libur -> Selasa).
    function geserKeHariKerjaBerikutnya(tglISO) {
      let cur = normalisasiTanggalISO(tglISO);
      if (!cur) return null;
      for (let langkah = 0; langkah < 370 && !adalahHariKerja(cur);
        langkah++) {
        cur = geserHariKalender(cur, 1);
      }
      return adalahHariKerja(cur) ? cur : null;
    }
    // Hari kerja berikutnya sesudah tanggal itu (ketat
    // sesudah, untuk "masuk lagi kapan" Mona). Di luar
    // tahun tercatat + tahunTercatatWajib -> null jujur.
    function hariKerjaBerikutnya(tglISO) {
      const awal = normalisasiTanggalISO(tglISO);
      if (!awal) return null;
      return geserKeHariKerjaBerikutnya(geserHariKalender(awal, 1));
    }
    // Pengingat pengakhiran H-7: H-7 kalender, bila jatuh
    // non-kerja DIMAJUKAN ke hari kerja sebelumnya.
    function tanggalPengingatH7(tglAkhirISO) {
      const akhir = normalisasiTanggalISO(tglAkhirISO);
      if (!akhir) return null;
      let cur = geserHariKalender(akhir, -7);
      for (let langkah = 0; langkah < 370 && !adalahHariKerja(cur);
        langkah++) {
        cur = geserHariKalender(cur, -1);
      }
      return adalahHariKerja(cur) ? cur : null;
    }
    return {
      daftarLibur: daftar,
      tahunTercatat,
      adalahHariKerja,
      tambahHariKerja,
      sisaHariKerja,
      geserKeHariKerjaBerikutnya,
      hariKerjaBerikutnya,
      tanggalPengingatH7,
    };
  }

  // ---------- Status klien (turunan) ----------
  const LABEL_KEAKTIFAN = Object.freeze({
    aktif: 'Aktif Bimbingan',
    aktif_latihan_kerja: 'Aktif Bimbingan — Latihan Kerja',
    belum_aktif: 'Belum Aktif Bimbingan',
    berakhir: 'Berakhir — Arsip',
    litmas_saja: 'Litmas Saja',
  });
  function labelKeaktifan(keaktifan) {
    return Object.prototype.hasOwnProperty.call(LABEL_KEAKTIFAN, keaktifan)
      ? LABEL_KEAKTIFAN[keaktifan] : LABEL_KEAKTIFAN.berakhir;
  }
  // v3.88 — label tampil klien aktif berprogram latihan
  // kerja anak (eksekusi putusan, bukan SK reintegrasi):
  // partisi tetap 'aktif', labelnya menyebut latihannya
  // supaya Profil/Daftar/Beranda/Mona satu bunyi.
  function labelKeaktifanProgram(keaktifan, programAktif) {
    if (keaktifan === 'aktif'
      && String(programAktif || '').trim().toUpperCase()
        === 'LATIHAN_KERJA') {
      return LABEL_KEAKTIFAN.aktif_latihan_kerja;
    }
    return labelKeaktifan(keaktifan);
  }
  // Partisi satu sumber dari fakta boolean yang dibuktikan
  // server (predikat SQL): aktif mengalahkan segalanya;
  // pernah dibimbing bukan aktif / bebas murni = Berakhir
  // (bebas murni sub-kelompok di dalamnya); jalur
  // pembimbingan belum pernah = Belum Aktif; selain itu
  // Litmas Saja. Urutan ini aturan Fayhsa, jangan ditukar.
  function partisiKeaktifan(fakta) {
    const f = fakta || {};
    if (f.aktif) return 'aktif';
    if (f.pernahDibimbing || f.bebasMurni) return 'berakhir';
    if (f.jalurPembimbingan) return 'belum_aktif';
    return 'litmas_saja';
  }
  function arsipBerakhirDariKeaktifan(keaktifan) {
    return keaktifan === 'berakhir' ? 1 : 0;
  }

  // Daftar program satu sumber. Pasca/ajudikasi untuk
  // tahap turunan; pembimbingan hanya Diversi/PB/CB/CMB;
  // jalur = Litmas reintegrasi + Diversi.
  const PROGRAM_PASCA = Object.freeze(['PB', 'CB', 'CMB', 'ASIMILASI',
    'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CUTI_KELUARGA', 'CMK',
    'PEMBINAAN_LPKA', 'PEMBINAAN_AWAL', 'MUTASI', 'PELAYANAN_RUTAN',
    'SAKSI_KORBAN', 'ANTAR_BAPAS', 'ASESMEN', 'GRASI', 'PERUBAHAN_PIDANA',
    'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE', 'LATIHAN_KERJA']);
  const PROGRAM_AJUDIKASI = Object.freeze(
    ['SIDANG', 'PERADILAN_DEWASA', 'DIVERSI_PENGADILAN']);
  // v3.88 — LATIHAN_KERJA (pelatihan kerja anak pengganti
  // denda, UU SPPA 71(1)c/78) episode pembimbingan
  // berdasar putusan pengadilan: selama masa latihan
  // belum berakhir kliennya Aktif Bimbingan, tidak
  // tertelan Bebas Murni walau penjara selesai.
  const PROGRAM_PEMBIMBINGAN = Object.freeze(
    ['PB', 'CB', 'CMB', 'DIVERSI', 'LATIHAN_KERJA']);
  const JENIS_LITMAS_JALUR_PEMBIMBINGAN = Object.freeze(['PB', 'CB',
    'CMB', 'ASIMILASI', 'ASIMILASI_NON_PIHAK3', 'ASIMILASI_PIHAK3',
    'DIVERSI']);
  const KODE_NOREG_PEMBIMBINGAN = Object.freeze(
    ['PB', 'CB', 'CMB', 'ASS', 'PIB', 'PINDAH']);
  const setPasca = new Set(PROGRAM_PASCA);
  const setAjudikasi = new Set(PROGRAM_AJUDIKASI);
  const setPembimbingan = new Set(PROGRAM_PEMBIMBINGAN);
  const setKodeNoreg = new Set(KODE_NOREG_PEMBIMBINGAN);

  // Daftar SQL dari konstanta internal saja (bukan masukan
  // pengguna); kutip tunggal tetap diloloskan.
  function sqlInList(daftar) {
    return (daftar || [])
      .map(v => `'${String(v).replace(/'/g, "''")}'`).join(',');
  }
  function tahapDariProgram(program) {
    const prog = String(program || '').trim().toUpperCase();
    if (setPasca.has(prog)) return 'PASCA_AJUDIKASI';
    if (setAjudikasi.has(prog)) return 'AJUDIKASI';
    return null;
  }
  // Episode pembimbingan murni: kedudukan Litmas bukan
  // pembimbingan, terarsip bukan episode, Diversi hanya
  // dengan registrasi B1 SELESAI berdasar hukum (fakta
  // database diserahkan pemanggil sebagai diversiBerB1).
  function episodePembimbingan(kh, fakta) {
    if (!kh || kh.arsip_pada) return false;
    if (String(kh.jenis || '').startsWith('Litmas')) return false;
    const prog = String(kh.program || '').trim().toUpperCase();
    if (!setPembimbingan.has(prog)) return false;
    if (prog === 'DIVERSI') return !!(fakta && fakta.diversiBerB1);
    return true;
  }
  function kodeNoregLama(noRegisterLama) {
    const teks = String(noRegisterLama || '').trim();
    if (!teks) return '';
    const titik = teks.indexOf('.');
    return (titik > 0 ? teks.slice(0, titik) : teks)
      .trim().toUpperCase();
  }
  function terdaftarDariNoregLama(noRegisterLama) {
    return setKodeNoreg.has(kodeNoregLama(noRegisterLama));
  }

  return {
    normalisasiTanggalISO,
    geserHariKalender,
    hariDalamMinggu,
    buatKalenderKerja,
    LABEL_KEAKTIFAN,
    labelKeaktifan,
    labelKeaktifanProgram,
    partisiKeaktifan,
    arsipBerakhirDariKeaktifan,
    PROGRAM_PASCA,
    PROGRAM_AJUDIKASI,
    PROGRAM_PEMBIMBINGAN,
    JENIS_LITMAS_JALUR_PEMBIMBINGAN,
    KODE_NOREG_PEMBIMBINGAN,
    sqlInList,
    tahapDariProgram,
    episodePembimbingan,
    kodeNoregLama,
    terdaftarDariNoregLama,
  };
});
