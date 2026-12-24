// Worker password v3.68: bcrypt sinkron hanya di thread
// pekerja ini, tidak pernah di proses utama server.
const { parentPort } = require('node:worker_threads');
const bcrypt = require('bcryptjs');

parentPort.on('message', (m) => {
  try {
    const hasil = m.jenis === 'hash'
      ? bcrypt.hashSync(String(m.password || ''), 10)
      : bcrypt.compareSync(String(m.password || ''),
        String(m.hash || ''));
    parentPort.postMessage({ id: m.id, ok: true, hasil });
  } catch (e) {
    parentPort.postMessage({ id: m.id, ok: false,
      error: String(e && e.message || e) });
  }
});
