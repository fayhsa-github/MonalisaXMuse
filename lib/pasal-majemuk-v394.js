// v3.94 — satu Assign Layanan bisa lebih dari satu pasal
// (Fayhsa 28 Des 2026 23:05 WIB). Modul murni tanpa
// dependensi: daftar pasal terstruktur episode layanan,
// urutan tampil jo., pasal pertama = pasal utama (kategori
// turunan + teks kompatibilitas data lama mengikuti pasal
// utama). Data lama satu pasal (teks saja, termasuk yang
// sudah tertulis "Pasal 114 jo. Pasal 112") terbaca utuh
// menjadi daftar tanpa mengubah data tersimpan.
'use strict';

const MAKS_PASAL_ASSIGN_V394 = 10;

function rapikanTeksPasalV394(s) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
}
// Kunci dedupe: ref yang sama atau teks ternormalisasi sama
// tidak tampil dua kali (tanpa dobel).
function kunciPasalV394(item) {
  if (!item) return '';
  const ref = Number(item.ref_tindak_pidana_id || item.ref_id || 0);
  if (ref) return 'ref:' + ref;
  return 'teks:' + rapikanTeksPasalV394(item.teks || item.pasal || '')
    .toLowerCase().replace(/^pasal\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
function normalisasiItemPasalV394(x) {
  if (x == null) return null;
  const o = typeof x === 'string' ? { teks: x } : x;
  const teks = rapikanTeksPasalV394(o.teks || o.pasal || '');
  if (!teks) return null;
  const ref = Number(o.ref_tindak_pidana_id || o.ref_id || 0) || null;
  return {
    teks,
    ref_tindak_pidana_id: ref,
    tindak_pidana: rapikanTeksPasalV394(o.tindak_pidana || '') || null,
    uu: rapikanTeksPasalV394(o.uu || o.undang_undang || '') || null,
    kategori: rapikanTeksPasalV394(o.kategori || o.kategori_nama || '') || null,
    padanan_teks: rapikanTeksPasalV394(o.padanan_teks || '') || null,
    // v4.70 — ayat/huruf/deskripsi referensi KUHP 2023
    // ikut tersimpan di daftar pasal episode.
    ayat: rapikanTeksPasalV394(o.ayat || '') || null,
    huruf: rapikanTeksPasalV394(o.huruf || '').toLowerCase() || null,
    deskripsi: rapikanTeksPasalV394(o.deskripsi || '') || null,
  };
}
// Daftar kiriman petugas -> daftar bersih berurutan, tanpa
// dobel, maks MAKS_PASAL_ASSIGN_V394. Urutan kiriman adalah
// urutan tampil jo.; item pertama pasal utama.
function normalisasiDaftarPasalV394(input) {
  const arr = Array.isArray(input) ? input : [];
  const hasil = [];
  const terlihat = new Set();
  for (const x of arr) {
    const item = normalisasiItemPasalV394(x);
    if (!item) continue;
    const kunci = kunciPasalV394(item);
    if (terlihat.has(kunci)) continue;
    terlihat.add(kunci);
    hasil.push(item);
    if (hasil.length >= MAKS_PASAL_ASSIGN_V394) break;
  }
  return hasil;
}
// Pecah teks pasal majemuk ("Pasal 114 ayat (1) jo. Pasal
// 112 ayat (1) UU 35/2009", "114 jo 112", clue surat
// "Narkotika — Pasal 114 jo. 112 (UU 35/2009)") menjadi
// daftar. UU di ujung berlaku untuk semua pasal rantai itu.
// Teks tanpa pola pasal = satu item apa adanya (data lama).
function pisahPasalJoV394(teksMentah) {
  const teks = rapikanTeksPasalV394(teksMentah);
  if (!teks) return [];
  const uuM = teks.match(/\(?\b(?:UU|UNDANG-UNDANG)\s*(?:NO\.?|NOMOR)?\s*([0-9]+)\s*(?:TAHUN|\/)\s*([0-9]{4})\)?/i);
  const uuTeks = uuM ? 'UU ' + uuM[1] + '/' + uuM[2] : '';
  const tanpaTindak = teks.includes('—')
    ? teks.slice(teks.indexOf('—') + 1).trim() : teks;
  const tindak = teks.includes('—')
    ? rapikanTeksPasalV394(teks.slice(0, teks.indexOf('—'))) : '';
  const segmenMentah = tanpaTindak
    .split(/\b(?:jo\.?|juncto)\b/i).filter(x => x.trim());
  const items = [];
  for (const segMentah of segmenMentah) {
    // UU tiap segmen sendiri (beda UU: Narkotika jo. TPPU);
    // UU di ujung rantai berlaku segmen yang belum ber-UU.
    const uuSegM = segMentah.match(/\b(?:UU|UNDANG-UNDANG)\s*(?:NO\.?|NOMOR)?\s*([0-9]+)\s*(?:TAHUN|\/)\s*([0-9]{4})/i);
    const uuSeg = uuSegM ? 'UU ' + uuSegM[1] + '/' + uuSegM[2] : uuTeks;
    const seg = rapikanTeksPasalV394(segMentah.replace(/[()]/g, ' ')
      .replace(/\b(?:UU|UNDANG-UNDANG)\s*(?:NO\.?|NOMOR)?\s*[0-9]+\s*(?:TAHUN|\/)\s*[0-9]{4}/i, ''));
    const m = seg.match(/(?:pasal|psl\.?)?\s*([0-9]+[A-Za-z]?)(?:\s*ayat\s*\(?\s*([0-9]+[A-Za-z]?)\s*\)?)?(?:\s*huruf\s*([a-z]))?/i);
    if (!m || !/pasal|psl|^[0-9]/i.test(seg)) {
      // Segmen bukan pasal: bila belum ada item, teks utuh
      // satu pasal lama; selain itu abaikan sisa bukan pasal.
      if (!items.length) return [{ teks, ref_tindak_pidana_id: null,
        tindak_pidana: null, uu: uuTeks || null, kategori: null,
        padanan_teks: null, ayat: null, huruf: null, deskripsi: null }];
      continue;
    }
    const suffix = !uuSeg && /\b(KUHP|KUHAP|UU SPPA|SPPA)\b/i.test(seg)
      ? ' ' + seg.match(/\b(KUHP|KUHAP|UU SPPA|SPPA)\b/i)[1].toUpperCase() : '';
    items.push({
      teks: 'Pasal ' + m[1] + (m[2] ? ' ayat (' + m[2] + ')' : '')
        + (m[3] ? ' huruf ' + m[3].toLowerCase() : '')
        + (uuSeg ? ' ' + uuSeg : suffix),
      ref_tindak_pidana_id: null,
      tindak_pidana: items.length === 0 && tindak
        && !/pasal|psl/i.test(tindak) ? tindak : null,
      uu: uuSeg || null, kategori: null, padanan_teks: null,
      ayat: m[2] || null,
      huruf: m[3] ? m[3].toLowerCase() : null, deskripsi: null,
    });
  }
  return normalisasiDaftarPasalV394(items.length ? items : [{ teks }]);
}
// Daftar dari baris tersimpan: JSON terstruktur menang;
// kosong/rusak = turunkan dari teks pasal lama (satu pasal
// lama terbaca utuh, rantai jo. lama terpecah tampilnya).
function daftarPasalDariBarisV394(jsonTeks, pasalTeks, refId) {
  if (jsonTeks) {
    try {
      const daftar = normalisasiDaftarPasalV394(JSON.parse(jsonTeks));
      if (daftar.length) return daftar;
    } catch (e) { /* JSON rusak: jatuh ke teks lama */ }
  }
  const daftar = pisahPasalJoV394(pasalTeks);
  if (daftar.length && refId) daftar[0].ref_tindak_pidana_id =
    Number(refId) || null;
  return daftar;
}
// Tampil gabungan jo. tanpa dobel, urutan daftar.
function gabunganPasalV394(daftar) {
  return normalisasiDaftarPasalV394(daftar)
    .map(x => x.teks).join(' jo. ');
}
function pasalUtamaV394(daftar) {
  const d = normalisasiDaftarPasalV394(daftar);
  return d.length ? d[0] : null;
}
// Gabung daftar clue ke isian petugas: isian petugas tidak
// ditimpa/digeser, pasal clue yang belum ada ditambahkan
// sesudahnya (urutan clue dipertahankan).
function gabungDaftarPasalV394(isianPetugas, tambahan) {
  const hasil = normalisasiDaftarPasalV394(isianPetugas);
  const terlihat = new Set(hasil.map(kunciPasalV394));
  for (const item of normalisasiDaftarPasalV394(tambahan)) {
    const kunci = kunciPasalV394(item);
    if (terlihat.has(kunci)) continue;
    terlihat.add(kunci);
    hasil.push(item);
    if (hasil.length >= MAKS_PASAL_ASSIGN_V394) break;
  }
  return hasil;
}

module.exports = {
  MAKS_PASAL_ASSIGN_V394,
  rapikanTeksPasalV394,
  kunciPasalV394,
  normalisasiDaftarPasalV394,
  pisahPasalJoV394,
  daftarPasalDariBarisV394,
  gabunganPasalV394,
  pasalUtamaV394,
  gabungDaftarPasalV394,
};
