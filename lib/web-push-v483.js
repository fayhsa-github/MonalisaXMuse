'use strict';
/* v4.83 — Web Push Monalisa (Fayhsa 31 Des 2026 01:52 WIB,
   dari video Nucho): notifikasi ke HP petugas walau web
   ditutup, tanpa Play Store/APK dan tanpa dependensi baru.
   VAPID (RFC 8292, JWT ES256) + enkripsi payload aes128gcm
   (RFC 8291) ditulis manual dengan crypto bawaan Node.
   Isi notifikasi SELALU umum (tanpa nama/data klien) karena
   lewat layanan push browser di luar PC. */
const crypto = require('node:crypto');
const https = require('node:https');
const http = require('node:http');

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const dariB64url = (s) => Buffer.from(String(s || ''), 'base64url');

function buatKunciVapid() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec',
    { namedCurve: 'prime256v1' });
  const jwkPub = publicKey.export({ format: 'jwk' });
  const jwkPriv = privateKey.export({ format: 'jwk' });
  const publikMentah = Buffer.concat([Buffer.from([4]),
    dariB64url(jwkPub.x), dariB64url(jwkPub.y)]);
  return { publik: b64url(publikMentah), privat: jwkPriv.d };
}
function kunciPublikMentah(publikB64url) {
  const b = dariB64url(publikB64url);
  return b.length === 65 && b[0] === 4 ? b : null;
}
function jwkDariMentah(mentah, d) {
  const jwk = { kty: 'EC', crv: 'P-256',
    x: b64url(mentah.subarray(1, 33)), y: b64url(mentah.subarray(33, 65)) };
  if (d) jwk.d = d;
  return jwk;
}
function jwtVapid(endpoint, kunci, subjek) {
  const asal = new URL(endpoint).origin;
  const kepala = b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const isi = b64url(JSON.stringify({ aud: asal,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subjek || 'https://monalisa.elbar.my.id' }));
  const mentah = kunciPublikMentah(kunci.publik);
  const priv = crypto.createPrivateKey({ format: 'jwk',
    key: jwkDariMentah(mentah, kunci.privat) });
  const tanda = crypto.sign('sha256',
    Buffer.from(kepala + '.' + isi),
    { key: priv, dsaEncoding: 'ieee-p1363' });
  return kepala + '.' + isi + '.' + b64url(tanda);
}
function hkdfExpand(prk, info, panjang) {
  const blok = []; let t = Buffer.alloc(0); let sisa = panjang; let i = 1;
  while (sisa > 0) {
    t = crypto.createHmac('sha256', prk)
      .update(Buffer.concat([t, info, Buffer.from([i++])])).digest();
    blok.push(t); sisa -= t.length;
  }
  return Buffer.concat(blok).subarray(0, panjang);
}
const hkdfExtract = (salt, ikm) =>
  crypto.createHmac('sha256', salt).update(ikm).digest();

/* Enkripsi payload RFC 8291 aes128gcm untuk satu langganan
   {p256dh, auth} (keduanya base64url dari PushSubscription). */
function enkripsiPayloadV483(langganan, payload) {
  const uaPublik = dariB64url(langganan.p256dh);
  const auth = dariB64url(langganan.auth);
  if (uaPublik.length !== 65 || uaPublik[0] !== 4 || auth.length < 16) {
    throw new Error('kunci langganan tidak sah');
  }
  const eph = crypto.generateKeyPairSync('ec',
    { namedCurve: 'prime256v1' });
  const jwkEph = eph.publicKey.export({ format: 'jwk' });
  const asPublik = Buffer.concat([Buffer.from([4]),
    dariB64url(jwkEph.x), dariB64url(jwkEph.y)]);
  const rahasia = crypto.diffieHellman({ privateKey: eph.privateKey,
    publicKey: crypto.createPublicKey({ format: 'jwk',
      key: jwkDariMentah(uaPublik) }) });
  const prk = hkdfExtract(auth, rahasia);
  const ikm = hkdfExpand(prk, Buffer.concat([
    Buffer.from('WebPush: info\0', 'utf8'), uaPublik, asPublik]), 32);
  const salt = crypto.randomBytes(16);
  const prk2 = hkdfExtract(salt, ikm);
  const cek = hkdfExpand(prk2,
    Buffer.from('Content-Encoding: aes128gcm\0', 'utf8'), 16);
  const nonce = hkdfExpand(prk2,
    Buffer.from('Content-Encoding: nonce\0', 'utf8'), 12);
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const teks = Buffer.concat([Buffer.from(String(payload), 'utf8'),
    Buffer.from([2])]); // delimiter padding record terakhir
  const terenkripsi = Buffer.concat([cipher.update(teks),
    cipher.final(), cipher.getAuthTag()]);
  const kepala = Buffer.alloc(16 + 4 + 1);
  salt.copy(kepala, 0);
  kepala.writeUInt32BE(4096, 16);
  kepala[20] = asPublik.length;
  return Buffer.concat([kepala, asPublik, terenkripsi]);
}

function endpointSah(endpoint) {
  try {
    const u = new URL(String(endpoint || ''));
    if (u.protocol === 'https:') return true;
    // http hanya localhost (uji lokal), tidak pernah internet.
    return u.protocol === 'http:'
      && ['localhost', '127.0.0.1'].includes(u.hostname);
  } catch (e) { return false; }
}

/* Kirim satu notifikasi. Mengembalikan {status} HTTP layanan
   push; 404/410 = langganan mati (pemanggil menghapusnya). */
function kirimWebPushV483(langganan, payload, kunci, subjek) {
  return new Promise((selesai, gagal) => {
    if (!endpointSah(langganan.endpoint)) {
      return gagal(new Error('endpoint tidak sah'));
    }
    let badan;
    try { badan = enkripsiPayloadV483(langganan, payload); }
    catch (e) { return gagal(e); }
    const u = new URL(langganan.endpoint);
    const modul = u.protocol === 'https:' ? https : http;
    const req = modul.request({
      method: 'POST', hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + u.search,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'aes128gcm',
        'Content-Length': badan.length,
        TTL: '86400', Urgency: 'normal',
        Authorization: 'vapid t='
          + jwtVapid(langganan.endpoint, kunci, subjek)
          + ', k=' + kunci.publik,
      },
      timeout: 10000,
    }, (res) => {
      res.resume();
      res.on('end', () => selesai({ status: res.statusCode }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', gagal);
    req.end(badan);
  });
}

module.exports = { buatKunciVapid, kunciPublikMentah, jwtVapid,
  enkripsiPayloadV483, endpointSah, kirimWebPushV483,
  b64url, dariB64url };
