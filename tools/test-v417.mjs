// v4.17 — modal Unggah Bukti validasi bukti tersimpan +
// kipas satu tombol Surat Perintah, keperluan di modal.
// Screenshot Fayhsa 29 Des 2026 10:36 WIB.
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama); };

// Ekstrak fungsi murni dari app.js lalu uji perilakunya.
function ambil(nama) {
  const i = app.indexOf('function ' + nama);
  let d = 0, j = app.indexOf('{', i);
  for (let k = j; k < app.length; k++) {
    if (app[k] === '{') d++;
    if (app[k] === '}' && --d === 0) return app.slice(i, k + 1);
  }
  throw new Error(nama);
}
const nilaiKontrol = eval('(' + ambil('nilaiKontrol').replace('function nilaiKontrol', 'function') + ')');
const labelWajibTeks = eval('(' + ambil('labelWajibTeks').replace('function labelWajibTeks', 'function') + ')');

// Kasus screenshot: foto klien tersimpan, input kosong.
cek('foto tersimpan diakui validasi (input kosong)',
  nilaiKontrol({ type: 'file', files: [], dataset: { tersimpan: '1' } }) === 'tersimpan');
cek('file benar kosong tetap wajib',
  nilaiKontrol({ type: 'file', files: [], dataset: {} }) === '');
cek('file baru dipilih lolos',
  nilaiKontrol({ type: 'file', files: [{}], dataset: {} }) === 'berkas');
cek('label error pendek dari data-label-wajib',
  labelWajibTeks({ dataset: { labelWajib: 'Foto klien' },
    textContent: 'Foto klien * ✓ ⬇ Unduh • koordinat tercatat 📍 Peta' }) === 'Foto klien');
cek('label lama terpotong di centang, tidak dobel',
  labelWajibTeks({ dataset: {},
    textContent: 'Foto klien * ✓ Unduh koordinat tercatat' }) === 'Foto klien');

cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.54'"));
cek('slot foto penanda tersimpan + label pendek',
  app.includes('data-label-wajib="${esc(label)}"')
  && app.includes("capture=\"environment\"${dok ? ' data-tersimpan=\"1\"' : ''}"));
cek('surat Srikandi penanda tersimpan',
  app.includes('data-label-wajib="Surat tugas Srikandi')
  && app.includes("accept=\".pdf,application/pdf\"${dok ? ' data-tersimpan=\"1\"' : ''}"));
cek('status tersimpan baris sendiri bukan di label',
  app.includes('bukti-tersimpan-v417')
  && !app.includes("${esc(label)}${wajib ? ' <span class=\"req\">*</span>' : ''}${dok"));
cek('simpan tanpa unggah ulang lolos bila tersimpan',
  app.includes("'.bukti-modal-v401 input[type=\"file\"][data-tersimpan=\"1\"]'")
  && app.includes('Bukti sudah tersimpan — tidak perlu unggah ulang.'));
cek('error di dalam kartu field, bukan grid sebelah',
  app.includes("wadah.querySelector(':scope > .field-err')")
  && app.includes('wadah.insertBefore(p, tampil.nextSibling)'));
cek('kartu bukti rata atas dua kolom',
  css.includes('.bukti-grid-v401>*{align-self:start')
  && css.includes('.bukti-grid-v401{display:grid;grid-template-columns:1fr 1fr'));

// Kipas satu tombol Surat Perintah.
const iFan = app.indexOf('const daftarKepV414');
const fan = app.slice(iFan, iFan + 900);
cek('kipas satu item Buat/Lihat Surat Perintah',
  fan.includes("rencanaItems = [{ label: semuaTerbit")
  && fan.includes("'Lihat Surat Perintah' : 'Buat Surat Perintah'")
  && !fan.includes("daftarKepV414.map"));
cek('tidak ada lingkaran per keperluan',
  !app.includes("'Buat Surat Perintah ' + k.label")
  && !app.includes("'Lihat Surat Perintah ' + k.label"));
cek('modal kartu dua keperluan, limpahan satu dari data',
  app.includes('keperluan-grid-v417')
  && app.includes('(r.keperluan_sprint || []).map(k =>'));
cek('kasus klien terbit: kartu Lihat+Unduh, bukan Buat',
  app.includes("k.terbit && k.terbit.nomor ? '✓ ' + esc(k.terbit.nomor) : 'Belum dibuat'")
  && app.includes('>Lihat</button>')
  && app.includes('⬇ Unduh</button>'));
cek('penjamin belum: pilih keperluan + buat di modal',
  app.includes('Pilih keperluan ini')
  && app.includes("find(k => !(k.terbit && k.terbit.nomor))")
  && app.includes('Ambil Nomor &amp; Buat PDF'));
cek('keperluan terbit terkunci view saja idempoten',
  app.includes('sudah terbit — tidak dibuat lagi, hanya bisa dilihat'));
cek('satu tombol juga di sprintNomorTugasHTML',
  app.includes("semuaTerbit ? 'Lihat' : 'Buat'} Surat Perintah</button>"));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
