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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
            + 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          Accept: 'text/html,image/jpeg,image/png,image/webp,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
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

// Unduh + simpan preview satu slide. Mengembalikan true bila
// berkas lokal tersimpan; false untuk kegagalan apa pun
// (pemanggil tidak menggagalkan slide/login karenanya).
async function unduhPreviewSlideV324(akar, slide, opsi) {
  const berkas = berkasPreviewV324(akar, slide && slide.id);
  if (!berkas || !slide || !slide.tautan) return false;
  if (previewAdaV324(akar, slide.id)) return true;
  try {
    const halaman = await ambilTerbatasV324(
      slide.tautan, hostHalamanSahV324, MAKS_HTML_V324, opsi);
    const urlGambar = ogImageDariHtmlV324(halaman.buffer.toString('utf8'));
    if (!urlGambar) return false;
    const gambar = await ambilTerbatasV324(
      urlGambar, hostGambarSahV324, MAKS_GAMBAR_V324, opsi);
    if (gambar.contentType && !gambar.contentType.startsWith('image/')) return false;
    const kecil = await kecilkanGambarV324(gambar.buffer);
    fs.mkdirSync(folderCacheV324(akar), { recursive: true });
    const sementara = berkas + '.tmp-' + process.pid;
    fs.writeFileSync(sementara, kecil);
    fs.renameSync(sementara, berkas);
    return true;
  } catch (e) {
    return false;
  }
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
};
