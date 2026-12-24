// v3.61 — landing ELBAR model desain siapkerjabapas.id,
// objek pelayanan publik saja (Fayhsa 24 Des 2026
// 16:54-16:58 WIB: "Dibuat aja kayak siapkerjabapas.id
// ya" lalu "desain dan yang perlu aja objeknya kan
// pelayanan publik, siap kerjanya gak usah dibawa").
//
// Yang diambil model + objek perlunya: pengumuman,
// statistik keberhasilan reintegrasi agregat, sektor
// pekerjaan agregat, pelatihan kerja berfoto, mitra.
// Nama/program Siap Kerja TIDAK dibawa (keputusan lama
// Fayhsa tetap) — termasuk gambar pengumuman sumber
// yang berlogo program itu sengaja tidak dipakai.
// Angka awal dari situs resmi Bapas sendiri; diatur CMS
// Admin TU (bisa diubah/dimatikan) dan TERPISAH dari
// saklar agregat Monalisa v3.48 yang definisinya belum
// disamakan laporan resmi. Hanya agregat: tidak ada
// nama klien/peserta/nomor registrasi/PK dari sumber
// mana pun yang pernah masuk lib ini.

const SEED_OBJEK_V361 = {
  pengumuman: {
    aktif: 1,
    judul: 'Pengumuman',
    isi: 'Selamat datang di halaman pelayanan publik '
      + 'Bapas Kelas I Jakarta Barat. Informasi layanan, '
      + 'pelatihan dan kegiatan, pejabat, statistik, '
      + 'dan kontak resmi kami tersedia di halaman ini.',
    tautan: '',
    teks_tombol: '',
  },
  keberhasilan: {
    tampil: 1,
    bekerja: 583,
    wirausaha: 100,
    keterangan: 'Angka agregat klien yang sudah bekerja '
      + 'dan berwirausaha, tanpa nama klien. Diperbarui '
      + 'Admin TU dari data resmi Bapas.',
  },
  // Sektor pekerjaan klien (agregat saja), urut terbanyak.
  sektor: [
    ['Buruh Harian Lepas', 209],
    ['Karyawan Swasta', 195],
    ['Tidak Kerja / Pengangguran', 162],
    ['Wiraswasta / Wirausaha', 107],
    ['Ojek Online', 59],
    ['Sopir', 39],
    ['Pedagang', 34],
    ['Kurir', 27],
    ['Ibu Rumah Tangga', 21],
    ['Serabutan', 21],
    ['Pelajar', 16],
    ['Tukang Bangunan', 14],
    ['Tukang Parkir', 13],
    ['Buruh Pabrik', 13],
    ['Sekuriti', 12],
    ['Karyawan Honorer', 8],
    ['Marketing', 8],
    ['Ojek Pangkalan', 7],
    ['Mahasiswa', 5],
    ['Teknisi Otomotif / Montir', 5],
    ['Teknisi Jaringan', 4],
    ['Staff Restoran', 4],
    ['Buruh Tani / Perkebunan', 4],
    ['Asisten Rumah Tangga', 3],
    ['Staff Gudang', 2],
    ['Buruh Nelayan / Perikanan', 2],
    ['Karyawan BUMD', 2],
    ['Tukang Listrik', 2],
    ['Pelayan Rumah Makan', 2],
    ['SPG / SPB / Pramuniaga', 1],
    ['Notaris', 1],
    ['Koki', 1],
    ['Pemandu Karaoke', 1],
    ['Petani', 1],
    ['Juru Parkir', 1],
    ['Juru Masak', 1],
    ['Musisi', 1],
    ['Anggota BPK', 1],
    ['Tukang Cukur', 1],
    ['Pelaut', 1],
    ['Pembantu Rumah Tangga', 1],
    ['Guru', 1],
  ].map(([nama, jumlah]) => ({ nama, jumlah })),
  // Mitra tidak dikarang: kosong jujur sampai Admin TU
  // mengisi lewat CMS Landing Page.
  mitra: [],
};

// Pelatihan kerja 2026 dari situs resmi: judul, tanggal
// mulai (untuk urutan/tanggal berita), keterangan
// tanggal-tempat-penyelenggara. Tanpa nama peserta.
const SEED_PELATIHAN_V361 = [
  { judul: 'Pelatihan Tata Boga — Soft Cookies Kekinian',
    tanggal: '2026-12-12',
    isi: 'Pelatihan tata boga pembuatan soft cookies. '
      + 'Tanggal: 12 Desember 2026. Tempat: Griya '
      + 'Abhipraya, Bapas Kelas I Jakarta Barat. '
      + 'Penyelenggara: Bapas Kelas I Jakarta Barat '
      + 'bekerja sama dengan POKMAS Rumah Berbagi.',
    berkas: '01-pelatihan-tata-boga-soft-cookies.jpg' },
  { judul: 'Pelatihan Tata Boga — Frozen Food Olahan Ayam',
    tanggal: '2026-12-05',
    isi: 'Pelatihan tata boga pembuatan frozen food '
      + 'olahan ayam. Tanggal: 5 Desember 2026. '
      + 'Tempat: Griya Abhipraya, Bapas Kelas I '
      + 'Jakarta Barat. Penyelenggara: Bapas Kelas I '
      + 'Jakarta Barat bekerja sama dengan POKMAS '
      + 'Rumah Berbagi.',
    berkas: '02-pelatihan-tata-boga-frozen-food.jpg' },
  { judul: 'Pelatihan Barista',
    tanggal: '2026-11-23',
    isi: 'Pelatihan barista, dari dasar sampai praktik '
      + 'meracik kopi. Tanggal: 23–27 November 2026. '
      + 'Tempat: Bapas Kelas I Jakarta Barat. '
      + 'Penyelenggara: Bapas Kelas I Jakarta Barat.',
    berkas: '03-pelatihan-barista.jpg' },
  { judul: 'Pelatihan Mengemudi Batch I',
    tanggal: '2026-10-26',
    isi: 'Pelatihan mengemudi mobil roda empat. '
      + 'Tanggal: 26 Oktober 2026, selama 10 hari. '
      + 'Tempat: Bapas Kelas I Jakarta Barat. '
      + 'Penyelenggara: Bapas Kelas I Jakarta Barat.',
    berkas: '04-pelatihan-mengemudi-batch-i.jpg' },
  { judul: 'Pelatihan Barber (Pangkas Rambut)',
    tanggal: '2026-09-30',
    isi: 'Pelatihan barber: keterampilan dasar pangkas '
      + 'rambut pria dan penggunaan alat barber. '
      + 'Tanggal: 30 September 2026, 30 hari pelatihan. '
      + 'Tempat: Bapas Kelas I Jakarta Barat. '
      + 'Penyelenggara: Bapas Kelas I Jakarta Barat '
      + 'bekerja sama dengan PPKD Jakarta Utara.',
    berkas: '05-pelatihan-barber-pangkas-rambut.jpg' },
  { judul: 'Program Pelatihan Satuan Pengamanan',
    tanggal: '2026-09-25',
    isi: 'Pelatihan satuan pengamanan yang profesional, '
      + 'disiplin, dan siap siaga. Tanggal: 25 September '
      + '– 10 Oktober 2026. Penyelenggara: '
      + 'PT Narendra Arya Satya.',
    berkas: '06-program-pelatihan-satuan-pengamanan.jpg' },
  { judul: 'Pelatihan Service Sepeda Motor',
    tanggal: '2026-08-10',
    isi: 'Pelatihan service sepeda motor: perawatan '
      + 'berkala dan penyetelan komponen mesin. '
      + 'Tanggal: 10 Agustus – 2 Oktober 2026. '
      + 'Tempat: Kantor PPKD Jakarta Barat. '
      + 'Penyelenggara: PPKD Jakarta Barat.',
    berkas: '07-pelatihan-service-sepeda-motor.jpg' },
  { judul: 'Pelatihan Kewirausahaan',
    tanggal: '2026-07-13',
    isi: 'Pelatihan kewirausahaan: ide bisnis, rencana '
      + 'usaha, dan manajemen keuangan. Tanggal: '
      + '13–17 Juli 2026. Tempat: Balai Perluasan '
      + 'Kesempatan Kerja Bekasi. Penyelenggara: '
      + 'Direktorat Bina PTKK Kemnaker RI.',
    berkas: '08-pelatihan-kewirausahaan.jpg' },
  { judul: 'Teknik Pendingin (Kulkas / AC)',
    tanggal: '2026-04-21',
    isi: 'Pelatihan teknik pendingin: sistem '
      + 'refrigerasi dan pengisian refrigeran. '
      + 'Tanggal: 21 April – 25 Mei 2026. Tempat: '
      + 'MTU PPKD Jakarta Barat. Penyelenggara: '
      + 'PPKD Jakarta Utara.',
    berkas: '09-teknik-pendingin-kulkas-ac.jpg' },
  { judul: 'Hidroponik dan Aquaponik',
    tanggal: '2026-02-10',
    isi: 'Pelatihan hidroponik dan aquaponik: instalasi, '
      + 'nutrisi, dan penyemaian benih. Tanggal: '
      + '10 Februari 2026. Tempat: Griya Abhipraya '
      + 'Bapas Jakarta Barat. Penyelenggara: Kelompok '
      + 'Tani At-Taufik Palmerah.',
    berkas: '10-hidroponik-dan-aquaponik.jpg' },
  { judul: 'Tata Boga — Aneka Kue Tradisional',
    tanggal: '2026-02-08',
    isi: 'Pelatihan tata boga kue tradisional dari '
      + 'bahan baku lokal. Tanggal: 8 Februari 2026. '
      + 'Tempat: Aula Bapas Jakarta Barat. '
      + 'Penyelenggara: Rumah Berbagi.',
    berkas: '11-tata-boga-aneka-kue-tradisional.jpg' },
];

function teksV361(nilai, maks) {
  return String(nilai == null ? '' : nilai)
    .replace(/\s+/g, ' ').trim().slice(0, maks);
}
function teksPanjangV361(nilai, maks) {
  return String(nilai == null ? '' : nilai)
    .replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n').trim().slice(0, maks);
}
function angkaV361(nilai) {
  const n = Number(nilai);
  if (!Number.isFinite(n) || n < 0 || n > 9999999) return null;
  return Math.round(n);
}
function tautanV361(nilai) {
  const mentah = String(nilai == null ? '' : nilai).trim();
  if (!mentah) return '';
  if (/\s/.test(mentah) || mentah.length > 600) return null;
  let u;
  try { u = new URL(mentah); } catch (e) { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (!u.hostname || !u.hostname.includes('.')) return null;
  return u.toString();
}

// Validasi objek landing CMS Admin TU. Sektor/mitra
// diterima sebagai array objek (Admin UI mengirim dari
// isian per baris "Nama | jumlah" / "Nama | keterangan
// | tautan" yang diurai di app.js, server tetap
// memvalidasi hasil uraiannya di sini).
function validasiObjekLandingV361(isian) {
  const b = (isian && typeof isian === 'object') ? isian : {};
  const p = (b.pengumuman && typeof b.pengumuman === 'object')
    ? b.pengumuman : {};
  const judul = teksV361(p.judul, 181);
  if (judul.length > 180) {
    return { ok: false, error: 'Judul pengumuman terlalu panjang — maksimal 180 karakter.' };
  }
  if (String(p.isi || '').trim().length > 2000) {
    return { ok: false, error: 'Isi pengumuman terlalu panjang — maksimal 2000 karakter.' };
  }
  const tautanPengumuman = tautanV361(p.tautan);
  if (tautanPengumuman === null) {
    return { ok: false, error: 'Tautan pengumuman harus alamat http:// atau https:// yang utuh, atau dikosongkan.' };
  }
  const k = (b.keberhasilan && typeof b.keberhasilan === 'object')
    ? b.keberhasilan : {};
  const bekerja = angkaV361(k.bekerja);
  const wirausaha = angkaV361(k.wirausaha);
  if (bekerja === null || wirausaha === null) {
    return { ok: false, error: 'Angka klien bekerja/berwirausaha harus bilangan 0 sampai 9.999.999.' };
  }
  const sektorIn = Array.isArray(b.sektor) ? b.sektor : [];
  if (sektorIn.length > 60) {
    return { ok: false, error: 'Sektor pekerjaan maksimal 60 baris.' };
  }
  const sektor = [];
  for (const s of sektorIn) {
    const nama = teksV361(s && s.nama, 81);
    if (!nama) continue;
    if (nama.length > 80) {
      return { ok: false, error: 'Nama sektor terlalu panjang — maksimal 80 karakter.' };
    }
    const jumlah = angkaV361(s && s.jumlah);
    if (jumlah === null) {
      return { ok: false, error: 'Jumlah sektor "' + nama + '" harus bilangan 0 sampai 9.999.999.' };
    }
    sektor.push({ nama, jumlah });
  }
  sektor.sort((a, z) => z.jumlah - a.jumlah);
  const mitraIn = Array.isArray(b.mitra) ? b.mitra : [];
  if (mitraIn.length > 30) {
    return { ok: false, error: 'Mitra maksimal 30 baris.' };
  }
  const mitra = [];
  for (const m of mitraIn) {
    const nama = teksV361(m && m.nama, 121);
    if (!nama) continue;
    if (nama.length > 120) {
      return { ok: false, error: 'Nama mitra terlalu panjang — maksimal 120 karakter.' };
    }
    const tautan = tautanV361(m && m.tautan);
    if (tautan === null) {
      return { ok: false, error: 'Tautan mitra "' + nama + '" harus alamat http:// atau https:// yang utuh, atau dikosongkan.' };
    }
    mitra.push({
      nama,
      keterangan: teksV361(m && m.keterangan, 300),
      tautan,
      aktif: m && m.aktif === 0 ? 0 : 1,
    });
  }
  return {
    ok: true,
    objek: {
      pengumuman: {
        aktif: p.aktif ? 1 : 0,
        judul,
        isi: teksPanjangV361(p.isi, 2000),
        tautan: tautanPengumuman,
        teks_tombol: teksV361(p.teks_tombol, 60),
      },
      keberhasilan: {
        tampil: k.tampil ? 1 : 0,
        bekerja,
        wirausaha,
        keterangan: teksPanjangV361(k.keterangan, 500),
      },
      sektor,
      mitra,
    },
  };
}

// Bentuk publik: pengumuman/keberhasilan hanya bila
// aktif/ditampilkan Admin TU, mitra hanya yang aktif,
// sektor agregat terurut. Tanpa nama klien apa pun.
function objekPublikV361(objek) {
  const v = validasiObjekLandingV361(objek || {});
  if (!v.ok) return { pengumuman: null, keberhasilan: null,
    sektor: [], mitra: [] };
  const o = v.objek;
  return {
    pengumuman: o.pengumuman.aktif && o.pengumuman.judul
      ? o.pengumuman : null,
    keberhasilan: o.keberhasilan.tampil ? o.keberhasilan : null,
    sektor: o.keberhasilan.tampil ? o.sektor : [],
    mitra: o.mitra.filter(m => m.aktif),
  };
}

module.exports = {
  SEED_OBJEK_V361,
  SEED_PELATIHAN_V361,
  validasiObjekLandingV361,
  objekPublikV361,
};
