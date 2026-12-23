// v3.20 — carousel berita positif pemasyarakatan di halaman
// login (Fayhsa 23 Des 2026 23:27 WIB: kutipan diganti tautan
// berita positif pemasyarakatan dari Google/Detik/Kompas/
// KompasTV/DetikNews bergantian seperti slide; 23:29 WIB:
// kutipan PASTI tetap slide pertama).
//
// Server mengambil berita berkala dari RSS publik penerbit
// (bukan browser pengunjung, bukan scraping halaman, tanpa
// paywall/login), menyaring KETAT hanya berita pemasyarakatan
// bernada positif/kegiatan, lalu menyimpan cache daftar
// judul+media+tanggal+tautan. Halaman login hanya membaca
// cache itu lewat endpoint publik; gagal ambil/internet mati/
// daftar kosong = carousel hanya slide kutipan PASTI seperti
// sebelum v3.20, login tidak pernah kosong/rusak/terlambat.
// Isi cache bukan data klien dan tidak memuat data Monalisa
// apa pun. Tanpa dependensi baru: fetch bawaan Node >= 22 +
// parsing RSS ringan sendiri (judul/teks saja, tanpa gambar
// media, tanpa HTML mentah dari sumber).
const fs = require('fs');
const path = require('path');

// Sumber RSS publik. Detik/Kompas memakai endpoint RSS resmi
// penerbit yang sudah lama terdokumentasi; Antara kantor berita
// negara; Google News RSS pencarian kata kunci (Fayhsa menyebut
// "berita google") mengangkat juga media lokal/situs Bapas yang
// memuat kegiatan positif — nama media diambil dari elemen
// <source> tiap item, tautan membuka beritanya. Urutan daftar
// = prioritas dedupe: tautan langsung penerbit menang atas
// tautan agregator untuk judul yang sama. Sumber yang mati/
// berubah diam-diam dilewati, sumber lain tetap mengisi.
const SUMBER_BERITA_V320 = [
  { media: 'DetikNews', url: 'https://news.detik.com/rss' },
  { media: 'Detik', url: 'https://rss.detik.com/index.php/detikcom' },
  { media: 'Kompas', url: 'https://www.kompas.com/getrss/nasional' },
  { media: 'Kompas', url: 'https://www.kompas.com/getrss/regional' },
  { media: 'Kompas', url: 'https://www.kompas.com/getrss/megapolitan' },
  { media: 'Antara', url: 'https://www.antaranews.com/rss/terkini.xml' },
  {
    media: null, // nama media per item dari <source>
    url: 'https://news.google.com/rss/search?q='
      + encodeURIComponent('"balai pemasyarakatan" OR "griya abhipraya" OR "klien pemasyarakatan" OR "pembimbing kemasyarakatan"')
      + '&hl=id&gl=ID&ceid=ID:id',
  },
];

// Kata kunci pemasyarakatan: judul/ringkasan WAJIB memuat salah
// satu. "warga binaan" hanya dihitung bila berbarengan kata
// pembinaan/pembimbingan (diperiksa terpisah di bawah).
const KATA_PEMASYARAKATAN_V320 = [
  'pemasyarakatan',
  'balai pemasyarakatan',
  'bapas',
  'pembimbing kemasyarakatan',
  'griya abhipraya',
  'klien pemasyarakatan',
  'reintegrasi sosial',
  'reintegrasi',
];

// Nada positif/kegiatan: judul/ringkasan WAJIB memuat salah satu.
const KATA_POSITIF_V320 = [
  'pembimbingan', 'bimbingan', 'pendampingan', 'pelatihan',
  'keterampilan', 'kewirausahaan', 'wirausaha', 'panen',
  'bakti sosial', 'baksos', 'bersih-bersih', 'kerja bakti',
  'prestasi', 'penghargaan', 'kesempatan kedua', 'reintegrasi',
  'kemandirian', 'produktif', 'pemberdayaan', 'rehabilitasi',
  'kepribadian', 'ketahanan pangan', 'karya', 'hasil karya',
  'donor darah', 'santunan', 'berbagi', 'peduli', 'sinergi',
  'kerja sama', 'kerjasama', 'kolaborasi', 'penanaman',
  'penghijauan', 'budidaya', 'perikanan', 'pertanian',
  'kerajinan', 'menjahit', 'memasak', 'olahraga', 'senam',
  'pengajian', 'kerohanian', 'motivasi', 'semangat baru',
  'babak baru', 'langkah baru', 'hidup baru', 'lebih baik',
  'kembali ke masyarakat', 'beradaptasi', 'mandiri',
  'sertifikat', 'kelulusan', 'wisuda', 'beasiswa',
  'bantuan sosial', 'bansos', 'posyandu', 'kesehatan',
  'vaksinasi', 'literasi', 'membaca', 'perpustakaan',
];

// Kata tolak eksplisit: judul/ringkasan yang memuat salah satu
// DITOLAK apa pun kata positifnya (kasus/negatif tidak boleh
// tampil di halaman login). Narkoba/sabu ditolak selalu kecuali
// konteks rehabilitasi positif yang jelas (diperiksa terpisah).
const KATA_TOLAK_V320 = [
  'kabur', 'melarikan diri', 'pungli', 'pungutan liar',
  'gratifikasi', 'korupsi', 'kpk', 'suap', 'kekerasan',
  'tewas', 'meninggal dunia', 'bunuh', 'pembunuhan',
  'cabul', 'pelecehan', 'pemerkosaan', 'rudapaksa',
  'razia', 'sidak', 'barang terlarang', 'kerusuhan',
  'bentrok', 'bentrokan', 'protes', 'demonstrasi', 'demo ',
  'ditangkap', 'penangkapan', 'tersangka', 'terdakwa',
  'vonis', 'hukuman mati', 'eksekusi', 'tembak', 'penembakan',
  'penganiayaan', 'aniaya', 'keroyok', 'tawuran',
  'pencurian', 'maling', 'rampok', 'perampokan', 'begal',
  'penipuan', 'penggelapan', 'pemalsuan', 'ilegal',
  'penyelundupan', 'selundup', 'handphone di sel',
  'hp di sel', 'ponsel di sel', 'uang di sel',
  'overkapasitas', 'over kapasitas', 'kelebihan kapasitas',
  'bunuh diri', 'gantung diri', 'overdosis',
  'residivis ditangkap', 'kembali ditangkap', 'ulang kejahatan',
  'pengulangan tindak pidana', 'melanggar', 'pelanggaran',
  'sanksi', 'dipecat', 'pemecatan', 'diberhentikan',
  'gagal', 'kecelakaan', 'kebakaran', 'banjir',
  'gempa', 'longsor', 'wabah', 'penyakit menular',
];
const KATA_NARKOBA_V320 = [
  'narkoba', 'sabu', 'ganja', 'ekstasi', 'heroin', 'kokain',
  'narkotika', 'psikotropika', 'obat terlarang',
];

const MAKS_BERITA_V320 = 8;
const MAKS_UMUR_HARI_V320 = 30;
const INTERVAL_AMBIL_MS_V320 = 6 * 60 * 60 * 1000; // 6 jam
const TIMEOUT_AMBIL_MS_V320 = 12000;

function teksBersihV320(nilai) {
  return String(nilai == null ? '' : nilai)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (m, n) => {
      const kode = Number(n);
      return kode >= 32 && kode < 0x110000 ? String.fromCodePoint(kode) : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

// Judul Google News berbentuk "Judul - Nama Media"; nama media
// sudah diambil dari <source>, jadi ekornya dibuang supaya
// judul tampil bersih. Hanya bila ekor persis nama medianya.
function rapikanJudulV320(judul, media) {
  let j = teksBersihV320(judul);
  if (media) {
    const ekor = ' - ' + media;
    if (j.toLowerCase().endsWith(ekor.toLowerCase())) {
      j = j.slice(0, j.length - ekor.length).trim();
    }
  }
  return j;
}

function tautanSahV320(tautan) {
  try {
    const u = new URL(String(tautan || '').trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
  } catch (e) { return null; }
}

// Parsing RSS 2.0/Atom ringan: hanya item/entry, judul, tautan,
// tanggal, ringkasan, dan <source> (Google News). Tanpa gambar,
// tanpa HTML mentah — semua teks dibersihkan di teksBersihV320.
function uraiRssV320(xml, mediaBawaan) {
  const hasil = [];
  const teks = String(xml || '');
  const blokItem = teks.match(/<item[\s>][\s\S]*?<\/item>/gi)
    || teks.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  const ambilTag = (blok, tag) => {
    const m = blok.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i'));
    return m ? m[1] : '';
  };
  for (const blok of blokItem) {
    let tautan = teksBersihV320(ambilTag(blok, 'link'));
    if (!tautan) {
      const mHref = blok.match(/<link[^>]*href=["']([^"']+)["']/i);
      if (mHref) tautan = mHref[1];
    }
    tautan = tautanSahV320(tautan);
    if (!tautan) continue;
    let media = mediaBawaan || '';
    const mSumber = blok.match(/<source(?:\s[^>]*)?>([\s\S]*?)<\/source>/i);
    if (mSumber) media = teksBersihV320(mSumber[1]) || media;
    const judul = rapikanJudulV320(ambilTag(blok, 'title'), media);
    if (!judul) continue;
    const ringkasan = teksBersihV320(
      ambilTag(blok, 'description') || ambilTag(blok, 'summary'));
    const tglMentah = teksBersihV320(
      ambilTag(blok, 'pubDate') || ambilTag(blok, 'published')
      || ambilTag(blok, 'updated') || ambilTag(blok, 'dc:date'));
    const waktu = tglMentah ? Date.parse(tglMentah) : NaN;
    hasil.push({
      judul,
      media: media || 'Berita',
      tautan,
      ringkasan,
      tanggal: Number.isFinite(waktu) ? new Date(waktu).toISOString() : null,
      _waktu: Number.isFinite(waktu) ? waktu : 0,
    });
  }
  return hasil;
}

// Saringan ketat satu berita. Mengembalikan true hanya bila:
// memuat kata pemasyarakatan DAN kata positif/kegiatan, dan
// tidak memuat kata tolak (narkoba hanya lolos dalam konteks
// rehabilitasi positif yang jelas tanpa kata kasus lain).
function beritaLolosSaringanV320(berita) {
  const gabungan = (' ' + String(berita.judul || '') + ' '
    + String(berita.ringkasan || '') + ' ').toLowerCase();
  const adaPemasyarakatan = KATA_PEMASYARAKATAN_V320
    .some(k => gabungan.includes(k))
    || (gabungan.includes('warga binaan')
      && (gabungan.includes('pembinaan') || gabungan.includes('pembimbingan')));
  if (!adaPemasyarakatan) return false;
  if (KATA_TOLAK_V320.some(k => gabungan.includes(k))) return false;
  if (KATA_NARKOBA_V320.some(k => gabungan.includes(k))) {
    const rehabilitasiJelas = gabungan.includes('rehabilitasi')
      && (gabungan.includes('pembimbingan') || gabungan.includes('pendampingan')
        || gabungan.includes('pemulihan') || gabungan.includes('sembuh'));
    if (!rehabilitasiJelas) return false;
  }
  return KATA_POSITIF_V320.some(k => gabungan.includes(k));
}

function kunciJudulV320(judul) {
  return String(judul || '').toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// Saring + dedupe judul mirip (kemunculan pertama menang =
// sumber berprioritas lebih tinggi) + buang lebih tua dari
// batas umur + urut terbaru + potong maks tampil. Berita tanpa
// tanggal sah dibuang (tanggal wajib tampil jujur di slide).
function saringBeritaV320(daftar, sekarang) {
  const kini = Number.isFinite(sekarang) ? sekarang : Date.now();
  const batasUmur = kini - MAKS_UMUR_HARI_V320 * 24 * 60 * 60 * 1000;
  const terlihat = new Set();
  const lolos = [];
  for (const b of (daftar || [])) {
    if (!b || !b.judul || !tautanSahV320(b.tautan)) continue;
    const waktu = b._waktu || (b.tanggal ? Date.parse(b.tanggal) : NaN);
    if (!Number.isFinite(waktu) || waktu < batasUmur || waktu > kini + 24 * 60 * 60 * 1000) continue;
    if (!beritaLolosSaringanV320(b)) continue;
    const kunci = kunciJudulV320(b.judul);
    if (!kunci || terlihat.has(kunci)) continue;
    terlihat.add(kunci);
    lolos.push({
      judul: String(b.judul).slice(0, 220),
      media: String(b.media || 'Berita').slice(0, 60),
      tanggal: new Date(waktu).toISOString(),
      tautan: tautanSahV320(b.tautan),
      _waktu: waktu,
    });
  }
  lolos.sort((a, b) => b._waktu - a._waktu);
  return lolos.slice(0, MAKS_BERITA_V320)
    .map(({ judul, media, tanggal, tautan }) => ({ judul, media, tanggal, tautan }));
}

// Cache daftar berita di berkas JSON di folder data/ (di luar
// GitHub, pola data/*.db existing). Bukan data klien; rusak/
// hilang = daftar kosong yang aman.
function jalurCacheBeritaV320(akar) {
  return path.join(akar, 'data', 'cache-berita-login-v320.json');
}
function bacaCacheBeritaV320(akar) {
  try {
    const isi = JSON.parse(fs.readFileSync(jalurCacheBeritaV320(akar), 'utf8'));
    if (!isi || !Array.isArray(isi.berita)) return { berita: [], diperbarui_pada: null };
    // Saring ulang saat dibaca: cache lama tidak pernah
    // menampilkan berita yang kini kedaluwarsa/ditolak aturan.
    return {
      berita: saringBeritaV320(isi.berita.map(b => ({
        ...b, _waktu: b.tanggal ? Date.parse(b.tanggal) : NaN,
      }))),
      diperbarui_pada: isi.diperbarui_pada || null,
    };
  } catch (e) { return { berita: [], diperbarui_pada: null }; }
}
function tulisCacheBeritaV320(akar, berita) {
  try {
    fs.mkdirSync(path.join(akar, 'data'), { recursive: true });
    fs.writeFileSync(jalurCacheBeritaV320(akar), JSON.stringify({
      diperbarui_pada: new Date().toISOString(), berita,
    }, null, 1));
    return true;
  } catch (e) { return false; }
}

// Ambil semua sumber berurutan sopan (satu per satu, timeout
// pendek, User-Agent jujur). Kegagalan satu sumber dilewati
// diam-diam. Mengembalikan daftar tersaring; pemanggil yang
// memutuskan menulis cache (hasil kosong tidak menimpa cache
// lama yang masih segar supaya internet putus sesaat tidak
// mengosongkan carousel).
async function ambilBeritaLoginV320(opsi) {
  const o = opsi || {};
  const sumber = o.sumber || SUMBER_BERITA_V320;
  const ambil = o.fetchImpl || fetch;
  const timeoutMs = o.timeoutMs || TIMEOUT_AMBIL_MS_V320;
  const semua = [];
  for (const s of sumber) {
    try {
      const kontrol = new AbortController();
      const jam = setTimeout(() => kontrol.abort(), timeoutMs);
      let teks;
      try {
        const r = await ambil(s.url, {
          signal: kontrol.signal,
          redirect: 'follow',
          headers: {
            'User-Agent': 'MONALISA/3.20 (carousel berita login; ambil RSS berkala 6 jam)',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
          },
        });
        if (!r || !r.ok) continue;
        teks = await r.text();
      } finally { clearTimeout(jam); }
      semua.push(...uraiRssV320(teks, s.media));
    } catch (e) { /* sumber ini dilewati, yang lain lanjut */ }
  }
  return saringBeritaV320(semua, o.sekarang);
}

// Penjadwal latar: ambil saat start (dijeda sebentar supaya
// tidak berebut dengan start server) lalu tiap 6 jam. Tidak
// pernah memblokir start/request; gagal dicatat log server
// sebaris tanpa isi sensitif. Di uji otomatis (NODE_ENV=test)
// penjadwal tidak jalan kecuali diminta eksplisit lewat env
// MONALISA_BERITA_URL_UJI (sumber tiruan lokal test-v320).
function mulaiPenjadwalBeritaV320(akar, catat) {
  const log = typeof catat === 'function' ? catat : () => {};
  const urlUji = process.env.MONALISA_BERITA_URL_UJI || '';
  if (process.env.MONALISA_BERITA_NONAKTIF === '1') return null;
  if (process.env.NODE_ENV === 'test' && !urlUji) return null;
  const sumber = urlUji
    ? urlUji.split(',').map(u => ({ media: null, url: u.trim() })).filter(s => s.url)
    : SUMBER_BERITA_V320;
  let sedangAmbil = false;
  const jalan = async () => {
    if (sedangAmbil) return;
    sedangAmbil = true;
    try {
      const berita = await ambilBeritaLoginV320({ sumber });
      if (berita.length) {
        tulisCacheBeritaV320(akar, berita);
        log('Berita login v3.20: cache diperbarui, ' + berita.length + ' berita positif pemasyarakatan.');
      } else {
        log('Berita login v3.20: tidak ada berita lolos saringan; cache lama dipertahankan.');
      }
    } catch (e) {
      log('Berita login v3.20: ambil berita gagal, carousel memakai cache/kutipan saja.');
    } finally { sedangAmbil = false; }
  };
  const jedaAwal = setTimeout(jalan, urlUji ? 300 : 30000);
  if (jedaAwal.unref) jedaAwal.unref();
  const interval = setInterval(jalan, INTERVAL_AMBIL_MS_V320);
  if (interval.unref) interval.unref();
  return { jalan, interval };
}

module.exports = {
  SUMBER_BERITA_V320,
  KATA_PEMASYARAKATAN_V320,
  KATA_POSITIF_V320,
  KATA_TOLAK_V320,
  KATA_NARKOBA_V320,
  MAKS_BERITA_V320,
  MAKS_UMUR_HARI_V320,
  INTERVAL_AMBIL_MS_V320,
  teksBersihV320,
  rapikanJudulV320,
  tautanSahV320,
  uraiRssV320,
  beritaLolosSaringanV320,
  saringBeritaV320,
  bacaCacheBeritaV320,
  tulisCacheBeritaV320,
  ambilBeritaLoginV320,
  mulaiPenjadwalBeritaV320,
};
