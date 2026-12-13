// v1.46 — Config instansi (Multi-Bapas): satu sumber identitas Bapas
// (nama, alamat, telepon, kode surat, wilayah kecamatan/kelurahan,
// logo, berkas peta) supaya Monalisa bisa dikopi ke Bapas lain tanpa
// mengubah kode — cukup file config-instansi.json lokal di root
// (TIDAK ter-push, masuk .gitignore; contohnya config-instansi.contoh.json
// boleh di repo). Tanpa file config, perilaku persis Bapas Kelas I
// Jakarta Barat seperti sebelum v1.46 (bawaan di bawah ini).
//
// Kenapa file, bukan tabel pengaturan: config dibutuhkan SEBELUM
// database/seed pertama dibuat (wilayah + seed kosong Bapas baru) dan
// sebelum login (kop/footer halaman masuk), dan pola salin-ke-Bapas-lain
// adalah clone repo + file lokal + git pull untuk update. Rahasia
// (token Fonnte/Apps Script) tetap di tabel pengaturan seperti v1.32/
// v1.37 — config instansi bukan rahasia, tapi spesifik instansi,
// jadi tetap tidak di-push.
const fs = require('fs');
const path = require('path');

// Bawaan = Jakarta Barat persis perilaku sebelum v1.46, termasuk
// 8 kecamatan + 56 kelurahan wilayah kerja dan titik tengah petanya.
const BAWAAN = {
  nama: 'Bapas Kelas I Jakarta Barat',
  nama_panjang: 'Balai Pemasyarakatan Kelas I Jakarta Barat',
  nama_singkat: 'Bapas Jakarta Barat',
  kota: 'Jakarta Barat',
  provinsi: 'DKI Jakarta',
  kode_wilayah: 'JB',
  alamat: 'Jl. Palmerah Barat V No. 12',
  alamat_kop: 'Jalan Palmerah Barat V, No. 12, Palmerah, Jakarta Barat',
  alamat_surat_tugas: 'Jl. Letjen S. Parman No. 97, Jakarta Barat',
  telepon: '021-5483734',
  website: 'https://bapasjakbar.kemenkumham.go.id',
  email: 'bapasbarat.dki@gmail.com',
  kanwil: 'Kantor Wilayah Daerah Khusus Jakarta',
  kode_surat: 'WP.10.PAS.8',
  nama_kepala: 'Raden Mas Kristyo Nugroho',
  kota_ttd: 'Jakarta',
  logo: null,
  geojson_kecamatan: 'geojson/jakarta-barat-kecamatan.geojson',
  geojson_kelurahan: 'geojson/jakarta-barat-kelurahan.geojson',
  peta_pusat: [-6.168, 106.765],
  seed_contoh: true,
  penerbit_dasar_hukum: ['Ditjenpas', 'Kementerian Hukum', 'Lapas', 'Rutan', 'PN Jakarta Barat', 'PT DKI Jakarta', 'Mahkamah Agung', 'Kejaksaan Negeri Jakarta Barat', 'Lainnya'],
  kecamatan: [
    { nama: 'Palmerah', lat: -6.188, lng: 106.798, kelurahan: ['Palmerah', 'Kemanggisan', 'Slipi', 'Jati Pulo', 'Kota Bambu Utara', 'Kota Bambu Selatan'] },
    { nama: 'Kebon Jeruk', lat: -6.197, lng: 106.763, kelurahan: ['Kebon Jeruk', 'Duri Kepa', 'Kedoya Selatan', 'Kedoya Utara', 'Kelapa Dua', 'Sukabumi Utara', 'Sukabumi Selatan'] },
    { nama: 'Tambora', lat: -6.157, lng: 106.805, kelurahan: ['Tambora', 'Angke', 'Duri Selatan', 'Duri Utara', 'Jembatan Besi', 'Jembatan Lima', 'Kali Anyar', 'Krendang', 'Pekojan', 'Roa Malaka', 'Tanah Sereal'] },
    { nama: 'Kembangan', lat: -6.185, lng: 106.734, kelurahan: ['Kembangan Utara', 'Kembangan Selatan', 'Joglo', 'Meruya Selatan', 'Meruya Utara', 'Srengseng'] },
    { nama: 'Grogol Petamburan', lat: -6.163, lng: 106.785, kelurahan: ['Grogol', 'Jelambar', 'Jelambar Baru', 'Tanjung Duren Selatan', 'Tanjung Duren Utara', 'Tomang', 'Wijaya Kusuma'] },
    { nama: 'Cengkareng', lat: -6.149, lng: 106.723, kelurahan: ['Cengkareng Barat', 'Cengkareng Timur', 'Duri Kosambi', 'Kapuk', 'Kedaung Kali Angke', 'Rawa Buaya'] },
    { nama: 'Taman Sari', lat: -6.150, lng: 106.818, kelurahan: ['Taman Sari', 'Glodok', 'Keagungan', 'Krukut', 'Mangga Besar', 'Maphar', 'Pinangsia', 'Tangki'] },
    { nama: 'Kalideres', lat: -6.133, lng: 106.699, kelurahan: ['Kalideres', 'Kamal', 'Pegadungan', 'Semanan', 'Tegal Alur'] },
  ],
};

const KUNCI_TEKS = ['nama', 'nama_panjang', 'nama_singkat', 'kota', 'provinsi',
  'kode_wilayah', 'alamat', 'alamat_kop', 'alamat_surat_tugas', 'telepon',
  'website', 'email', 'kanwil', 'kode_surat', 'nama_kepala', 'kota_ttd'];
// Boleh kosong/null secara sengaja (peta nonaktif, logo bawaan,
// kop tanpa website/email, nama kepala belum diisi).
const KUNCI_BOLEH_KOSONG = ['logo', 'geojson_kecamatan', 'geojson_kelurahan',
  'website', 'email', 'nama_kepala', 'telepon', 'kanwil'];

function teksBersih(v) {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}
function daftarTeks(v) {
  if (!Array.isArray(v)) return null;
  const hasil = [...new Set(v.map(teksBersih).filter(Boolean))];
  return hasil.length ? hasil : null;
}
function kecamatanBersih(v) {
  if (!Array.isArray(v)) return null;
  const hasil = [];
  for (const k of v) {
    if (typeof k === 'string' && k.trim()) { hasil.push({ nama: k.trim(), lat: null, lng: null, kelurahan: [] }); continue; }
    if (!k || typeof k !== 'object') continue;
    const nama = teksBersih(k.nama);
    if (!nama) continue;
    hasil.push({
      nama,
      lat: Number.isFinite(Number(k.lat)) && k.lat !== null && k.lat !== '' ? Number(k.lat) : null,
      lng: Number.isFinite(Number(k.lng)) && k.lng !== null && k.lng !== '' ? Number(k.lng) : null,
      kelurahan: daftarTeks(k.kelurahan) || [],
    });
  }
  return hasil.length ? hasil : null;
}

// Gabungkan isi config lokal di atas bawaan. Field yang tidak diisi /
// tidak sah jatuh ke bawaan per-field (satu field salah ketik tidak
// mengembalikan seluruh identitas ke Jakarta Barat), kecuali field
// yang memang boleh dikosongkan (null/"" dihormati).
function gabungConfig(isi) {
  const c = { ...BAWAAN, dari_file: false };
  if (!isi || typeof isi !== 'object' || Array.isArray(isi)) return c;
  c.dari_file = true;
  for (const k of KUNCI_TEKS) {
    const v = teksBersih(isi[k]);
    if (v) c[k] = v;
  }
  for (const k of KUNCI_BOLEH_KOSONG) {
    if (k in isi) c[k] = teksBersih(isi[k]);
  }
  const kec = kecamatanBersih(isi.kecamatan);
  if (kec) c.kecamatan = kec;
  const penerbit = daftarTeks(isi.penerbit_dasar_hukum);
  if (penerbit) c.penerbit_dasar_hukum = penerbit;
  else if (!('penerbit_dasar_hukum' in isi)) {
    // Bapas lain tanpa daftar sendiri: pola umum mengikuti kota/
    // provinsi config-nya, bukan daftar Jakarta Barat.
    c.penerbit_dasar_hukum = ['Ditjenpas', 'Kementerian Hukum', 'Lapas', 'Rutan',
      `PN ${c.kota}`, `PT ${c.provinsi}`, 'Mahkamah Agung',
      `Kejaksaan Negeri ${c.kota}`, 'Lainnya'];
  }
  if (Array.isArray(isi.peta_pusat) && isi.peta_pusat.length === 2
    && Number.isFinite(Number(isi.peta_pusat[0])) && Number.isFinite(Number(isi.peta_pusat[1]))) {
    c.peta_pusat = [Number(isi.peta_pusat[0]), Number(isi.peta_pusat[1])];
  } else if ('peta_pusat' in isi && isi.peta_pusat === null) {
    c.peta_pusat = null;
  }
  if (typeof isi.seed_contoh === 'boolean') c.seed_contoh = isi.seed_contoh;
  return c;
}

// Baca config-instansi.json di root aplikasi. Jalur bisa diganti lewat
// env MONALISA_CONFIG_INSTANSI (khusus pengujian instance kedua).
// File tidak ada = bawaan Jakarta Barat. File rusak = peringatan di
// log server saja + bawaan (pola tabel hari libur v1.16); teks yang
// terlihat pengguna tidak pernah memuat detail berkasnya.
function muatConfigInstansi(akar) {
  const jalur = process.env.MONALISA_CONFIG_INSTANSI
    ? path.resolve(process.env.MONALISA_CONFIG_INSTANSI)
    : path.join(akar, 'config-instansi.json');
  try {
    if (!fs.existsSync(jalur)) return gabungConfig(null);
    return gabungConfig(JSON.parse(fs.readFileSync(jalur, 'utf8')));
  } catch (e) {
    console.log('v1.46 config instansi tidak terbaca; memakai bawaan:', e.message);
    return gabungConfig(null);
  }
}

// Bentuk yang aman dikirim ke browser (semua bukan rahasia; seed_contoh
// dan penanda dari_file tidak perlu tampil).
function configPublik(c) {
  const { seed_contoh, dari_file, ...publik } = c;
  return publik;
}

function nomorSprint(c) {
  return `${c.kode_surat}/PK.07.01/…..`;
}
function footerTeks(c) {
  return `MONALISA • ${c.nama}`;
}

module.exports = { BAWAAN, gabungConfig, muatConfigInstansi, configPublik, nomorSprint, footerTeks };
