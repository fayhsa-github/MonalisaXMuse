// v3.24 — preview gambar slide login Instagram (Fayhsa
// 24 Des 2026 00:36 WIB: "link instagram yang di login page
// bisa di preview gitu gak? jadi keliatan gambarnya, tapi
// dibuat gradasi transparan gitu ya").
//
// Saat Admin TU menambah slide (dan sekali untuk slide lama
// yang belum punya gambar), server membaca meta og:image
// publik halaman postingan Instagram yang ditautkan Admin,
// mengunduh gambarnya SEKALI, mengecilkannya, dan menyimpannya
// lokal di data/cache-slide-login/ — browser login hanya
// memuat gambar lokal kecil itu, tidak pernah hotlink CDN
// Instagram (tautan CDN kedaluwarsa) dan tidak ada pelacak
// pihak ketiga di halaman login. Gagal ambil (Instagram
// menolak/menuntut login/internet mati) = slide tetap tampil
// dengan preview cadangan lokal + gradasi yang sama; login
// tidak pernah rusak/terlambat gara-gara preview.
//
// Keamanan unduhan: hanya https, halaman hanya
// instagram.com/www.instagram.com, gambar hanya
// *.cdninstagram.com / *.fbcdn.net, redirect divalidasi satu
// per satu, batas ukuran + batas waktu, hasil di-encode ulang
// (sharp bila ada) sehingga berkas tersimpan selalu JPEG kecil.
const fs = require('node:fs');
const path = require('node:path');

const MAKS_HTML_V324 = 2 * 1024 * 1024;
const MAKS_GAMBAR_V324 = 6 * 1024 * 1024;
const LEBAR_PREVIEW_V324 = 720;

function folderCacheV324(akar) {
  return path.join(akar, 'data', 'cache-slide-login');
}
function berkasPreviewV324(akar, id) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return null;
  return path.join(folderCacheV324(akar), 'slide-' + n + '.jpg');
}
function previewAdaV324(akar, id) {
  const berkas = berkasPreviewV324(akar, id);
  try { return !!berkas && fs.statSync(berkas).size > 0; }
  catch (e) { return false; }
}
function hapusPreviewV324(akar, id) {
  const berkas = berkasPreviewV324(akar, id);
  if (berkas) { try { fs.unlinkSync(berkas); } catch (e) { /* sudah tidak ada */ } }
}

// v3.26 — tiga berkas per slide di folder cache yang sama:
// slide-<id>.jpg berkas lama/efektif warisan v3.24 (termasuk
// pemulihan manual yang ditaruh langsung di PC — tidak pernah
// ditimpa unduhan), slide-<id>-unduhan.jpg hasil og:image,
// slide-<id>-manual.jpg unggahan Admin TU. Yang tampil:
// manual mengalahkan unduhan mengalahkan berkas lama.
function berkasPreviewVarianV326(akar, id, varian) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return null;
  if (varian !== 'manual' && varian !== 'unduhan') return null;
  return path.join(folderCacheV324(akar), 'slide-' + n + '-' + varian + '.jpg');
}
function berkasAdaV326(berkas) {
  try { return !!berkas && fs.statSync(berkas).size > 0; }
  catch (e) { return false; }
}
function statusPreviewV326(akar, id) {
  const manual = berkasPreviewVarianV326(akar, id, 'manual');
  const unduhan = berkasPreviewVarianV326(akar, id, 'unduhan');
  const lama = berkasPreviewV324(akar, id);
  const adaManual = berkasAdaV326(manual);
  const adaUnduhan = berkasAdaV326(unduhan);
  const adaLama = berkasAdaV326(lama);
  const berkas = adaManual ? manual : adaUnduhan ? unduhan : adaLama ? lama : null;
  let versi = 0;
  if (berkas) { try { versi = Math.floor(fs.statSync(berkas).mtimeMs); } catch (e) {} }
  return {
    ada: !!berkas,
    sumber: adaManual ? 'manual' : adaUnduhan ? 'unduhan' : adaLama ? 'lokal' : null,
    ada_manual: adaManual,
    ada_unduhan: adaUnduhan,
    berkas,
    versi,
  };
}
function hapusPreviewManualV326(akar, id) {
  const berkas = berkasPreviewVarianV326(akar, id, 'manual');
  if (berkas) { try { fs.unlinkSync(berkas); } catch (e) { /* sudah tidak ada */ } }
}
function hapusSemuaPreviewV326(akar, id) {
  hapusPreviewV324(akar, id);
  hapusPreviewManualV326(akar, id);
  const unduhan = berkasPreviewVarianV326(akar, id, 'unduhan');
  if (unduhan) { try { fs.unlinkSync(unduhan); } catch (e) { /* sudah tidak ada */ } }
}
function tulisPreviewV326(berkas, buffer) {
  fs.mkdirSync(path.dirname(berkas), { recursive: true });
  const sementara = berkas + '.tmp-' + process.pid + '-' + Date.now();
  fs.writeFileSync(sementara, buffer);
  fs.renameSync(sementara, berkas);
}

function hostHalamanSahV324(host) {
  const h = String(host || '').toLowerCase();
  return h === 'instagram.com' || h === 'www.instagram.com';
}
function hostGambarSahV324(host) {
  const h = String(host || '').toLowerCase();
  return h.endsWith('.cdninstagram.com') || h.endsWith('.fbcdn.net');
}
function urlSahV324(nilai, hostSah) {
  let u;
  try { u = new URL(String(nilai || '')); } catch (e) { return null; }
  if (u.protocol !== 'https:' || !hostSah(u.hostname)) return null;
  return u;
}

// Ambil URL og:image dari HTML publik postingan. Murni teks:
// meta property="og:image" content="..." (urutan atribut
// boleh terbalik), entitas &amp; diuraikan.
function ogImageDariHtmlV324(html) {
  const teks = String(html || '');
  const pola = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
  ];
  for (const p of pola) {
    const m = teks.match(p);
    if (m && m[1]) {
      const url = m[1].replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/').trim();
      if (urlSahV324(url, hostGambarSahV324)) return url;
    }
  }
  return null;
}

// v3.29 — caption postingan dari og:description halaman/embed
// publik yang sama (Fayhsa 24 Des 2026 01:21 WIB: "Munculkan
// caption-nya sekalian sayang"). Awalan jumlah like/komentar,
// nama akun, dan tanggal dibersihkan; simpan maks 600 karakter.
const MAKS_CAPTION_V329 = 600;
function uraikanEntitasV329(teks) {
  return String(teks || '')
    .replace(/&quot;/gi, '"').replace(/&#0?34;/g, '"')
    .replace(/&#x22;/gi, '"').replace(/&apos;/gi, "'")
    .replace(/&#0?39;/g, "'").replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>').replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&');
}
function bersihkanCaptionV329(mentah) {
  let t = uraikanEntitasV329(mentah).replace(/\s+/g, ' ').trim();
  if (!t) return null;
  // "1,234 likes, 56 comments - akun on 1 January 2026: \"caption\""
  // "1.234 suka, 5 komentar - akun pada 1 Januari 2026: \"caption\""
  t = t.replace(/^[\d.,]+\s*(likes?|suka)\b[^:]{0,120}?:\s*/i, '');
  // "akun on Instagram: \"caption\"" / "akun di Instagram: ..."
  t = t.replace(/^[A-Za-z0-9._]{1,30}\s+(on|di)\s+Instagram\s*:\s*/i, '');
  // sisa awalan "akun: " hanya bila diikuti tanda kutip pembuka
  t = t.replace(/^[A-Za-z0-9._]{1,30}\s*:\s*(?=["\u201c])/, '');
  t = t.replace(/^["\u201c]([\s\S]*)["\u201d]$/, '$1').trim();
  if (!t) return null;
  return t.slice(0, MAKS_CAPTION_V329);
}
function ogDescriptionDariHtmlV329(html) {
  const teks = String(html || '');
  const pola = [
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']twitter:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
  ];
  for (const p of pola) {
    const m = teks.match(p);
    if (m && m[1]) {
      const caption = bersihkanCaptionV329(m[1]);
      if (caption) return caption;
    }
  }
  return null;
}

async function ambilTerbatasV324(url, hostSah, maksByte, opsi) {
  const ambil = (opsi && opsi.fetchImpl) || fetch;
  let sekarang = urlSahV324(url, hostSah);
  if (!sekarang) throw new Error('URL tidak sah');
  for (let lompat = 0; lompat <= 4; lompat++) {
    const kontrol = typeof AbortController === 'function' ? new AbortController() : null;
    const jam = kontrol
      ? setTimeout(() => kontrol.abort(), (opsi && opsi.batasMs) || 6000) : null;
    let r;
    try {
      r = await ambil(sekarang.href, {
        redirect: 'manual',
        signal: kontrol ? kontrol.signal : undefined,
        headers: {
          // v3.26 — header peramban wajar (halaman publik saja,
          // tanpa cookie/login): Instagram kerap menolak
          // permintaan yang terlihat bukan peramban.
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
            + 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,image/jpeg,image/png,image/webp,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
          Referer: 'https://www.instagram.com/',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'same-origin',
          'Upgrade-Insecure-Requests': '1',
        },
      });
    } finally { if (jam) clearTimeout(jam); }
    if (r && r.status >= 300 && r.status < 400) {
      const tujuan = r.headers && r.headers.get
        ? r.headers.get('location') : null;
      const berikut = tujuan
        ? urlSahV324(new URL(tujuan, sekarang.href).href, hostSah) : null;
      if (!berikut) throw new Error('Redirect tidak sah');
      sekarang = berikut;
      continue;
    }
    if (!r || !r.ok) throw new Error('HTTP ' + (r && r.status));
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length || buf.length > maksByte) throw new Error('Ukuran tidak wajar');
    return {
      buffer: buf,
      contentType: String((r.headers && r.headers.get
        && r.headers.get('content-type')) || '').toLowerCase(),
    };
  }
  throw new Error('Terlalu banyak redirect');
}

async function kecilkanGambarV324(buffer) {
  try {
    const sharp = require('sharp');
    return await sharp(buffer)
      .rotate()
      .resize({ width: LEBAR_PREVIEW_V324, withoutEnlargement: true })
      .jpeg({ quality: 72, mozjpeg: true })
      .toBuffer();
  } catch (e) {
    // sharp tidak ada/gagal: simpan asli hanya bila JPEG/PNG/
    // WebP kecil yang dikenali magic byte-nya.
    const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
    const png = buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp = buffer.subarray(0, 4).toString() === 'RIFF'
      && buffer.subarray(8, 12).toString() === 'WEBP';
    if ((jpeg || png || webp) && buffer.length <= 400 * 1024) return buffer;
    throw e;
  }
}

// v3.26 — kode postingan dari tautan /p/<kode>/ atau
// /reel/<kode>/ untuk halaman embed publik cadangannya.
function kodePostinganV326(tautan) {
  const u = urlSahV324(tautan, hostHalamanSahV324);
  if (!u) return null;
  const m = u.pathname.match(/^\/(?:p|reel|reels)\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}
function urlEmbedV326(tautan) {
  const kode = kodePostinganV326(tautan);
  return kode ? 'https://www.instagram.com/p/' + kode + '/embed/' : null;
}
// Gambar dari halaman embed: og:image dulu, lalu <img> CDN
// pertama (host tetap divalidasi ketat).
function gambarDariEmbedV326(html) {
  const og = ogImageDariHtmlV324(html);
  if (og) return og;
  const pola = /<img[^>]+src=["']([^"']+)["']/gi;
  let m;
  while ((m = pola.exec(String(html || '')))) {
    const url = m[1].replace(/&amp;/g, '&').trim();
    if (urlSahV324(url, hostGambarSahV324)) return url;
  }
  return null;
}
// Alasan gagal singkat + jujur untuk kartu Admin (tanpa detail
// teknis mentah).
function alasanGagalV326(e) {
  const pesan = String((e && e.message) || e || '');
  if (/HTTP (401|403)/.test(pesan))
    return 'Instagram menolak dibaca tanpa login';
  if (/HTTP 404/.test(pesan))
    return 'postingan tidak ditemukan di Instagram';
  if (/HTTP \d+/.test(pesan))
    return 'Instagram menjawab dengan galat';
  if (/abort|timeout|timed out/i.test(pesan) || (e && e.name === 'AbortError'))
    return 'Instagram tidak menjawab tepat waktu';
  if (/fetch failed|ENOTFOUND|ECONN|EAI_AGAIN|network/i.test(pesan))
    return 'tidak bisa menghubungi Instagram (periksa internet PC)';
  if (/Ukuran/.test(pesan)) return 'gambar postingan terlalu besar';
  if (/tidak sah|redirect/i.test(pesan)) return 'tautan postingan tidak sah';
  return 'preview belum berhasil diambil';
}

// Unduh + simpan preview satu slide ke berkas unduhan
// (v3.26: hasil + alasan jujur; berkas lama/manual tidak
// ditimpa). Halaman utama dulu, gagal/tanpa og:image =
// halaman embed publik postingan yang sama. opsi.paksa
// mengambil ulang walau unduhan sudah ada (tombol Admin).
async function unduhPreviewSlideV326(akar, slide, opsi) {
  const berkas = berkasPreviewVarianV326(akar, slide && slide.id, 'unduhan');
  if (!berkas || !slide || !slide.tautan)
    return { ok: false, alasan: 'tautan postingan tidak sah' };
  const gambarSudahAda = berkasAdaV326(berkas);
  if (!(opsi && opsi.paksa) && !(opsi && opsi.butuhCaption) && gambarSudahAda)
    return { ok: true, alasan: null, sudah_ada: true };
  let alasanTerakhir = 'gambar postingan tidak ditemukan di halaman publik';
  const sumberHalaman = [slide.tautan];
  const embed = urlEmbedV326(slide.tautan);
  if (embed && embed !== slide.tautan) sumberHalaman.push(embed);
  for (const urlHalaman of sumberHalaman) {
    try {
      const halaman = await ambilTerbatasV324(
        urlHalaman, hostHalamanSahV324, MAKS_HTML_V324, opsi);
      const teks = halaman.buffer.toString('utf8');
      const caption = ogDescriptionDariHtmlV329(teks);
      if (gambarSudahAda && !(opsi && opsi.paksa))
        return { ok: true, alasan: null, sudah_ada: true, caption };
      const urlGambar = ogImageDariHtmlV324(teks) || gambarDariEmbedV326(teks);
      if (!urlGambar) { if (caption) alasanTerakhir = alasanTerakhir; continue; }
      const gambar = await ambilTerbatasV324(
        urlGambar, hostGambarSahV324, MAKS_GAMBAR_V324, opsi);
      if (gambar.contentType && !gambar.contentType.startsWith('image/')) {
        alasanTerakhir = 'yang terbaca bukan berkas gambar';
        continue;
      }
      const kecil = await kecilkanGambarV324(gambar.buffer);
      tulisPreviewV326(berkas, kecil);
      return { ok: true, alasan: null, caption };
    } catch (e) {
      alasanTerakhir = alasanGagalV326(e);
    }
  }
  return { ok: false, alasan: alasanTerakhir };
}

// Pintu cadangan pasti v3.26: unggahan manual Admin TU
// dikecilkan maks 720px JPEG lokal sama seperti unduhan.
async function simpanPreviewManualV326(akar, id, buffer) {
  const berkas = berkasPreviewVarianV326(akar, id, 'manual');
  if (!berkas || !buffer || !buffer.length) return false;
  const kecil = await kecilkanGambarV324(buffer);
  tulisPreviewV326(berkas, kecil);
  return true;
}

// Pembungkus lama v3.24 (bool) di atas jalur v3.26; berkas
// lama yang sudah ada tetap dihormati tanpa unduh ulang.
async function unduhPreviewSlideV324(akar, slide, opsi) {
  if (slide && previewAdaV324(akar, slide.id)
      && !berkasAdaV326(berkasPreviewVarianV326(akar, slide.id, 'unduhan'))
      && !(opsi && opsi.paksa)) return true;
  const hasil = await unduhPreviewSlideV326(akar, slide, opsi);
  return !!hasil.ok;
}

module.exports = {
  MAKS_HTML_V324,
  MAKS_GAMBAR_V324,
  LEBAR_PREVIEW_V324,
  folderCacheV324,
  berkasPreviewV324,
  previewAdaV324,
  hapusPreviewV324,
  hostHalamanSahV324,
  hostGambarSahV324,
  ogImageDariHtmlV324,
  unduhPreviewSlideV324,
  berkasPreviewVarianV326,
  statusPreviewV326,
  hapusPreviewManualV326,
  hapusSemuaPreviewV326,
  kodePostinganV326,
  urlEmbedV326,
  gambarDariEmbedV326,
  alasanGagalV326,
  unduhPreviewSlideV326,
  simpanPreviewManualV326,
  kecilkanGambarV324,
  MAKS_CAPTION_V329,
  bersihkanCaptionV329,
  ogDescriptionDariHtmlV329,
};
