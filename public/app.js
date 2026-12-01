// MONALISA frontend — vanilla JS
let ME = null, REFS = {}, KLIEN = [], PKLIST = [];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function api(path, opts = {}) {
  const r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const t = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(t.error || ('HTTP ' + r.status));
  return t;
}
async function login() {
  try {
    const d = await api('/api/login', { method: 'POST', body: JSON.stringify({ username: $('#lgUser').value, password: $('#lgPass').value }) });
    ME = d.user;
    if (ME.must_change_password) { $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); }
    else start();
  } catch (e) { $('#loginMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
async function changePw() {
  try {
    await api('/api/change-password', { method: 'POST', body: JSON.stringify({ lama: $('#pwLama').value, baru: $('#pwBaru').value }) });
    ME.must_change_password = false; $('#changePwView').classList.add('hidden'); start();
  } catch (e) { $('#pwMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
async function logout() { await fetch('/api/logout', { method: 'POST' }); location.reload(); }
function can(roles) { return ME && roles.includes(ME.peran); }
function navItems() {
  const all = [
    ['dashboard', 'Beranda'], ['klien', 'Klien & Registrasi'], ['referensi', 'Referensi'],
    ['users', 'Manajemen User'],
  ];
  return all.filter(([k]) => k !== 'users' || can(['KEPALA', 'ADMIN_TU']));
}
async function start() {
  $('#loginView').classList.add('hidden'); $('#appView').classList.remove('hidden'); $('#userBox').classList.remove('hidden');
  $('#userInfo').textContent = ME.nama + ' — ' + ME.peran_label + ' (' + ME.seksi + ')';
  $('#nav').classList.remove('hidden');
  $('#nav').innerHTML = navItems().map(([k, l]) => `<button data-nav="${k}" onclick="show('${k}')">${l}</button>`).join('');
  await loadRefs(); show('dashboard');
}
async function loadRefs() {
  for (const t of ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'lapas', 'rutan', 'tindak_pidana', 'jenis_program', 'mitra']) {
    try { REFS[t] = await api('/api/ref/' + t); } catch (e) { REFS[t] = []; }
  }
  try { PKLIST = await api('/api/pk-list'); } catch (e) { PKLIST = []; }
}
function opt(list, val, label) { return '<option value="">— Pilih —</option>' + (list || []).map(x => `<option value="${x.id}" ${String(x.id) === String(val) ? 'selected' : ''}>${esc(x[label || 'nama'])}</option>`).join(''); }
async function show(view, arg) {
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
  const v = $('#appView');
  if (view === 'dashboard') {
    const d = await api('/api/dashboard');
    v.innerHTML = `<div class="card"><h2>Beranda — ${esc(ME.peran_label)}</h2><p>Halo, <b>${esc(ME.nama)}</b>. Satu database terpusat: data yang Anda lihat sudah difilter sesuai peran & seksi Anda.</p>
    <div class="grid"><div class="stat"><b>${d.totalKlien}</b>Klien (yang Anda akses)</div><div class="stat"><b>${d.litmasJalan}</b>Litmas berjalan</div><div class="stat"><b>${d.jadwalHariIni.length}</b>Jadwal hari ini</div><div class="stat"><b>${d.akhirBimbingan.length}</b>Klien hampir selesai</div></div></div>
    <div class="card"><h3>⚠ Litmas mendekati deadline (7 hari)</h3>${d.litmasDeadline.length ? d.litmasDeadline.map(x => `<p>• ${esc(x.klien_nama)} — ${esc(x.no_permintaan || '')} — deadline <b>${esc(x.deadline || '-')}</b> (${esc(x.status)})</p>`).join('') : '<p>Tidak ada.</p>'}</div>
    <div class="card"><h3>Jadwal hari ini</h3>${d.jadwalHariIni.length ? d.jadwalHariIni.map(x => `<p>• ${esc(x.jenis)} — ${esc(x.klien_nama)} — ${esc(x.keterangan || '')}</p>`).join('') : '<p>Tidak ada jadwal hari ini.</p>'}</div>
    <div class="card"><h3>Klien mendekati akhir bimbingan (30 hari)</h3>${d.akhirBimbingan.length ? d.akhirBimbingan.map(x => `<p>• ${esc(x.nama)} — berakhir ${esc(x.tgl_akhir || '-')}</p>`).join('') : '<p>Tidak ada.</p>'}</div>`;
  }
  if (view === 'klien') {
    KLIEN = await api('/api/klien');
    v.innerHTML = `<div class="card"><h2>Klien & Registrasi</h2>
    <p><input id="q" placeholder="Cari nama / no registrasi…" oninput="filterKlien(this.value)" style="max-width:300px"> <button class="ghost" onclick="show('klien')">Muat ulang</button></p>
    <div id="klienList">${klienTable(KLIEN)}</div></div>
    ${can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU']) ? `<div class="card"><h3>Registrasi Klien Baru</h3><div id="regMsg"></div>${regForm()}</div>` : '<div class="card"><p>Peran PK / Kasubsi Bimkemas / Bimker tidak membuat registrasi baru — registrasi dibuat Kasubsi Registrasi, lalu PK ditunjuk sebagai penanggung jawab.</p></div>'}`;
    bindRegForm();
  }
  if (view === 'profil') { await profil(arg); return; }
  if (view === 'referensi') {
    const types = [['provinsi', 'Provinsi'], ['kota', 'Kota/Kabupaten'], ['kecamatan', 'Kecamatan'], ['kelurahan', 'Kelurahan'], ['lapas', 'Lapas'], ['rutan', 'Rutan'], ['tindak_pidana', 'Tindak Pidana'], ['jenis_program', 'Jenis Program'], ['mitra', 'Mitra Kerja Sosial']];
    v.innerHTML = `<div class="card"><h2>Referensi (Master Data)</h2><p>Semua dropdown di form registrasi & Litmas berasal dari sini — bukan ketik bebas. Hanya Kepala Bapas, Admin TU & Kasubsi Registrasi yang bisa menambah.</p>
    ${types.map(([t, l]) => `<h3>${l} (${(REFS[t] || []).length})</h3><p>${(REFS[t] || []).map(x => esc(x.nama || x.kode)).join(' • ') || '—'}</p>`).join('')}
    ${can(['KEPALA', 'ADMIN_TU', 'KASUBSI_REGISTRASI']) ? `<h3>Tambah referensi</h3><label>Jenis</label><select id="refType">${types.map(([t, l]) => `<option value="${t}">${l}</option>`).join('')}</select><label>Nama</label><input id="refNama"><label>Pasal lama (khusus tindak pidana)</label><input id="refPasalLama"><label>Pasal baru KUHP UU 1/2023</label><input id="refPasalBaru"><p><button class="primary" onclick="addRef()">Simpan Referensi</button></p><div id="refMsg"></div>` : ''}</div>`;
  }
  if (view === 'users') {
    const users = await api('/api/users');
    v.innerHTML = `<div class="card"><h2>Manajemen User</h2><p>Hanya Kepala Bapas & Admin TU.</p>
    <table><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Seksi</th><th>Aktif</th><th></th></tr>${users.map(u => `<tr><td>${esc(u.username)}</td><td>${esc(u.nama)}</td><td>${esc(u.peran_label)}</td><td>${esc(u.seksi)}</td><td>${u.aktif ? 'Ya' : 'Tidak'}</td><td><button class="ghost" onclick="resetPw(${u.id},'${esc(u.username)}')">Reset password</button></td></tr>`).join('')}</table>
    <h3>Tambah user</h3><label>Username</label><input id="uUser"><label>Nama</label><input id="uNama"><label>Password awal</label><input id="uPass" type="password"><label>Peran</label><select id="uPeran">${Object.entries({ KEPALA: 'Kepala Bapas', KASI: 'Kasi', KASUBSI_REGISTRASI: 'Kasubsi Registrasi', KASUBSI_BIMKEMAS: 'Kasubsi Bimbingan Klien', KASUBSI_BIMKER: 'Kasubsi Bimbingan Kerja', PK: 'PK', ADMIN_TU: 'Admin TU' }).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><label>Seksi</label><select id="uSeksi"><option>UMUM</option><option>BKD</option><option>BKA</option></select><p><button class="primary" onclick="addUser()">Simpan User</button></p><div id="uMsg"></div></div>`;
  }
}
function klienTable(list) {
  if (!list.length) return '<p>Belum ada klien yang bisa Anda akses.</p>';
  return `<table><tr><th>No Registrasi</th><th>Nama</th><th>Kategori</th><th>Program</th><th>PK</th><th>Status</th><th></th></tr>${list.map(k => `<tr><td>${esc(k.no_registrasi)}</td><td>${esc(k.nama)} ${k.is_contoh ? '<span class="badge contoh">CONTOH</span>' : ''}</td><td>${esc(k.kategori)}</td><td>${esc(k.jenis_program)}</td><td>${esc(k.pk_nama || '-')}</td><td><span class="badge">${esc(k.status)}</span></td><td><button class="primary" onclick="show('profil',${k.id})">Profil 360</button></td></tr>`).join('')}</table>`;
}
function filterKlien(q) { const f = KLIEN.filter(k => (k.nama + k.no_registrasi).toLowerCase().includes(q.toLowerCase())); $('#klienList').innerHTML = klienTable(f); }
function regForm() {
  return `<label>Nama lengkap *</label><input id="rNama"><label>NIK</label><input id="rNik">
  <label>Kategori *</label><select id="rKategori"><option>Dewasa</option><option>Anak</option></select>
  <label>Jenis kelamin</label><select id="rJk"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
  <label>Provinsi</label><select id="rProv">${opt(REFS.provinsi)}</select>
  <label>Kota/Kabupaten</label><select id="rKota">${opt(REFS.kota)}</select>
  <label>Kecamatan (Jakarta Barat: 8 kecamatan)</label><select id="rKec">${opt(REFS.kecamatan)}</select>
  <label>Kelurahan</label><select id="rKel">${opt(REFS.kelurahan)}</select>
  <label>Alamat</label><input id="rAlamat"><label>No HP</label><input id="rHp">
  <label>Nama penjamin</label><input id="rPenjamin"><label>Hubungan penjamin</label><input id="rPenjaminHub"><label>HP penjamin</label><input id="rPenjaminHp">
  <label>Tindak pidana (dropdown referensi)</label><select id="rTindak">${opt(REFS.tindak_pidana)}</select>
  <label>Jenis program *</label><select id="rProgram"><option value="PB">PB — Pembebasan Bersyarat</option><option value="CB">CB — Cuti Bersyarat</option><option value="CMB">CMB — Cuti Menjelang Bebas</option><option value="ASIMILASI">Asimilasi</option><option value="DIVERSI">Diversi Anak</option><option value="PENGAWASAN">Pidana Pengawasan (KUHP Pasal 75-77, maks 36 bln)</option><option value="KERJA_SOSIAL">Pidana Kerja Sosial (KUHP Pasal 85, 8-240 jam)</option></select>
  <label>Masa pengawasan (bulan, maks 36 — hanya Pidana Pengawasan)</label><input id="rMasa" type="number" min="1" max="36">
  <label>Total jam kerja sosial (8–240 — hanya Pidana Kerja Sosial)</label><input id="rJam" type="number" min="8" max="240">
  <label>Asal (Lapas/Rutan)</label><input id="rAsal" placeholder="cth: Rutan Kelas I Jakarta Barat">
  <label>Tanggal mulai</label><input id="rMulai" type="date"><label>Tanggal akhir</label><input id="rAkhir" type="date">
  <label>PK penanggung jawab</label><select id="rPk">${PKLIST.map(p => `<option value="${p.id}">${esc(p.nama)} (${esc(p.seksi)})</option>`).join('')}</select>
  <label>Asesmen risiko</label><select id="rRisiko"><option>Rendah</option><option>Sedang</option><option>Tinggi</option></select>
  <p><button class="primary" onclick="submitReg()">Simpan & Daftarkan Klien</button></p>`;
}
function bindRegForm() { /* dropdown sudah terisi dari REFS saat render */ }
async function submitReg() {
  const b = { nama: $('#rNama').value, nik: $('#rNik').value, kategori: $('#rKategori').value, jenis_kelamin: $('#rJk').value, provinsi_id: $('#rProv').value || null, kota_id: $('#rKota').value || null, kecamatan_id: $('#rKec').value || null, kelurahan_id: $('#rKel').value || null, alamat: $('#rAlamat').value, no_hp: $('#rHp').value, penjamin_nama: $('#rPenjamin').value, penjamin_hubungan: $('#rPenjaminHub').value, penjamin_hp: $('#rPenjaminHp').value, tindak_pidana_id: $('#rTindak').value || null, jenis_program: $('#rProgram').value, masa_pengawasan_bulan: $('#rMasa').value ? Number($('#rMasa').value) : null, total_jam_kerja_sosial: $('#rJam').value ? Number($('#rJam').value) : null, asal: $('#rAsal').value, tgl_mulai: $('#rMulai').value || null, tgl_akhir: $('#rAkhir').value || null, pk_id: $('#rPk').value || null, asesmen_risiko: $('#rRisiko').value };
  try { const d = await api('/api/klien', { method: 'POST', body: JSON.stringify(b) }); $('#regMsg').innerHTML = '<div class="ok">Klien tersimpan (ID ' + d.id + '). Lanjutkan upload dokumen di Profil 360.</div>'; show('profil', d.id); }
  catch (e) { $('#regMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
async function profil(id) {
  const k = await api('/api/klien/' + id);
  const v = $('#appView');
  const ks = k.kerja_sosial[0];
  v.innerHTML = `<div class="card"><button class="ghost noprint" onclick="show('klien')">← Kembali</button>
  <button class="primary noprint" style="float:right" onclick="window.print()">🖨 Cetak Laporan Klien</button>
  <h2>Profil Klien 360 — ${esc(k.nama)} ${k.is_contoh ? '<span class="badge contoh">CONTOH</span>' : ''}</h2>
  <p>No Registrasi: <b>${esc(k.no_registrasi)}</b> • ${esc(k.kategori)} • ${esc(k.jenis_program)} • Status: <span class="badge">${esc(k.status)}</span></p>
  <div class="grid"><div><b>Identitas</b><br>NIK: ${esc(k.nik || '-')} • Lahir: ${esc(k.tgl_lahir || '-')} • ${esc(k.jenis_kelamin || '-')}<br>Alamat: ${esc(k.alamat || '-')} • HP: ${esc(k.no_hp || '-')}</div>
  <div><b>Penjamin</b><br>${esc(k.penjamin_nama || '-')} (${esc(k.penjamin_hubungan || '-')}) • ${esc(k.penjamin_hp || '-')}</div>
  <div><b>Perkara & Program</b><br>Asal: ${esc(k.asal || '-')} • Periode: ${esc(k.tgl_mulai || '-')} s.d. ${esc(k.tgl_akhir || '-')} • Risiko: ${esc(k.asesmen_risiko || '-')}</div></div></div>
  ${ks ? `<div class="card"><h3>Pidana Kerja Sosial — ${ks.jam_selesai}/${ks.total_jam} jam (KUHP Pasal 85: 8–240 jam)</h3><div class="progress"><i style="width:${Math.round(ks.jam_selesai / ks.total_jam * 100)}%"></i></div><p>Mitra: ${esc(ks.mitra_nama || '-')} • Status: ${esc(ks.status)}</p><p class="noprint"><label>Update jam selesai</label><input id="ksJam" type="number" value="${ks.jam_selesai}" style="max-width:120px"> <button class="primary" onclick="updateKs(${ks.id})">Simpan Progres</button></p></div>` : ''}
  <div class="card"><h3>Litmas</h3>${k.litmas.length ? k.litmas.map(l => `<p>• ${esc(l.no_permintaan || '')} — ${esc(l.pemohon || '')} — deadline ${esc(l.deadline || '-')} — <b>${esc(l.status)}</b><br>Jalur KUHAP: ${esc(l.jalur_kuhap || '-')} • Rekomendasi: ${esc(l.rekomendasi || '-')}</p>`).join('') : '<p>Belum ada Litmas.</p>'}
  <p class="noprint"><button class="ghost" onclick="addLitmas(${k.id})">+ Tambah Litmas</button></p></div>
  <div class="card"><h3>Jadwal (Wajib Lapor / Home Visit / Konseling)</h3>${k.jadwal.length ? k.jadwal.map(j => `<p>• ${esc(j.jenis)} — ${esc(j.tanggal)} — ${esc(j.keterangan || '')} — <b>${esc(j.status)}</b> ${j.status === 'Terjadwal' ? `<button class="ghost noprint" onclick="setJadwal(${j.id},'Hadir')">Tandai Hadir</button>` : ''}</p>`).join('') : '<p>Belum ada jadwal.</p>'}
  <p class="noprint"><button class="ghost" onclick="addJadwal(${k.id})">+ Tambah Jadwal</button></p></div>
  <div class="card"><h3>Pelanggaran & Pengawasan</h3>${k.pelanggaran.length ? k.pelanggaran.map(p => `<p>• ${esc(p.tanggal)} — ${esc(p.jenis)} — ${esc(p.keterangan || '')} — Tindak lanjut: ${esc(p.tindak_lanjut || '-')}</p>`).join('') : '<p>Tidak ada pelanggaran tercatat.</p>'}
  <p class="noprint"><button class="ghost" onclick="addPelanggaran(${k.id})">+ Catat Pelanggaran</button></p></div>
  <div class="card"><h3>Dokumen</h3>${k.dokumen.length ? k.dokumen.map(d => `<p>• ${esc(d.jenis)} — ${esc(d.nama_asli)} <a href="/api/dokumen/${d.id}/download">Unduh</a> <button class="danger noprint" onclick="delDok(${d.id},${k.id})">Hapus</button></p>`).join('') : '<p>Belum ada dokumen.</p>'}
  <form class="noprint" id="dokForm" enctype="multipart/form-data"><label>Jenis dokumen</label><select name="jenis"><option>Surat Permintaan Litmas</option><option>Putusan Pengadilan</option><option>KTP</option><option>Surat Penjamin</option><option>Dokumen Lain</option></select><label>File (PDF/JPG/PNG, maks 10MB)</label><input type="file" name="file" required><p><button class="primary" type="submit">Upload Dokumen</button></p></form></div>
  <div class="card"><h3>Timeline / History Aktivitas</h3><ul class="timeline">${k.aktivitas.map(a => `<li><b>${esc(a.aksi)}</b> — ${esc(a.detail || '')}<br><small>${esc(a.created_at)} • oleh ${esc(a.user_nama || '-')}</small></li>`).join('') || '<li>Belum ada aktivitas.</li>'}</ul></div>`;
  const f = $('#dokForm');
  if (f) f.onsubmit = async e => { e.preventDefault(); const fd = new FormData(f); const r = await fetch('/api/klien/' + k.id + '/dokumen', { method: 'POST', body: fd }); if (!r.ok) { const t = await r.json().catch(() => ({})); alert(t.error || 'Upload gagal'); } else show('profil', k.id); };
}
async function updateKs(id) { try { await api('/api/kerja-sosial/' + id + '/progres', { method: 'PUT', body: JSON.stringify({ jam_selesai: Number($('#ksJam').value) }) }); show('profil', KLIEN_ID()); } catch (e) { alert(e.message); } }
function KLIEN_ID() { const m = location.hash.match(/(\d+)/); return window._klienId; }
async function addLitmas(kid) {
  const no = prompt('No permintaan Litmas:'); if (no === null) return;
  const pemohon = prompt('Pemohon (cth: PN Jakarta Barat):'); const deadline = prompt('Deadline (YYYY-MM-DD):');
  try { await api('/api/litmas', { method: 'POST', body: JSON.stringify({ klien_id: kid, no_permintaan: no, pemohon, deadline, jalur_kuhap: 'Keadilan Restoratif' }) }); show('profil', kid); } catch (e) { alert(e.message); }
}
async function addJadwal(kid) {
  const jenis = prompt('Jenis (Wajib Lapor / Home Visit / Konseling / Pendampingan / Sidang):', 'Wajib Lapor'); if (!jenis) return;
  const tanggal = prompt('Tanggal (YYYY-MM-DD):'); if (!tanggal) return;
  try { await api('/api/jadwal', { method: 'POST', body: JSON.stringify({ klien_id: kid, jenis, tanggal }) }); show('profil', kid); } catch (e) { alert(e.message); }
}
async function addPelanggaran(kid) {
  const jenis = prompt('Jenis pelanggaran:'); if (!jenis) return;
  const tanggal = prompt('Tanggal (YYYY-MM-DD):', new Date().toISOString().slice(0, 10));
  try { await api('/api/pelanggaran', { method: 'POST', body: JSON.stringify({ klien_id: kid, jenis, tanggal }) }); show('profil', kid); } catch (e) { alert(e.message); }
}
async function setJadwal(id, st) { try { await api('/api/jadwal/' + id, { method: 'PUT', body: JSON.stringify({ status: st }) }); show('profil', window._klienId); } catch (e) { alert(e.message); } }
async function delDok(id, kid) { if (!confirm('Hapus dokumen ini?')) return; await fetch('/api/dokumen/' + id, { method: 'DELETE' }); show('profil', kid); }
async function addRef() {
  try { await api('/api/ref/' + $('#refType').value, { method: 'POST', body: JSON.stringify({ nama: $('#refNama').value, pasal_lama: $('#refPasalLama').value, pasal_baru: $('#refPasalBaru').value }) }); $('#refMsg').innerHTML = '<div class="ok">Referensi tersimpan.</div>'; await loadRefs(); } catch (e) { $('#refMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
async function addUser() {
  try { await api('/api/users', { method: 'POST', body: JSON.stringify({ username: $('#uUser').value, nama: $('#uNama').value, password: $('#uPass').value, peran: $('#uPeran').value, seksi: $('#uSeksi').value }) }); $('#uMsg').innerHTML = '<div class="ok">User dibuat. Minta user ganti password saat login pertama.</div>'; } catch (e) { $('#uMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
async function resetPw(id, username) {
  const pw = prompt('Password baru untuk ' + username + ' (min 6 karakter):'); if (!pw) return;
  try { await api('/api/users/' + id + '/reset-password', { method: 'POST', body: JSON.stringify({ password: pw }) }); alert('Password direset.'); } catch (e) { alert(e.message); }
}
// simpan id klien terakhir untuk refresh profil
const _show = show; show = async function (v, arg) { if (v === 'profil') window._klienId = arg; return _show(v, arg); };
// auto-login check
(async () => { try { const d = await api('/api/me'); ME = d.user; if (ME.must_change_password) { $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); } else start(); } catch (e) { /* tetap di login */ } })();
