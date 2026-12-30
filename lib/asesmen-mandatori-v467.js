// v4.67 — isian asesmen mandatori semua (Fayhsa 29 Des 2026:
// "asesmen isiannya mandatory semua ya, kalo gak diisi gak
// bisa di simpan", "simpan dan finalisasi tiap bagian
// asesmen ya, jangan sekaligus", finalisasi menyimpan isian
// terbaru dulu lalu menolak yang kosong, isi PDF sesuai form,
// ttd PK kanan bawah).
//
// Satu sumber daftar isian wajib per instrumen RRI /
// Kebutuhan Kriminogenik / ISPN: server menegakkannya pada
// simpan + finalisasi asesmen terdaftar DAN Asesmen Manual
// (form/instrumen sama), UI menandai + menyebut yang kurang
// dengan label yang sama. Isian otomatis/terhitung (skor,
// kategori, identitas dari registrasi, layanan/tanggal/
// tempat/tujuan otomatis tugas, umur, data PK login) bukan
// isian manual dan tidak masuk daftar ini.
'use strict';

const asesmenV269 = require('./asesmen-v269');

const LABEL_INSTRUMEN_V467 = {
  RRI: 'RRI',
  KRIMINOGENIK: 'Kriminogenik',
  ISPN: 'ISPN',
};

// Kunci jawaban per instrumen: simpan/finalisasi satu
// instrumen hanya menyentuh kuncinya sendiri, instrumen lain
// tidak ikut tertimpa/terkunci.
const KUNCI_JAWABAN_V467 = {
  RRI: ['rriA', 'rriB', 'rriC', 'rriD'],
  KRIMINOGENIK: ['krim', 'krimB1', 'krimB2'],
  ISPN: ['ispn', 'ispnTp', 'lamaPidanaBulan', 'sisaPidanaBulan'],
};

// Demografi ISPN yang diketik PK di tab ISPN (tercetak di
// dokumen ISPN). tindak_pidana/lokasi_pidana terisi otomatis
// dari registrasi/identitas manual bila kosong di server,
// jadi yang otomatis tidak menghalangi simpan.
const DEMOGRAFI_ISPN_V467 = [
  ['tindak_pidana', 'Tindak pidana'],
  ['lokasi_pidana', 'Lokasi pidana'],
  ['domisili_keluarga', 'Domisili keluarga'],
  ['status_pernikahan', 'Status pernikahan'],
  ['kelompok_etnis', 'Kelompok etnis yang diikuti di Lapas/Rutan'],
  ['jumlah_residivisme', 'Jumlah pengulangan tindak pidana (kali)'],
  ['kunjungan_keluarga', 'Frekuensi kunjungan keluarga sebulan (kali)'],
  ['kunjungan_non_keluarga', 'Frekuensi kunjungan non keluarga sebulan (kali)'],
  ['pelanggaran_tata_tertib', 'Pelanggaran tata tertib 6 bulan terakhir'],
  ['program_kepribadian', 'Program pembinaan/pelayanan kepribadian 6 bulan terakhir'],
  ['pelatihan_kemandirian', 'Pelatihan kemandirian/keterampilan di Lapas/Rutan'],
  ['keahlian', 'Keahlian/keterampilan (bakat)'],
  ['penyakit', 'Penyakit/perawatan kesehatan yang dibutuhkan'],
];

// Identitas Asesmen Manual diketik PK (padanan identitas
// otomatis registrasi pada asesmen terdaftar): semuanya
// wajib, umur tetap otomatis dari tanggal lahir.
const IDENTITAS_MANUAL_V467 = [
  ['nama', 'Nama lengkap'],
  ['no_registrasi', 'Nomor register'],
  ['tempat_lahir', 'Tempat lahir'],
  ['tgl_lahir', 'Tanggal lahir'],
  ['jenis_kelamin', 'Jenis kelamin'],
  ['pendidikan_terakhir', 'Pendidikan terakhir'],
  ['pekerjaan', 'Pekerjaan terakhir'],
  ['tindak_pidana', 'Tindak pidana'],
  ['lokasi_pidana', 'Lokasi pidana'],
  ['layanan', 'Layanan'],
];

function idxSahV467(v, maks) {
  if (v === null || v === undefined || v === '') return false;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < maks;
}
function yaTidakSahV467(v) {
  return v === 1 || v === '1' || v === true
    || v === 0 || v === '0' || v === false;
}
function angkaSahV467(v) {
  if (v === null || v === undefined || v === '') return false;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1200;
}
function teksTerisiV467(v) {
  return v !== null && v !== undefined && String(v).trim() !== '';
}
const ambilV467 = (arr, n) => Array.from({ length: n },
  (_, i) => (Array.isArray(arr) ? arr[i] : null));

// Daftar isian wajib instrumen yang masih kosong/tidak sah.
// Jawaban di luar pilihan sah dihitung belum diisi (server
// tidak percaya kiriman browser). Bagian RRI B/C/D dan
// Kriminogenik B.1/B.2 tetap wajib dijawab Ya/Tidak semua
// (isian mandatori semua), begitu pula catatan PK tiap
// dimensi ISPN — tulis "Tidak ada" bila memang tidak ada.
function isianKurangInstrumenV467(instrumen, jawaban, demografi) {
  const j = (jawaban && typeof jawaban === 'object') ? jawaban : {};
  const demo = (demografi && typeof demografi === 'object') ? demografi : {};
  const kurang = [];
  const tambah = (kunci, label) => kurang.push({ kunci, label });
  if (instrumen === 'RRI') {
    ambilV467(j.rriA, asesmenV269.RRI_A.length).forEach((v, i) => {
      if (!idxSahV467(v, asesmenV269.RRI_A[i].opts.length)) {
        tambah('rriA' + i, 'RRI Bagian A nomor ' + (i + 1));
      }
    });
    [['rriB', asesmenV269.RRI_B, 'Bagian B'],
      ['rriC', asesmenV269.RRI_C, 'Bagian C'],
      ['rriD', asesmenV269.RRI_D, 'Bagian D']].forEach(([kunci, items, bagian]) => {
      ambilV467(j[kunci], items.length).forEach((v, i) => {
        if (!yaTidakSahV467(v)) {
          tambah(kunci + i, 'RRI ' + bagian + ' nomor ' + (i + 1));
        }
      });
    });
  } else if (instrumen === 'KRIMINOGENIK') {
    const krim = ambilV467(j.krim, 30);
    let pos = 0;
    for (const g of asesmenV269.KRIM_GROUPS) {
      for (const q of g.qs) {
        if (!idxSahV467(krim[pos], q.opts.length)) {
          tambah('krim' + pos,
            'Kriminogenik ' + g.title + ' nomor ' + q.n);
        }
        pos++;
      }
    }
    [['krimB1', asesmenV269.KRIM_B1, 'Bagian B.1'],
      ['krimB2', asesmenV269.KRIM_B2, 'Bagian B.2']].forEach(([kunci, items, bagian]) => {
      ambilV467(j[kunci], items.length).forEach((v, i) => {
        if (!yaTidakSahV467(v)) {
          tambah(kunci + i, 'Kriminogenik ' + bagian + ' nomor ' + (i + 1));
        }
      });
    });
  } else if (instrumen === 'ISPN') {
    for (const [kunci, label] of DEMOGRAFI_ISPN_V467) {
      if (!teksTerisiV467(demo[kunci])) tambah('demografi.' + kunci, label);
    }
    if (!angkaSahV467(j.lamaPidanaBulan)) {
      tambah('lamaPidanaBulan', 'Lama pidana (bulan)');
    }
    if (!angkaSahV467(j.sisaPidanaBulan)) {
      tambah('sisaPidanaBulan', 'Sisa pidana (bulan)');
    }
    // Variabel IV maks 4: minimal tindak pidana pertama wajib
    // dipilih dari daftar master; slot 2-4 tambahan opsional,
    // tetapi bila diketik harus nama sah dari daftar.
    const tpSah = new Set(asesmenV269.ISPN_TINDAK_PIDANA.map(([nama]) => nama));
    const tp = ambilV467(j.ispnTp, 4);
    if (!tpSah.has(tp[0])) {
      tambah('ispnTp0', 'Tindak pidana 1 ISPN (pilih dari daftar)');
    }
    tp.slice(1).forEach((v, i) => {
      if (teksTerisiV467(v) && !tpSah.has(v)) {
        tambah('ispnTp' + (i + 1),
          'Tindak pidana ' + (i + 2) + ' ISPN (pilih dari daftar)');
      }
    });
    const ispn = ambilV467(j.ispn, 31);
    let pos = 0;
    asesmenV269.ISPN_DIMS.forEach((dm, di) => {
      dm.items.forEach((_, i) => {
        if (!yaTidakSahV467(ispn[pos])) {
          tambah('ispn' + pos,
            'ISPN ' + dm.title + ' nomor ' + (i + 1));
        }
        pos++;
      });
      const catatan = Array.isArray(demo.catatan_dimensi)
        ? demo.catatan_dimensi[di] : null;
      if (!teksTerisiV467(catatan)) {
        tambah('catatan_dimensi' + di, 'Catatan PK — ' + dm.short);
      }
    });
  }
  return kurang;
}

function isianKurangIdentitasManualV467(identitas, kepala) {
  const idn = (identitas && typeof identitas === 'object') ? identitas : {};
  const kpl = (kepala && typeof kepala === 'object') ? kepala : {};
  const kurang = [];
  for (const [kunci, label] of IDENTITAS_MANUAL_V467) {
    const v = idn[kunci];
    if (kunci === 'jenis_kelamin') {
      if (!['L', 'P'].includes(v)) kurang.push({ kunci, label });
    } else if (!teksTerisiV467(v)) {
      kurang.push({ kunci, label });
    }
  }
  for (const [kunci, label] of [['tgl_pelaksanaan', 'Tanggal pelaksanaan asesmen'],
    ['tujuan', 'Tujuan asesmen'], ['lokasi', 'Lokasi pelaksanaan']]) {
    if (!teksTerisiV467(kpl[kunci])) kurang.push({ kunci, label });
  }
  return kurang;
}

// Pesan penolakan menyebut label manusiawi isian yang kurang
// (bukan nama field mentah), lengkap dengan hitungannya.
function pesanKurangV467(label, kurang, aksi) {
  const daftar = (kurang || []).map(k => k.label).join(', ');
  return label + ' belum bisa ' + (aksi || 'disimpan')
    + ' — isian wajib belum lengkap (' + (kurang || []).length
    + ' isian kurang): ' + daftar
    + '. Lengkapi dulu, baru simpan/finalisasi instrumen ini.';
}

module.exports = {
  LABEL_INSTRUMEN_V467,
  KUNCI_JAWABAN_V467,
  DEMOGRAFI_ISPN_V467,
  IDENTITAS_MANUAL_V467,
  isianKurangInstrumenV467,
  isianKurangIdentitasManualV467,
  pesanKurangV467,
};
