'use strict';
// v4.73 — WebSocket ringan chat anev-PK (Fayhsa 30 Des 2026
// 19:28 WIB): hanya dorong pemberitahuan pesan baru ke
// klien yang sedang membuka chat Litmas itu; kirim pesan
// tetap lewat HTTP existing (satu pintu, gerbang sama).
// Tanpa dependensi baru (RFC 6455 secukupnya: handshake,
// frame teks server->klien, ping/pong, close) supaya pull
// di PC tidak perlu npm install. Klien yang gagal
// websocket jatuh ke polling berkala.
const crypto = require('crypto');

const GUID_WS = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function kunciTerimaWs(kunci) {
  return crypto.createHash('sha1')
    .update(String(kunci || '') + GUID_WS).digest('base64');
}

// Frame teks server->klien (tanpa mask, FIN).
function frameTeksWs(teks) {
  const data = Buffer.from(String(teks), 'utf8');
  let kepala;
  if (data.length < 126) {
    kepala = Buffer.from([0x81, data.length]);
  } else if (data.length < 65536) {
    kepala = Buffer.alloc(4);
    kepala[0] = 0x81; kepala[1] = 126;
    kepala.writeUInt16BE(data.length, 2);
  } else {
    kepala = Buffer.alloc(10);
    kepala[0] = 0x81; kepala[1] = 127;
    kepala.writeBigUInt64BE(BigInt(data.length), 2);
  }
  return Buffer.concat([kepala, data]);
}

function frameKontrolWs(opcode, data) {
  const isi = data ? Buffer.from(data) : Buffer.alloc(0);
  return Buffer.concat([Buffer.from([0x80 | opcode, isi.length]), isi]);
}

// Baca frame klien secukupnya: ping -> pong, close -> tutup,
// teks/biner diabaikan (kirim pesan lewat HTTP).
function tanganiDataKlienWs(socket, buf) {
  let sisa = Buffer.concat([socket._sisaWsV473 || Buffer.alloc(0), buf]);
  while (sisa.length >= 2) {
    const opcode = sisa[0] & 0x0f;
    const termask = !!(sisa[1] & 0x80);
    let panjang = sisa[1] & 0x7f;
    let offset = 2;
    if (panjang === 126) {
      if (sisa.length < 4) break;
      panjang = sisa.readUInt16BE(2); offset = 4;
    } else if (panjang === 127) {
      if (sisa.length < 10) break;
      panjang = Number(sisa.readBigUInt64BE(2)); offset = 10;
    }
    if (panjang > 65536) { socket.destroy(); return; }
    const maskLen = termask ? 4 : 0;
    if (sisa.length < offset + maskLen + panjang) break;
    const muatan = sisa.subarray(offset + maskLen,
      offset + maskLen + panjang);
    if (opcode === 0x9) { // ping
      try { socket.write(frameKontrolWs(0xA, muatan)); } catch (e) {}
    } else if (opcode === 0x8) { // close
      try { socket.write(frameKontrolWs(0x8)); } catch (e) {}
      socket.end(); return;
    }
    sisa = sisa.subarray(offset + maskLen + panjang);
  }
  socket._sisaWsV473 = sisa;
}

// Hub per Litmas: litmasId -> Set<socket>.
const pelangganWsV473 = new Map();

function daftarWsV473(litmasId, socket) {
  const kunci = String(litmasId);
  if (!pelangganWsV473.has(kunci)) pelangganWsV473.set(kunci, new Set());
  pelangganWsV473.get(kunci).add(socket);
  const lepas = () => {
    const set = pelangganWsV473.get(kunci);
    if (set) { set.delete(socket); if (!set.size) pelangganWsV473.delete(kunci); }
  };
  socket.on('close', lepas);
  socket.on('error', lepas);
  // v4.81 — frame klien rusak tidak boleh menjatuhkan proses.
  socket.on('data', (buf) => {
    try { tanganiDataKlienWs(socket, buf); }
    catch (e) { try { socket.destroy(); } catch (err) {} }
  });
  // Denyut 30 detik: koneksi mati dibuang, tunnel tidak
  // memutus koneksi diam.
  socket._denyutWsV473 = setInterval(() => {
    try { socket.write(frameKontrolWs(0x9)); }
    catch (e) { lepas(); socket.destroy(); }
  }, 30000);
  if (socket._denyutWsV473.unref) socket._denyutWsV473.unref();
  socket.on('close', () => clearInterval(socket._denyutWsV473));
}

function siarkanChatAnevV473(litmasId, muatan) {
  const set = pelangganWsV473.get(String(litmasId));
  if (!set || !set.size) return 0;
  const frame = frameTeksWs(JSON.stringify(muatan));
  let terkirim = 0;
  for (const socket of [...set]) {
    try { socket.write(frame); terkirim++; }
    catch (e) { set.delete(socket); try { socket.destroy(); } catch (e2) {} }
  }
  return terkirim;
}

function jumlahPelangganWsV473(litmasId) {
  const set = pelangganWsV473.get(String(litmasId));
  return set ? set.size : 0;
}

module.exports = {
  kunciTerimaWs, frameTeksWs, frameKontrolWs,
  tanganiDataKlienWs, daftarWsV473, siarkanChatAnevV473,
  jumlahPelangganWsV473,
};
