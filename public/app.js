// MONALISA frontend — vanilla JS (tanpa CDN, tanpa build step)
let ME = null, REFS = {}, KLIEN = [], PKLIST = [];
let CUR_KLIEN = null, CUR_TAB = 'ringkasan', CUR_VIEW = 'dashboard';
let REG_STEP = 0; const REG_VISITED = new Set([0]);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtTgl = d => { if (!d) return '-'; const t = new Date(d + (d.length === 10 ? 'T00:00:00' : '')); return isNaN(t) ? esc(d) : t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
const daysUntil = d => { if (!d) return null; return Math.ceil((new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000); };
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avClass = n => 'av-' + (Array.from(n || '?').reduce((a, c) => a + c.charCodeAt(0), 0) % 6);
const PROGRAM_LABEL = { PB: 'PB — Pembebasan Bersyarat', CB: 'CB — Cuti Bersyarat', CMB: 'CMB — Cuti Menjelang Bebas', ASIMILASI: 'Asimilasi', DIVERSI: 'Diversi Anak', PENGAWASAN: 'Pidana Pengawasan', KERJA_SOSIAL: 'Pidana Kerja Sosial' };
const programLabel = k => PROGRAM_LABEL[k] || k || '-';
const JALUR_KUHAP = ['Keadilan Restoratif', 'Pengakuan Bersalah', 'Diversi', 'Mediasi Penal', 'Pemeriksaan Biasa'];
const JENIS_JADWAL = ['Wajib Lapor', 'Home Visit', 'Konseling', 'Pendampingan', 'Sidang'];

async function api(path, opts = {}) {
  const r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const t = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(t.error || ('HTTP ' + r.status));
  return t;
}

/* ---------- Toast & modal (pengganti alert/prompt/confirm) ---------- */
function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'err' ? 'err' : 'ok');
  el.innerHTML = `<span class="t-ico">${type === 'err' ? '✕' : '✓'}</span><span>${esc(msg)}</span>`;
  $('#toastRoot').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 4200);
}
function openModal(title, bodyHTML, footHTML = '') {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHTML;
  $('#modalFoot').innerHTML = footHTML;
  $('#modalRoot').classList.remove('hidden');
  const f = $('#modalBody input, #modalBody select, #modalBody textarea');
  if (f) f.focus();
}
function closeModal() { $('#modalRoot').classList.add('hidden'); $('#modalBody').innerHTML = ''; $('#modalFoot').innerHTML = ''; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
function confirmModal(title, text, okLabel, onOk) {
  window._confirmOk = onOk;
  openModal(title, `<p>${esc(text)}</p>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="danger" onclick="closeModal(); window._confirmOk && window._confirmOk()">${esc(okLabel)}</button>`);
}

/* ---------- Ikon SVG inline ---------- */
const IC = {
  home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
  users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 15.2c2.6.3 4.7 1.8 5.5 4.3"/></svg>',
  book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
  shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5.5v5.6c0 5 3.4 8.6 8 10.4 4.6-1.8 8-5.4 8-10.4V5.5L12 2z"/><path d="m9 12 2 2 4-4.5"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>',
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>',
  chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
};
const ico = (name, size) => (IC[name] || '').replace('width="18" height="18"', `width="${size || 18}" height="${size || 18}"`);

/* ---------- Pipeline alur bisnis ---------- */
const STAGES = [
  { key: 'registrasi', label: 'Registrasi', desc: 'Klien didaftarkan Kasubsi Registrasi: identitas, alamat, penjamin, perkara, dan PK penanggung jawab ditunjuk.' },
  { key: 'litmas', label: 'Litmas', desc: 'PK menyusun Penelitian Kemasyarakatan atas permintaan pemohon (pengadilan/Lapas/Rutan) sebelum deadline.' },
  { key: 'rekomendasi', label: 'Rekomendasi', desc: 'Hasil Litmas selesai: rekomendasi PK — layak/tidak layak, beserta syarat dan program yang diusulkan.' },
  { key: 'tpp', label: 'Sidang TPP', desc: 'Tim Pengamat Pemasyarakatan (TPP) membahas rekomendasi Litmas dan memutuskan usulan program.' },
  { key: 'program', label: 'Program Aktif', desc: 'Program berjalan: PB / CB / CMB / Asimilasi / Diversi / Pidana Pengawasan / Pidana Kerja Sosial.' },
  { key: 'bimbingan', label: 'Bimbingan', desc: 'PK membimbing & mengawasi: Wajib Lapor, Home Visit, Konseling, dan Bimbingan Kerja.' },
  { key: 'selesai', label: 'Selesai', desc: 'Masa program berakhir, seluruh kewajiban terpenuhi, dan klien dinyatakan selesai dibimbing.' },
];
function pipelineStage(k) {
  if (!k) return 0;
  const st = (k.status || '').toLowerCase();
  if (st === 'selesai') return 7;
  if (st === 'pembimbingan') return 5;
  if (st === 'program aktif' || st === 'program') return 4;
  if (st.includes('tpp') || st.includes('sidang')) return 3;
  if (st === 'rekomendasi') return 2;
  if (st === 'litmas') return 1;
  if ((k.litmas || []).some(l => l.status === 'Selesai')) return 2;
  if ((k.litmas || []).length) return 1;
  return 0;
}
function stepperHTML(k) {
  const cur = pipelineStage(k);
  const doneAll = cur >= 7;
  return `<div class="pipeline">${STAGES.map((s, i) => {
    const cls = doneAll || i < cur ? 'done' : (i === cur ? 'active' : '');
    const mark = (doneAll || i < cur) ? '✓' : (i + 1);
    return `<div class="pipe-step ${cls}"><div class="pipe-dot">${mark}</div><div class="pipe-label">${s.label}</div></div>`;
  }).join('')}</div>
  <div class="pipe-desc"><b>Tahap saat ini: ${doneAll ? 'Selesai' : STAGES[cur].label}.</b> ${STAGES[doneAll ? 6 : cur].desc}</div>`;
}
function statusBadge(st) {
  const m = { 'Registrasi': 'info', 'Litmas': 'violet', 'Rekomendasi': 'violet', 'Sidang TPP': 'gold', 'Program Aktif': 'gold', 'Pembimbingan': '', 'Selesai': 'slate' };
  return `<span class="badge ${m[st] || 'slate'}"><span class="dot"></span>${esc(st || '-')}</span>`;
}
function risikoBadge(r) {
  return r === 'Tinggi' ? '<span class="badge danger">Risiko Tinggi</span>'
    : r === 'Sedang' ? '<span class="badge warn">Risiko Sedang</span>'
    : r === 'Rendah' ? '<span class="badge">Risiko Rendah</span>' : '<span class="badge slate">Risiko —</span>';
}
function urgencyBadge(deadline) {
  const d = daysUntil(deadline);
  if (d === null) return '<span class="badge slate">Tanpa deadline</span>';
  if (d < 0) return `<span class="badge danger">Lewat ${-d} hari</span>`;
  if (d === 0) return '<span class="badge danger">Deadline hari ini</span>';
  if (d <= 2) return `<span class="badge danger">Mendesak • ${d} hari lagi</span>`;
  if (d <= 7) return `<span class="badge warn">Segera • ${d} hari lagi</span>`;
  return `<span class="badge">${d} hari lagi</span>`;
}
function emptyState(icon, title, text, cta) {
  return `<div class="empty"><div class="empty-ico">${icon}</div><b>${title}</b><p>${text}</p>${cta || ''}</div>`;
}

/* ---------- Grafik SVG murni ---------- */
function donutSVG(parts, total, centerLabel) {
  const C = 2 * Math.PI * 54, colors = ['#0F2A4A', '#C9A227', '#0E9F6E', '#0284C7', '#7C3AED', '#D97706', '#DC2626'];
  let off = 0;
  const segs = parts.map((p, i) => {
    const frac = total ? p.value / total : 0;
    const len = frac * C;
    const s = `<circle cx="70" cy="70" r="54" fill="none" stroke="${colors[i % colors.length]}" stroke-width="20" stroke-dasharray="${Math.max(len - 2, 0)} ${C - Math.max(len - 2, 0)}" stroke-dashoffset="${-off}" />`;
    off += len; return s;
  }).join('');
  return `<div class="chart-wrap"><svg class="donut" width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Grafik donut">
    <circle cx="70" cy="70" r="54" fill="none" stroke="#EDF1F6" stroke-width="20" />
    ${total ? segs : ''}
    <text x="70" y="66" text-anchor="middle" font-size="26" font-weight="700" fill="#0B1F3A">${total}</text>
    <text x="70" y="86" text-anchor="middle" font-size="11" fill="#64748B">${esc(centerLabel)}</text></svg>
    <ul class="legend">${parts.map((p, i) => `<li><span class="sw" style="background:${colors[i % colors.length]}"></span>${esc(p.label)}<b>${p.value}</b></li>`).join('')}</ul></div>`;
}
function barsHTML(parts, max) {
  const colors = ['', 'gold', 'green'];
  return parts.map((p, i) => `<div class="bar-row"><span>${esc(p.label)}</span><div class="bar-track"><div class="bar-fill ${colors[i % 3]}" style="width:${max ? Math.round(p.value / max * 100) : 0}%"></div></div><b>${p.value}</b></div>`).join('');
}

/* ---------- Auth ---------- */
async function login() {
  const btn = $('#loginBtn'); if (btn) { btn.disabled = true; btn.textContent = 'Memeriksa…'; }
  try {
    const d = await api('/api/login', { method: 'POST', body: JSON.stringify({ username: $('#lgUser').value.trim(), password: $('#lgPass').value }) });
    ME = d.user;
    if (ME.must_change_password) { $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); }
    else start();
  } catch (e) { $('#loginMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
  finally { if (btn) { btn.disabled = false; btn.textContent = 'Masuk ke MONALISA →'; } }
}
async function changePw() {
  const baru = $('#pwBaru').value, ulang = $('#pwBaru2').value;
  if (baru !== ulang) { $('#pwMsg').innerHTML = '<div class="alert">Password baru dan ulangannya tidak sama.</div>'; return; }
  try {
    await api('/api/change-password', { method: 'POST', body: JSON.stringify({ lama: $('#pwLama').value, baru }) });
    ME.must_change_password = false; $('#changePwView').classList.add('hidden'); start();
    toast('Password berhasil diganti. Selamat datang, ' + ME.nama + '!');
  } catch (e) { $('#pwMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
async function logout() { try { await fetch('/api/logout', { method: 'POST' }); } catch (e) {} location.reload(); }
function can(roles) { return ME && roles.includes(ME.peran); }
function toggleSidebar(force) {
  const sb = $('#sidebar'), sc = $('#sideScrim');
  const open = force !== undefined ? force : !sb.classList.contains('open');
  sb.classList.toggle('open', open); sc.classList.toggle('hidden', !open);
}

/* ---------- Shell ---------- */
function navItems() {
  const all = [
    ['dashboard', 'Beranda', 'home', 'Menu Utama'],
    ['klien', 'Klien & Registrasi', 'users', 'Menu Utama'],
    ['referensi', 'Referensi', 'book', 'Data Master'],
    ['users', 'Manajemen User', 'shield', 'Data Master'],
  ];
  return all.filter(([k]) => k !== 'users' || can(['KEPALA', 'ADMIN_TU']));
}
async function start() {
  $('#loginView').classList.add('hidden'); $('#changePwView').classList.add('hidden');
  $('#appShell').classList.remove('hidden');
  $('#userInfo').textContent = ME.nama;
  $('#userRole').textContent = ME.peran_label + ' • Seksi ' + ME.seksi;
  $('#topUser').textContent = ME.nama;
  const av = initials(ME.nama), cls = avClass(ME.nama);
  $('#sideAvatar').textContent = av; $('#sideAvatar').className = 'avatar ' + cls;
  $('#topAvatar').textContent = av; $('#topAvatar').className = 'avatar sm ' + cls;
  const items = navItems(); let lastLabel = '';
  $('#nav').innerHTML = items.map(([k, l, ic, grp]) => {
    const head = grp !== lastLabel ? `<div class="nav-label">${grp}</div>` : ''; lastLabel = grp;
    return head + `<button data-nav="${k}" onclick="show('${k}')">${ico(ic)}<span>${l}</span></button>`;
  }).join('');
  $('#todayChip').textContent = '📅 ' + new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  await loadRefs(); show('dashboard');
}
async function loadRefs() {
  for (const t of ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'lapas', 'rutan', 'tindak_pidana', 'jenis_program', 'mitra']) {
    try { REFS[t] = await api('/api/ref/' + t); } catch (e) { REFS[t] = []; }
  }
  try { PKLIST = await api('/api/pk-list'); } catch (e) { PKLIST = []; }
}
function opt(list, val, label) { return '<option value="">— Pilih —</option>' + (list || []).map(x => `<option value="${x.id}" ${String(x.id) === String(val) ? 'selected' : ''}>${esc(x[label || 'nama'])}</option>`).join(''); }
function setPage(title, sub) { $('#pageTitle').textContent = title; $('#pageSub').textContent = sub || ''; }
function skeleton(n = 3) {
  return Array.from({ length: n }, (_, i) => `<div class="card anim-in-${i + 1}"><div class="skeleton" style="height:20px;width:45%;margin-bottom:12px"></div><div class="skeleton" style="height:14px;width:90%;margin-bottom:8px"></div><div class="skeleton" style="height:14px;width:70%"></div></div>`).join('');
}
function animateCounters(root) {
  (root || document).querySelectorAll('[data-count]').forEach(el => {
    const target = Number(el.dataset.count) || 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = target; return; }
    const t0 = performance.now(), dur = 750;
    const step = now => { const p = Math.min((now - t0) / dur, 1); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ---------- Router ---------- */
async function show(view, arg) {
  toggleSidebar(false);
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
  const v = $('#appView');
  CUR_VIEW = view;
  if (view === 'dashboard') { setPage('Beranda', 'Ringkasan pembimbingan & alur kerja hari ini'); v.innerHTML = skeleton(3); await renderDashboard(v); return; }
  if (view === 'klien') { setPage('Klien & Registrasi', 'Daftar klien, pencarian, dan registrasi klien baru'); v.innerHTML = skeleton(2); await renderKlien(v); return; }
  if (view === 'profil') { await profil(arg); return; }
  if (view === 'referensi') { setPage('Referensi', 'Master data dropdown — bukan ketik bebas'); v.innerHTML = skeleton(2); await renderReferensi(v); return; }
  if (view === 'users') { setPage('Manajemen User', 'Hanya Kepala Bapas & Admin TU'); v.innerHTML = skeleton(2); await renderUsers(v); return; }
}

/* ---------- Dashboard ---------- */
async function renderDashboard(v) {
  let d, klien = [];
  try { d = await api('/api/dashboard'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat dashboard: ${esc(e.message)}</div>`; return; }
  try { klien = await api('/api/klien'); KLIEN = klien; } catch (e) { klien = []; }
  const byStatus = {}, byProgram = {};
  klien.forEach(k => { byStatus[k.status] = (byStatus[k.status] || 0) + 1; byProgram[programLabel(k.jenis_program)] = (byProgram[k.jenis_program] || 0) + 1; });
  const statusParts = Object.entries(byStatus).map(([label, value]) => ({ label, value }));
  const programParts = Object.entries(byProgram).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  const pipeCounts = STAGES.map((s, i) => ({ label: s.label, n: klien.filter(k => pipelineStage(k) === i).length }));
  const doneN = klien.filter(k => pipelineStage(k) >= 7).length;
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Selamat ${new Date().getHours() < 11 ? 'pagi' : new Date().getHours() < 15 ? 'siang' : new Date().getHours() < 19 ? 'sore' : 'malam'}, ${esc(ME.nama.split(' ')[0])} 👋</h2>
    <p class="muted" style="margin:0">Anda masuk sebagai <b>${esc(ME.peran_label)}</b> • Seksi ${esc(ME.seksi)}. Data di bawah sudah difilter sesuai peran &amp; seksi Anda.</p></div>
    <button class="gold" onclick="show('klien')">+ Registrasi Klien</button></div>
    <div class="grid" style="margin-top:14px">
      <div class="stat accent-green"><div class="stat-icon">${ico('users', 20)}</div><b data-count="${d.totalKlien}">0</b><span>Klien yang Anda akses</span><div class="stat-sub">${doneN} selesai dibimbing</div></div>
      <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.litmasJalan}">0</b><span>Litmas berjalan</span><div class="stat-sub">${d.litmasDeadline.length} mendekati deadline</div></div>
      <div class="stat accent-gold"><div class="stat-icon">${ico('cal', 20)}</div><b data-count="${d.jadwalHariIni.length}">0</b><span>Jadwal hari ini</span><div class="stat-sub">Wajib Lapor • Home Visit • Konseling</div></div>
      <div class="stat accent-amber"><div class="stat-icon">${ico('clock', 20)}</div><b data-count="${d.akhirBimbingan.length}">0</b><span>Klien hampir selesai</span><div class="stat-sub">Berakhir dalam 30 hari</div></div>
    </div>
  </div>

  <div class="card anim-in-2">
    <div class="card-head"><h3>Alur Proses Bisnis — Pipeline Pembimbingan</h3><span class="chip">Registrasi → Selesai</span></div>
    <p class="muted small">Setiap klien berada di satu tahap. Tahap ditentukan otomatis dari status klien dan Litmas-nya — ubah status di Profil 360 untuk memajukan klien ke tahap berikutnya.</p>
    <div class="pipeline">${STAGES.map((s, i) => `<div class="pipe-step ${pipeCounts[i].n ? 'active' : ''}"><div class="pipe-dot">${pipeCounts[i].n}</div><div class="pipe-label">${s.label}</div></div>`).join('')}</div>
    <div class="grid" style="margin-top:14px">${pipeCounts.map((p, i) => `<div style="background:var(--slate-soft);border-radius:10px;padding:10px 12px"><b>${p.n}</b> <span class="small muted">${esc(p.label)}</span></div>`).join('')}</div>
  </div>

  <div class="grid-2">
    <div class="card anim-in-3"><h3>Status Klien</h3>${statusParts.length ? donutSVG(statusParts, klien.length, 'klien') : emptyState('📊', 'Belum ada klien', 'Belum ada klien yang bisa Anda akses.')}</div>
    <div class="card anim-in-3"><h3>Klien per Program</h3>${programParts.length ? barsHTML(programParts, Math.max(...programParts.map(p => p.value))) : emptyState('📈', 'Belum ada data program', 'Program klien akan muncul setelah ada registrasi.')}
    <p class="hint" style="margin-top:12px">PB/CB/CMB &amp; Asimilasi — UU 22/2022 • Pidana Pengawasan maks 36 bln &amp; Kerja Sosial 8–240 jam — KUHP UU 1/2023.</p></div>
  </div>

  <div class="grid-2">
    <div class="card anim-in-4"><div class="card-head"><h3>⚠ Litmas mendekati deadline (7 hari)</h3><span class="badge warn">${d.litmasDeadline.length}</span></div>
      ${d.litmasDeadline.length ? d.litmasDeadline.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.klien_nama)}</b> <span class="muted">• ${esc(x.no_permintaan || '')}</span><div class="meta">Deadline ${fmtTgl(x.deadline)} • ${esc(x.status)} • ${esc(x.pemohon || '-')}</div></div>${urgencyBadge(x.deadline)}</div>`).join('') : emptyState('✅', 'Tidak ada Litmas mendesak', 'Semua Litmas masih jauh dari deadline.')}</div>
    <div class="card anim-in-4"><div class="card-head"><h3>🗓 Jadwal hari ini</h3><span class="badge info">${d.jadwalHariIni.length}</span></div>
      ${d.jadwalHariIni.length ? d.jadwalHariIni.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.jenis)}</b> — ${esc(x.klien_nama)}<div class="meta">${esc(x.keterangan || 'Tanpa keterangan')}</div></div><span class="badge slate">${esc(x.status || 'Terjadwal')}</span></div>`).join('') : emptyState('🗓', 'Tidak ada jadwal hari ini', 'Tidak ada Wajib Lapor, Home Visit, atau Konseling yang terjadwal hari ini.')}</div>
  </div>

  <div class="card anim-in-5"><div class="card-head"><h3>Klien mendekati akhir bimbingan (30 hari)</h3><span class="badge warn">${d.akhirBimbingan.length}</span></div>
    ${d.akhirBimbingan.length ? d.akhirBimbingan.map(x => `<div class="list-row"><div class="avatar sm ${avClass(x.nama)}">${initials(x.nama)}</div><div class="grow"><b>${esc(x.nama)}</b> <span class="muted">• ${esc(x.no_registrasi)}</span><div class="meta">${programLabel(x.jenis_program)} • Berakhir ${fmtTgl(x.tgl_akhir)}</div></div><button class="ghost sm" onclick="show('profil',${x.id})">Profil 360 →</button></div>`).join('') : emptyState('🎉', 'Tidak ada klien yang hampir selesai', 'Tidak ada klien yang masa bimbingannya berakhir dalam 30 hari.')}</div>`;
  animateCounters(v);
}

/* ---------- Klien & Registrasi (wizard) ---------- */
const KLIEN_FILTER = { q: '', status: '', program: '', kategori: '' };
async function renderKlien(v) {
  try { KLIEN = await api('/api/klien'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat klien: ${esc(e.message)}</div>`; return; }
  const statuses = [...new Set(KLIEN.map(k => k.status))];
  const programs = [...new Set(KLIEN.map(k => k.jenis_program))];
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Klien &amp; Registrasi</h2><p class="muted" style="margin:0">${KLIEN.length} klien dalam jangkauan Anda • klik <b>Profil 360</b> untuk Litmas, jadwal, dokumen &amp; timeline.</p></div>
    <button class="ghost" onclick="show('klien')">↻ Muat ulang</button></div>
    <div class="toolbar">
      <div class="search"><input id="q" placeholder="Cari nama / no registrasi…" value="${esc(KLIEN_FILTER.q)}" oninput="KLIEN_FILTER.q=this.value; renderKlienTable()"></div>
      <select onchange="KLIEN_FILTER.status=this.value; renderKlienTable()"><option value="">Semua status</option>${statuses.map(s => `<option ${KLIEN_FILTER.status === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <select onchange="KLIEN_FILTER.program=this.value; renderKlienTable()"><option value="">Semua program</option>${programs.map(s => `<option value="${esc(s)}" ${KLIEN_FILTER.program === s ? 'selected' : ''}>${programLabel(s)}</option>`).join('')}</select>
      <select onchange="KLIEN_FILTER.kategori=this.value; renderKlienTable()"><option value="">Dewasa &amp; Anak</option><option ${KLIEN_FILTER.kategori === 'Dewasa' ? 'selected' : ''}>Dewasa</option><option ${KLIEN_FILTER.kategori === 'Anak' ? 'selected' : ''}>Anak</option></select>
    </div>
    <div id="klienList"></div>
  </div>
  ${can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU'])
    ? `<div class="card anim-in-2"><div class="card-head"><div><h3>Registrasi Klien Baru</h3><p class="muted small" style="margin:0">Wizard 5 langkah — data dikirim ke server hanya setelah Review, dengan validasi KUHP di setiap langkah.</p></div><span class="chip">Kasubsi Registrasi</span></div><div id="regMsg"></div><div id="wizardBox"></div></div>`
    : `<div class="card anim-in-2"><div class="notice" style="margin:0"><b>Registrasi dibuat oleh Kasubsi Registrasi.</b><br>Peran PK / Kasubsi Bimkemas / Bimker tidak membuat registrasi baru — registrasi dibuat Kasubsi Registrasi, lalu PK ditunjuk sebagai penanggung jawab klien.</div></div>`}`;
  renderKlienTable();
  if (can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU'])) renderWizard();
}
function filteredKlien() {
  const q = KLIEN_FILTER.q.toLowerCase();
  return KLIEN.filter(k =>
    (!q || (k.nama + ' ' + k.no_registrasi).toLowerCase().includes(q)) &&
    (!KLIEN_FILTER.status || k.status === KLIEN_FILTER.status) &&
    (!KLIEN_FILTER.program || k.jenis_program === KLIEN_FILTER.program) &&
    (!KLIEN_FILTER.kategori || k.kategori === KLIEN_FILTER.kategori));
}
function renderKlienTable() {
  const el = $('#klienList'); if (!el) return;
  const list = filteredKlien();
  if (!list.length) { el.innerHTML = emptyState('🔍', 'Tidak ada klien yang cocok', 'Coba ubah kata kunci atau hapus filter status / program / kategori.'); return; }
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Kategori</th><th>Program</th><th>PK</th><th>Risiko</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map(k => `<tr>
    <td><div class="cell-name"><div class="avatar sm ${avClass(k.nama)}">${initials(k.nama)}</div><div><b>${esc(k.nama)}</b> ${k.is_contoh ? '<span class="badge violet">CONTOH</span>' : ''}<span>${esc(k.no_registrasi)}</span></div></div></td>
    <td>${esc(k.kategori)}</td><td>${programLabel(k.jenis_program)}</td><td>${esc(k.pk_nama || '-')}</td>
    <td>${risikoBadge(k.asesmen_risiko)}</td><td>${statusBadge(k.status)}</td>
    <td><button class="primary sm" onclick="show('profil',${k.id})">Profil 360 →</button></td></tr>`).join('')}
  </tbody></table></div><p class="hint">Menampilkan ${list.length} dari ${KLIEN.length} klien.</p>`;
}
const WIZARD_STEPS = ['Identitas', 'Alamat & Penjamin', 'Perkara & Program', 'PK & Risiko', 'Review'];
function renderWizard() {
  const box = $('#wizardBox'); if (!box) return;
  box.innerHTML = `
  <div class="wizard-steps">${WIZARD_STEPS.map((s, i) => `<div class="wz-step ${i < REG_STEP ? 'done' : i === REG_STEP ? 'current' : ''}"><div class="wz-dot" onclick="wizardGo(${i})">${i < REG_STEP ? '✓' : i + 1}</div><div class="wz-label">${s}</div></div>`).join('')}</div>
  <div class="wizard-body" id="wizardBody">${wizardStepHTML(REG_STEP)}</div>
  <div class="wizard-foot">
    <button class="ghost" ${REG_STEP === 0 ? 'disabled style="visibility:hidden"' : ''} onclick="wizardGo(${REG_STEP - 1})">← Kembali</button>
    ${REG_STEP < 4
      ? `<button class="primary" onclick="wizardNext()">Lanjut: ${WIZARD_STEPS[REG_STEP + 1]} →</button>`
      : `<button class="gold" onclick="submitReg()">✓ Simpan &amp; Daftarkan Klien</button>`}
  </div>`;
  restoreWizardValues();
  bindProgramHints();
}
function wizardStepHTML(step) {
  if (step === 0) return `<div class="form-grid">
    <div><label>Nama lengkap <span class="req">*</span></label><input id="rNama" placeholder="Nama lengkap klien"><div class="field-err" id="e-rNama">Nama lengkap wajib diisi.</div></div>
    <div><label>NIK</label><input id="rNik" placeholder="16 digit NIK" maxlength="16"></div>
    <div><label>Tanggal lahir</label><input id="rLahir" type="date"></div>
    <div><label>Jenis kelamin</label><select id="rJk"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div>
    <div><label>Kategori <span class="req">*</span></label><select id="rKategori"><option>Dewasa</option><option>Anak</option></select></div>
    <div><label>No HP klien</label><input id="rHp" placeholder="08xxxxxxxxxx"></div></div>
    <p class="hint">Langkah 1 dari 5 — identitas dasar klien. Tanda <span class="req">*</span> wajib diisi.</p>`;
  if (step === 1) return `<div class="form-grid">
    <div><label>Provinsi</label><select id="rProv">${opt(REFS.provinsi)}</select></div>
    <div><label>Kota/Kabupaten</label><select id="rKota">${opt(REFS.kota)}</select></div>
    <div><label>Kecamatan <span class="muted">(Jakarta Barat: 8 kecamatan)</span></label><select id="rKec">${opt(REFS.kecamatan)}</select></div>
    <div><label>Kelurahan</label><select id="rKel">${opt(REFS.kelurahan)}</select></div>
    <div class="full"><label>Alamat</label><input id="rAlamat" placeholder="Jl. … No. …, RT/RW"></div>
    <div><label>Nama penjamin</label><input id="rPenjamin" placeholder="Nama penjamin"></div>
    <div><label>Hubungan penjamin</label><input id="rPenjaminHub" placeholder="cth: Ibu / Istri / Ayah"></div>
    <div class="full"><label>HP penjamin</label><input id="rPenjaminHp" placeholder="08xxxxxxxxxx"></div></div>
    <p class="hint">Penjamin adalah pihak yang menjamin klien selama pembimbingan — wajib bisa dihubungi PK.</p>`;
  if (step === 2) return `<div class="form-grid">
    <div><label>Tindak pidana <span class="muted">(dropdown referensi)</span></label><select id="rTindak">${opt(REFS.tindak_pidana)}</select></div>
    <div><label>Pasal yang diterapkan</label><input id="rPasal" placeholder="cth: Pasal 476 KUHP UU 1/2023"></div>
    <div class="full"><label>Jenis program <span class="req">*</span></label><select id="rProgram" onchange="bindProgramHints()">
      <option value="PB">PB — Pembebasan Bersyarat</option><option value="CB">CB — Cuti Bersyarat</option><option value="CMB">CMB — Cuti Menjelang Bebas</option><option value="ASIMILASI">Asimilasi</option><option value="DIVERSI">Diversi Anak</option><option value="PENGAWASAN">Pidana Pengawasan (KUHP Pasal 75–77, maks 36 bln)</option><option value="KERJA_SOSIAL">Pidana Kerja Sosial (KUHP Pasal 85, 8–240 jam)</option></select></div>
    <div id="wrapMasa" class="hidden"><label>Masa pengawasan (bulan, maks 36)</label><input id="rMasa" type="number" min="1" max="36" placeholder="cth: 24"><div class="field-err" id="e-rMasa">Pidana Pengawasan: masa 1–36 bulan (Pasal 76).</div></div>
    <div id="wrapJam" class="hidden"><label>Total jam kerja sosial (8–240)</label><input id="rJam" type="number" min="8" max="240" placeholder="cth: 120"><div class="field-err" id="e-rJam">Pidana Kerja Sosial: total jam 8–240 jam (Pasal 85).</div></div>
    <div id="wrapMitra" class="hidden"><label>Mitra kerja sosial</label><select id="rMitra">${opt(REFS.mitra)}</select></div>
    <div><label>Asal (Lapas/Rutan)</label><input id="rAsal" placeholder="cth: Rutan Kelas I Jakarta Barat"></div>
    <div><label>Tanggal mulai</label><input id="rMulai" type="date"></div>
    <div><label>Tanggal akhir</label><input id="rAkhir" type="date"></div></div>
    <p class="hint" id="programHint">Pilih jenis program — aturan KUHP akan muncul sesuai program.</p>`;
  if (step === 3) return `<div class="form-grid">
    <div class="full"><label>PK penanggung jawab</label><select id="rPk">${PKLIST.map(p => `<option value="${p.id}">${esc(p.nama)} (${esc(p.seksi)})</option>`).join('')}</select></div>
    <div><label>Asesmen risiko</label><select id="rRisiko"><option>Rendah</option><option>Sedang</option><option>Tinggi</option></select></div>
    <div><label>Catatan awal (opsional)</label><input id="rCatatan" placeholder="Catatan PK / Kasubsi"></div></div>
    <p class="hint">PK yang ditunjuk menjadi penanggung jawab pembimbingan dan penyusun Litmas klien ini.</p>`;
  const b = regPayload(true);
  return `<p class="muted">Periksa kembali sebelum disimpan. Data dikirim ke server hanya setelah tombol di bawah ditekan.</p>
  <table class="review-table"><tbody>
  ${[['Nama', b.nama], ['NIK', b.nik], ['Tanggal lahir', b.tgl_lahir], ['Kategori / JK', b.kategori + ' / ' + (b.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki')], ['Alamat', [b.alamat, (REFS.kecamatan || []).find(x => String(x.id) === String(b.kecamatan_id))?.nama, (REFS.kelurahan || []).find(x => String(x.id) === String(b.kelurahan_id))?.nama].filter(Boolean).join(', ')], ['No HP', b.no_hp], ['Penjamin', [b.penjamin_nama, b.penjamin_hubungan, b.penjamin_hp].filter(Boolean).join(' • ')], ['Tindak pidana', (REFS.tindak_pidana || []).find(x => String(x.id) === String(b.tindak_pidana_id))?.nama], ['Pasal', b.pasal], ['Program', programLabel(b.jenis_program)], ['Masa pengawasan', b.masa_pengawasan_bulan ? b.masa_pengawasan_bulan + ' bulan' : '—'], ['Jam kerja sosial', b.total_jam_kerja_sosial ? b.total_jam_kerja_sosial + ' jam' : '—'], ['Asal', b.asal], ['Periode', [b.tgl_mulai, b.tgl_akhir].filter(Boolean).join(' s.d. ')], ['PK', (PKLIST.find(p => String(p.id) === String(b.pk_id)) || {}).nama], ['Risiko', b.asesmen_risiko]].map(([k, v]) => `<tr><td>${k}</td><td><b>${esc(v || '—')}</b></td></tr>`).join('')}
  </tbody></table><div id="regMsg2"></div>`;
}
function bindProgramHints() {
  const sel = $('#rProgram'); if (!sel) return;
  const p = sel.value;
  $('#wrapMasa')?.classList.toggle('hidden', p !== 'PENGAWASAN');
  $('#wrapJam')?.classList.toggle('hidden', p !== 'KERJA_SOSIAL');
  $('#wrapMitra')?.classList.toggle('hidden', p !== 'KERJA_SOSIAL');
  // Bersihkan nilai yang tidak relevan agar tidak ikut terkirim (server membuat
  // baris kerja_sosial bila total_jam terisi, apa pun programnya)
  if (p !== 'PENGAWASAN' && $('#rMasa')) $('#rMasa').value = '';
  if (p !== 'KERJA_SOSIAL') { if ($('#rJam')) $('#rJam').value = ''; if ($('#rMitra')) $('#rMitra').value = ''; }
  if (window._regDraft) { if (p !== 'PENGAWASAN') window._regDraft.masa_pengawasan_bulan = null; if (p !== 'KERJA_SOSIAL') { window._regDraft.total_jam_kerja_sosial = null; window._regDraft.mitra_id = null; } }
  const h = $('#programHint');
  if (h) h.textContent = p === 'PENGAWASAN' ? 'Pidana Pengawasan — KUHP UU 1/2023 Pasal 75–77: masa pengawasan maksimal 36 bulan (3 tahun).'
    : p === 'KERJA_SOSIAL' ? 'Pidana Kerja Sosial — KUHP UU 1/2023 Pasal 85: total 8–240 jam, dilaksanakan di mitra kerja sosial.'
    : p === 'DIVERSI' ? 'Diversi Anak — UU 11/2012 SPPA: pengalihan penyelesaian perkara anak dari proses peradilan pidana.'
    : 'Program integrasi sosial — UU 22/2022 tentang Pemasyarakatan.';
}
function regPayload(draft = false) {
  const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  // Nilai dari langkah sebelumnya disimpan sementara di window agar wizard tidak kehilangan data saat pindah langkah
  if (!draft) return window._regDraft || {};
  const cur = window._regDraft || {};
  const patch = {
    nama: v('rNama') || cur.nama, nik: v('rNik') || cur.nik, tgl_lahir: v('rLahir') || cur.tgl_lahir || null,
    jenis_kelamin: v('rJk') || cur.jenis_kelamin, kategori: v('rKategori') || cur.kategori,
    provinsi_id: v('rProv') || cur.provinsi_id || null, kota_id: v('rKota') || cur.kota_id || null,
    kecamatan_id: v('rKec') || cur.kecamatan_id || null, kelurahan_id: v('rKel') || cur.kelurahan_id || null,
    alamat: v('rAlamat') || cur.alamat, no_hp: v('rHp') || cur.no_hp,
    penjamin_nama: v('rPenjamin') || cur.penjamin_nama, penjamin_hubungan: v('rPenjaminHub') || cur.penjamin_hubungan, penjamin_hp: v('rPenjaminHp') || cur.penjamin_hp,
    tindak_pidana_id: v('rTindak') || cur.tindak_pidana_id || null, pasal: v('rPasal') || cur.pasal,
    jenis_program: v('rProgram') || cur.jenis_program,
    masa_pengawasan_bulan: v('rMasa') ? Number(v('rMasa')) : (cur.masa_pengawasan_bulan ?? null),
    total_jam_kerja_sosial: v('rJam') ? Number(v('rJam')) : (cur.total_jam_kerja_sosial ?? null),
    mitra_id: v('rMitra') || cur.mitra_id || null,
    asal: v('rAsal') || cur.asal, tgl_mulai: v('rMulai') || cur.tgl_mulai || null, tgl_akhir: v('rAkhir') || cur.tgl_akhir || null,
    pk_id: v('rPk') || cur.pk_id || null, asesmen_risiko: v('rRisiko') || cur.asesmen_risiko, catatan: v('rCatatan') || cur.catatan,
  };
  window._regDraft = { ...cur, ...patch };
  return window._regDraft;
}
function wizardValidate(step) {
  if (step === 0) {
    const nama = $('#rNama').value.trim();
    $('#rNama').classList.toggle('invalid', !nama); $('#e-rNama')?.classList.toggle('show', !nama);
    if (!nama) { toast('Nama lengkap wajib diisi.', 'err'); return false; }
  }
  if (step === 2) {
    const p = $('#rProgram').value;
    if (p === 'PENGAWASAN') {
      const m = Number($('#rMasa').value);
      const bad = !m || m < 1 || m > 36;
      $('#rMasa').classList.toggle('invalid', bad); $('#e-rMasa')?.classList.toggle('show', bad);
      if (bad) { toast('Pidana Pengawasan: masa 1–36 bulan (KUHP Pasal 76).', 'err'); return false; }
    }
    if (p === 'KERJA_SOSIAL') {
      const j = Number($('#rJam').value);
      const bad = !j || j < 8 || j > 240;
      $('#rJam').classList.toggle('invalid', bad); $('#e-rJam')?.classList.toggle('show', bad);
      if (bad) { toast('Pidana Kerja Sosial: total jam 8–240 jam (KUHP Pasal 85).', 'err'); return false; }
    }
  }
  return true;
}
function wizardGo(i) {
  if (i < 0 || i > 4) return;
  if (i > REG_STEP && !REG_VISITED.has(i)) { if (!wizardValidate(REG_STEP)) return; regPayload(true); }
  else regPayload(true);
  REG_STEP = i; REG_VISITED.add(i); renderWizard();
}
function wizardNext() { if (!wizardValidate(REG_STEP)) return; regPayload(true); REG_STEP++; REG_VISITED.add(REG_STEP); renderWizard(); }
async function submitReg() {
  const b = regPayload(true);
  // Sanitasi akhir: masa/jam/mitra hanya berlaku untuk programnya masing-masing
  if (b.jenis_program !== 'PENGAWASAN') b.masa_pengawasan_bulan = null;
  if (b.jenis_program !== 'KERJA_SOSIAL') { b.total_jam_kerja_sosial = null; b.mitra_id = null; }
  const body = { ...b, provinsi_id: b.provinsi_id || null, kota_id: b.kota_id || null, kecamatan_id: b.kecamatan_id || null, kelurahan_id: b.kelurahan_id || null, tindak_pidana_id: b.tindak_pidana_id || null, pk_id: b.pk_id || null, mitra_id: b.mitra_id || null };
  try {
    const d = await api('/api/klien', { method: 'POST', body: JSON.stringify(body) });
    toast('Klien tersimpan. Lanjutkan upload dokumen di Profil 360.');
    window._regDraft = null; REG_STEP = 0; REG_VISITED.clear(); REG_VISITED.add(0);
    show('profil', d.id);
  } catch (e) {
    const m = $('#regMsg'); if (m) m.innerHTML = '<div class="alert">' + esc(e.message) + '</div>';
    toast(e.message, 'err');
  }
}

/* ---------- Profil Klien 360 ---------- */
async function profil(id) {
  setPage('Profil Klien 360', 'Ringkasan, Litmas, jadwal, dokumen & timeline klien');
  const v = $('#appView');
  v.innerHTML = skeleton(3);
  try { CUR_KLIEN = await api('/api/klien/' + id); window._klienId = id; }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat profil: ${esc(e.message)}</div><p><button class="ghost" onclick="show('klien')">← Kembali ke daftar klien</button></p>`; return; }
  renderProfile();
}
function setProfileTab(tab) { CUR_TAB = tab; renderProfile(); }
function renderProfile() {
  const k = CUR_KLIEN, v = $('#appView'); if (!k) return;
  const ks = (k.kerja_sosial || [])[0];
  const ksPct = ks && ks.total_jam ? Math.round(ks.jam_selesai / ks.total_jam * 100) : 0;
  const tabs = [['ringkasan', 'Ringkasan'], ['litmas', 'Litmas'], ['jadwal', 'Jadwal & Bimbingan'], ['dokumen', 'Dokumen'], ['timeline', 'Timeline']];
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="profile-head">
      <div class="avatar lg ${avClass(k.nama)}">${initials(k.nama)}</div>
      <div class="grow">
        <button class="ghost sm noprint" onclick="show('klien')">← Kembali</button>
        <h2 style="margin-top:8px">${esc(k.nama)} ${k.is_contoh ? '<span class="badge violet">CONTOH</span>' : ''}</h2>
        <p class="muted" style="margin:0">No Registrasi <b style="color:var(--ink)">${esc(k.no_registrasi)}</b> • ${esc(k.kategori)} • PK: <b style="color:var(--ink)">${esc(k.pk_nama || '-')}</b></p>
        <div class="info-chips">${statusBadge(k.status)} ${risikoBadge(k.asesmen_risiko)} <span class="chip">${programLabel(k.jenis_program)}</span> <span class="chip">Periode ${fmtTgl(k.tgl_mulai)} – ${fmtTgl(k.tgl_akhir)}</span></div>
      </div>
      <div class="btn-row noprint">
        <button class="primary" onclick="window.print()">🖨 Cetak Laporan</button>
      </div>
    </div>
    <div class="divider"></div>
    <div class="section-label" style="margin-top:0">Alur proses klien ini</div>
    ${stepperHTML(k)}
    <div class="btn-row noprint" style="margin-top:12px">
      <label style="margin:0">Ubah status klien:</label>
      <select id="stSelect" style="width:auto;min-width:190px">${['Registrasi', 'Litmas', 'Rekomendasi', 'Sidang TPP', 'Program Aktif', 'Pembimbingan', 'Selesai'].map(s => `<option ${k.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button class="ghost" onclick="changeStatus(${k.id})">Simpan Status</button>
      <span class="hint" style="margin:0">Status menggerakkan tahap pipeline di atas.</span>
    </div>
  </div>
  <div class="card anim-in-2">
    <div class="tabs noprint">${tabs.map(([t, l]) => `<button class="${CUR_TAB === t ? 'active' : ''}" onclick="setProfileTab('${t}')">${l}${t === 'litmas' ? ` (${(k.litmas || []).length})` : t === 'jadwal' ? ` (${(k.jadwal || []).length})` : t === 'dokumen' ? ` (${(k.dokumen || []).length})` : ''}</button>`).join('')}</div>
    <div id="tabBody">${tabBodyHTML(k, ks, ksPct)}</div>
  </div>`;
  const f = $('#dokForm');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f);
    const r = await fetch('/api/klien/' + k.id + '/dokumen', { method: 'POST', body: fd });
    if (!r.ok) { const t = await r.json().catch(() => ({})); toast(t.error || 'Upload gagal', 'err'); }
    else { toast('Dokumen berhasil diunggah.'); await profil(k.id); }
  };
}
function tabBodyHTML(k, ks, ksPct) {
  if (CUR_TAB === 'ringkasan') return `
    <div class="grid-3">
      <div><div class="section-label" style="margin-top:0">Identitas</div><dl class="kv">
        <dt>NIK</dt><dd>${esc(k.nik || '-')}</dd><dt>Tanggal lahir</dt><dd>${fmtTgl(k.tgl_lahir)}</dd>
        <dt>Jenis kelamin</dt><dd>${k.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki'}</dd>
        <dt>Alamat</dt><dd>${esc(k.alamat || '-')}</dd><dt>No HP</dt><dd>${esc(k.no_hp || '-')}</dd></dl></div>
      <div><div class="section-label" style="margin-top:0">Penjamin</div><dl class="kv">
        <dt>Nama</dt><dd>${esc(k.penjamin_nama || '-')}</dd><dt>Hubungan</dt><dd>${esc(k.penjamin_hubungan || '-')}</dd>
        <dt>HP penjamin</dt><dd>${esc(k.penjamin_hp || '-')}</dd></dl>
        <div class="section-label">Perkara</div><dl class="kv">
        <dt>Tindak pidana</dt><dd>${esc(k.tindak_nama || '-')}</dd><dt>Pasal</dt><dd>${esc(k.pasal || '-')}</dd>
        <dt>Asal</dt><dd>${esc(k.asal || '-')}</dd></dl></div>
      <div><div class="section-label" style="margin-top:0">Program &amp; Pembimbingan</div><dl class="kv">
        <dt>Program</dt><dd>${programLabel(k.jenis_program)}</dd>
        ${k.masa_pengawasan_bulan ? `<dt>Masa pengawasan</dt><dd>${k.masa_pengawasan_bulan} bulan (maks 36 bln)</dd>` : ''}
        <dt>Periode</dt><dd>${fmtTgl(k.tgl_mulai)} s.d. ${fmtTgl(k.tgl_akhir)}</dd>
        <dt>PK</dt><dd>${esc(k.pk_nama || '-')}</dd><dt>Risiko</dt><dd>${esc(k.asesmen_risiko || '-')}</dd></dl>
        ${k.catatan ? `<p class="hint">Catatan: ${esc(k.catatan)}</p>` : ''}</div>
    </div>
    ${ks ? `<div class="divider"></div><h3>Pidana Kerja Sosial</h3>
      <div class="chart-wrap">${donutSVG([{ label: 'Selesai', value: ks.jam_selesai }, { label: 'Sisa', value: Math.max(ks.total_jam - ks.jam_selesai, 0) }], ks.total_jam, 'jam')}
      <div style="flex:1;min-width:220px"><p><b>${ks.jam_selesai}/${ks.total_jam} jam</b> • ${ksPct}% selesai • Status: ${esc(ks.status)}</p>
      <p class="muted small">Mitra: ${esc(ks.mitra_nama || '-')} • KUHP UU 1/2023 Pasal 85: total 8–240 jam.</p>
      <div class="progress"><i style="width:${ksPct}%"></i></div>
      <div class="btn-row noprint" style="margin-top:10px"><label style="margin:0">Update jam selesai:</label><input id="ksJam" type="number" min="0" max="${ks.total_jam}" value="${ks.jam_selesai}" style="width:110px"><button class="primary sm" onclick="updateKs(${ks.id})">Simpan Progres</button></div></div></div>`
    : (k.program_kerja || []).length ? `<div class="divider"></div><h3>Program Kerja</h3>${k.program_kerja.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.nama_program)}</b><div class="meta">${esc(p.jenis || '-')} • Mitra: ${esc(p.mitra_nama || '-')} • ${esc(p.status)}</div></div></div>`).join('')}` : ''}`;
  if (CUR_TAB === 'litmas') return `
    <div class="card-head"><h3>Litmas — Penelitian Kemasyarakatan</h3><button class="primary sm noprint" onclick="openLitmasModal(${k.id})">+ Tambah Litmas</button></div>
    ${(k.litmas || []).length ? k.litmas.map(l => `<div class="list-row"><div class="grow"><b>${esc(l.no_permintaan || 'Tanpa nomor')}</b> ${statusBadge(l.status)}<div class="meta">Pemohon: ${esc(l.pemohon || '-')} • Permintaan ${fmtTgl(l.tgl_permintaan)} • Deadline ${fmtTgl(l.deadline)} ${urgencyBadge(l.deadline)}</div><div class="meta">Jalur KUHAP: ${esc(l.jalur_kuhap || '-')}</div>${l.pasal54 ? `<div class="meta">Pasal 54: ${esc(l.pasal54)}</div>` : ''}${l.rekomendasi ? `<div class="meta"><b>Rekomendasi:</b> ${esc(l.rekomendasi)}</div>` : ''}</div><button class="ghost sm noprint" onclick="openLitmasModal(${k.id}, ${l.id})">Perbarui</button></div>`).join('') : emptyState('📄', 'Belum ada Litmas', 'Litmas dibuat PK atas permintaan pengadilan, Lapas, atau Rutan.', `<p><button class="primary sm" onclick="openLitmasModal(${k.id})">+ Tambah Litmas pertama</button></p>`)}`;
  if (CUR_TAB === 'jadwal') return `
    <div class="card-head"><h3>Jadwal — Wajib Lapor / Home Visit / Konseling</h3><button class="primary sm noprint" onclick="openJadwalModal(${k.id})">+ Tambah Jadwal</button></div>
    ${(k.jadwal || []).length ? k.jadwal.map(j => `<div class="list-row"><div class="grow"><b>${esc(j.jenis)}</b> — ${fmtTgl(j.tanggal)}<div class="meta">${esc(j.keterangan || 'Tanpa keterangan')}</div></div>${j.status === 'Terjadwal' ? `<button class="primary sm noprint" onclick="setJadwal(${j.id},'Hadir')">✓ Tandai Hadir</button>` : `<span class="badge">${esc(j.status)}</span>`}</div>`).join('') : emptyState('🗓', 'Belum ada jadwal', 'Buat jadwal Wajib Lapor, Home Visit, Konseling, Pendampingan, atau Sidang.', `<p><button class="primary sm" onclick="openJadwalModal(${k.id})">+ Tambah Jadwal</button></p>`)}
    <div class="divider"></div><div class="card-head"><h3>Pelanggaran &amp; Pengawasan</h3><button class="ghost sm noprint" onclick="openPelanggaranModal(${k.id})">+ Catat Pelanggaran</button></div>
    ${(k.pelanggaran || []).length ? k.pelanggaran.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.jenis)}</b> — ${fmtTgl(p.tanggal)}<div class="meta">${esc(p.keterangan || '')}</div><div class="meta">Tindak lanjut: ${esc(p.tindak_lanjut || '-')}</div></div></div>`).join('') : '<p class="muted small">Tidak ada pelanggaran tercatat.</p>'}
    ${(k.program_kerja || []).length ? `<div class="divider"></div><h3>Program Kerja / Bimbingan Kerja</h3>${k.program_kerja.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.nama_program)}</b><div class="meta">${esc(p.jenis || '-')} • Mitra: ${esc(p.mitra_nama || '-')} • ${esc(p.status)}</div></div></div>`).join('')}` : ''}`;
  if (CUR_TAB === 'dokumen') return `
    <div class="card-head"><h3>Dokumen Klien</h3><span class="chip">PDF / JPG / PNG • maks 10 MB</span></div>
    ${(k.dokumen || []).length ? k.dokumen.map(d => `<div class="list-row"><div class="grow"><b>${esc(d.jenis)}</b><div class="meta">${esc(d.nama_asli)} • ${d.ukuran ? (d.ukuran / 1024).toFixed(0) + ' KB' : ''} • diunggah ${esc(d.uploaded_nama || '-')} • ${fmtTgl(d.created_at)}</div></div><a class="ghost sm" style="text-decoration:none" href="/api/dokumen/${d.id}/download">Unduh</a> <button class="danger sm noprint" onclick="askDelDok(${d.id},${k.id})">Hapus</button></div>`).join('') : emptyState('📁', 'Belum ada dokumen', 'Unggah surat permintaan Litmas, putusan pengadilan, KTP, atau surat penjamin.')}
    <form class="noprint" id="dokForm" enctype="multipart/form-data" style="margin-top:14px">
      <div class="form-grid"><div><label>Jenis dokumen</label><select name="jenis"><option>Surat Permintaan Litmas</option><option>Putusan Pengadilan</option><option>KTP</option><option>Surat Penjamin</option><option>Dokumen Lain</option></select></div>
      <div><label>File (PDF/JPG/PNG, maks 10 MB)</label><input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png"></div></div>
      <p><button class="primary" type="submit">⬆ Upload Dokumen</button></p></form>`;
  return `<h3>Timeline / History Aktivitas</h3>
    <ul class="timeline">${(k.aktivitas || []).map(a => `<li><b>${esc(a.aksi)}</b> — ${esc(a.detail || '')}<br><small class="muted">${esc(a.created_at)} • oleh ${esc(a.user_nama || '-')}</small></li>`).join('') || '<li>Belum ada aktivitas.</li>'}</ul>`;
}
async function changeStatus(kid) {
  const st = $('#stSelect').value;
  try { await api('/api/klien/' + kid + '/status', { method: 'PUT', body: JSON.stringify({ status: st }) }); toast('Status klien menjadi ' + st + '.'); await profil(kid); }
  catch (e) { toast(e.message, 'err'); }
}
async function updateKs(id) {
  try { await api('/api/kerja-sosial/' + id + '/progres', { method: 'PUT', body: JSON.stringify({ jam_selesai: Number($('#ksJam').value) }) }); toast('Progres kerja sosial tersimpan.'); await profil(window._klienId); }
  catch (e) { toast(e.message, 'err'); }
}
async function setJadwal(id, st) {
  try { await api('/api/jadwal/' + id, { method: 'PUT', body: JSON.stringify({ status: st }) }); toast('Jadwal ditandai ' + st + '.'); await profil(window._klienId); }
  catch (e) { toast(e.message, 'err'); }
}
async function askDelDok(id, kid) {
  confirmModal('Hapus Dokumen', 'Hapus dokumen ini secara permanen? File yang dihapus tidak bisa dikembalikan.', 'Hapus', async () => {
    try { const r = await fetch('/api/dokumen/' + id, { method: 'DELETE' }); if (!r.ok) throw new Error('Gagal menghapus dokumen'); toast('Dokumen dihapus.'); await profil(kid); }
    catch (e) { toast(e.message, 'err'); }
  });
}

/* ---------- Wizard: pulihkan nilai saat pindah langkah ---------- */
function restoreWizardValues() {
  const d = window._regDraft || {}; if (!d) return;
  const set = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined && val !== null && val !== '') el.value = val; };
  set('rNama', d.nama); set('rNik', d.nik); set('rLahir', d.tgl_lahir); set('rJk', d.jenis_kelamin);
  set('rKategori', d.kategori); set('rHp', d.no_hp);
  set('rProv', d.provinsi_id); set('rKota', d.kota_id); set('rKec', d.kecamatan_id); set('rKel', d.kelurahan_id);
  set('rAlamat', d.alamat); set('rPenjamin', d.penjamin_nama); set('rPenjaminHub', d.penjamin_hubungan); set('rPenjaminHp', d.penjamin_hp);
  set('rTindak', d.tindak_pidana_id); set('rPasal', d.pasal); set('rProgram', d.jenis_program);
  set('rMasa', d.masa_pengawasan_bulan); set('rJam', d.total_jam_kerja_sosial); set('rMitra', d.mitra_id);
  set('rAsal', d.asal); set('rMulai', d.tgl_mulai); set('rAkhir', d.tgl_akhir);
  set('rPk', d.pk_id); set('rRisiko', d.asesmen_risiko); set('rCatatan', d.catatan);
}

/* ---------- Modal: Litmas ---------- */
function openLitmasModal(kid, litmasId) {
  const k = CUR_KLIEN;
  const l = litmasId ? (k.litmas || []).find(x => x.id === litmasId) : null;
  const today = new Date().toISOString().slice(0, 10);
  openModal(l ? 'Perbarui Litmas' : 'Tambah Litmas',
    `<form id="litmasForm" onsubmit="event.preventDefault(); submitLitmas(${kid}, ${litmasId || 'null'})">
      <label>No permintaan Litmas ${l ? '' : '<span class="req">*</span>'}</label><input id="mLitNo" value="${esc(l?.no_permintaan || '')}" placeholder="cth: LIT-2026-010" ${l ? '' : 'required'}>
      <label>Pemohon ${l ? '' : '<span class="req">*</span>'}</label><input id="mLitPemohon" value="${esc(l?.pemohon || '')}" placeholder="cth: PN Jakarta Barat" ${l ? '' : 'required'}>
      <div class="form-grid">
        <div><label>Tanggal permintaan</label><input id="mLitTgl" type="date" value="${esc(l?.tgl_permintaan || today)}"></div>
        <div><label>Deadline <span class="req">*</span></label><input id="mLitDeadline" type="date" value="${esc(l?.deadline || '')}" required></div>
      </div>
      <label>Jalur KUHAP (UU 20/2025)</label><select id="mLitJalur">${JALUR_KUHAP.map(j => `<option ${l?.jalur_kuhap === j ? 'selected' : ''}>${j}</option>`).join('')}</select>
      <label>Pertimbangan Pasal 54 KUHAP</label><textarea id="mLitPasal54" rows="2" placeholder="Pertimbangan latar keluarga, penyesalan, kerja sama klien…">${esc(l?.pasal54 || '')}</textarea>
      <label>Rekomendasi PK</label><textarea id="mLitRekom" rows="2" placeholder="cth: Layak menjalani Pidana Kerja Sosial 120 jam">${esc(l?.rekomendasi || '')}</textarea>
      <label>Status Litmas</label><select id="mLitStatus">${['Masuk', 'Diproses', 'Selesai'].map(s => `<option ${l?.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <p class="hint">Litmas yang berstatus <b>Selesai</b> memajukan klien ke tahap <b>Rekomendasi</b> di pipeline.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('litmasForm').requestSubmit()">${l ? 'Simpan Perubahan' : 'Simpan Litmas'}</button>`);
}
async function submitLitmas(kid, litmasId) {
  const body = {
    no_permintaan: $('#mLitNo').value.trim(), pemohon: $('#mLitPemohon').value.trim(),
    tgl_permintaan: $('#mLitTgl').value || null, deadline: $('#mLitDeadline').value || null,
    jalur_kuhap: $('#mLitJalur').value, pasal54: $('#mLitPasal54').value.trim(),
    rekomendasi: $('#mLitRekom').value.trim(), status: $('#mLitStatus').value,
  };
  if (!body.no_permintaan || !body.pemohon || !body.deadline) { toast('No permintaan, pemohon, dan deadline wajib diisi.', 'err'); return; }
  try {
    if (litmasId) await api('/api/litmas/' + litmasId, { method: 'PUT', body: JSON.stringify({ status: body.status, rekomendasi: body.rekomendasi }) });
    else await api('/api/litmas', { method: 'POST', body: JSON.stringify({ klien_id: kid, ...body }) });
    closeModal(); toast(litmasId ? 'Litmas diperbarui.' : 'Litmas berhasil ditambahkan.');
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Modal: Jadwal & Pelanggaran ---------- */
function openJadwalModal(kid) {
  const today = new Date().toISOString().slice(0, 10);
  openModal('Tambah Jadwal',
    `<form id="jadwalForm" onsubmit="event.preventDefault(); submitJadwal(${kid})">
      <label>Jenis jadwal <span class="req">*</span></label><select id="mJadJenis">${JENIS_JADWAL.map(j => `<option>${j}</option>`).join('')}</select>
      <label>Tanggal <span class="req">*</span></label><input id="mJadTgl" type="date" value="${today}" required>
      <label>Keterangan</label><textarea id="mJadKet" rows="3" placeholder="cth: Wajib lapor mingguan di Bapas Jakarta Barat"></textarea>
      <p class="hint">Jadwal yang dibuat hari ini akan muncul di <b>Jadwal hari ini</b> pada Beranda.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('jadwalForm').requestSubmit()">Simpan Jadwal</button>`);
}
async function submitJadwal(kid) {
  const body = { klien_id: kid, jenis: $('#mJadJenis').value, tanggal: $('#mJadTgl').value, keterangan: $('#mJadKet').value.trim() };
  if (!body.tanggal) { toast('Tanggal jadwal wajib diisi.', 'err'); return; }
  try { await api('/api/jadwal', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Jadwal berhasil ditambahkan.'); await profil(kid); }
  catch (e) { toast(e.message, 'err'); }
}
function openPelanggaranModal(kid) {
  const today = new Date().toISOString().slice(0, 10);
  openModal('Catat Pelanggaran',
    `<form id="pelForm" onsubmit="event.preventDefault(); submitPelanggaran(${kid})">
      <label>Jenis pelanggaran <span class="req">*</span></label>
      <input id="mPelJenis" list="pelJenisList" placeholder="cth: Tidak wajib lapor" required>
      <datalist id="pelJenisList"><option>Tidak wajib lapor</option><option>Melanggar syarat program</option><option>Berada di luar wilayah tanpa izin</option><option>Tindak pidana baru</option><option>Lainnya</option></datalist>
      <label>Tanggal <span class="req">*</span></label><input id="mPelTgl" type="date" value="${today}" required>
      <label>Keterangan</label><textarea id="mPelKet" rows="2" placeholder="Uraian singkat kejadian"></textarea>
      <label>Tindak lanjut</label><input id="mPelTindak" placeholder="cth: Pemanggilan & pembinaan oleh PK">
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelForm').requestSubmit()">Simpan Pelanggaran</button>`);
}
async function submitPelanggaran(kid) {
  const body = { klien_id: kid, jenis: $('#mPelJenis').value.trim(), tanggal: $('#mPelTgl').value, keterangan: $('#mPelKet').value.trim(), tindak_lanjut: $('#mPelTindak').value.trim() };
  if (!body.jenis || !body.tanggal) { toast('Jenis dan tanggal pelanggaran wajib diisi.', 'err'); return; }
  try { await api('/api/pelanggaran', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Pelanggaran tercatat.'); CUR_TAB = 'jadwal'; await profil(kid); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- Referensi ---------- */
async function renderReferensi(v) {
  const types = [['provinsi', 'Provinsi'], ['kota', 'Kota/Kabupaten'], ['kecamatan', 'Kecamatan'], ['kelurahan', 'Kelurahan'], ['lapas', 'Lapas'], ['rutan', 'Rutan'], ['tindak_pidana', 'Tindak Pidana'], ['jenis_program', 'Jenis Program'], ['mitra', 'Mitra Kerja Sosial']];
  v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><div><h2>Referensi (Master Data)</h2><p class="muted" style="margin:0">Semua dropdown di form registrasi &amp; Litmas berasal dari sini — bukan ketik bebas.</p></div><span class="chip">${types.reduce((a, [t]) => a + (REFS[t] || []).length, 0)} item</span></div>
  ${types.map(([t, l]) => `<div class="section-label">${l} (${(REFS[t] || []).length})</div><p>${(REFS[t] || []).map(x => `<span class="chip" style="margin:0 4px 6px 0">${esc(x.nama || x.kode)}${x.pasal_baru ? ` <span class="muted">• ${esc(x.pasal_baru)}</span>` : ''}</span>`).join('') || '<span class="muted">— belum ada —</span>'}</p>`).join('')}
  ${can(['KEPALA', 'ADMIN_TU', 'KASUBSI_REGISTRASI']) ? `<div class="divider"></div><h3>Tambah referensi</h3><div id="refMsg"></div>
    <div class="form-grid"><div><label>Jenis</label><select id="refType">${types.map(([t, l]) => `<option value="${t}">${l}</option>`).join('')}</select></div>
    <div><label>Nama</label><input id="refNama" placeholder="Nama referensi baru"></div>
    <div><label>Pasal lama (khusus tindak pidana)</label><input id="refPasalLama" placeholder="cth: Pasal 362 KUHP lama"></div>
    <div><label>Pasal baru KUHP UU 1/2023</label><input id="refPasalBaru" placeholder="cth: Pasal 476 KUHP UU 1/2023"></div></div>
    <p><button class="primary" onclick="addRef()">Simpan Referensi</button></p>` : '<p class="muted small">Hanya Kepala Bapas, Admin TU &amp; Kasubsi Registrasi yang bisa menambah referensi.</p>'}</div>`;
}
async function addRef() {
  if (!$('#refNama').value.trim()) { toast('Nama referensi wajib diisi.', 'err'); return; }
  try {
    await api('/api/ref/' + $('#refType').value, { method: 'POST', body: JSON.stringify({ nama: $('#refNama').value.trim(), pasal_lama: $('#refPasalLama').value, pasal_baru: $('#refPasalBaru').value }) });
    toast('Referensi tersimpan.'); await loadRefs(); show('referensi');
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Manajemen User ---------- */
async function renderUsers(v) {
  let users = [];
  try { users = await api('/api/users'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat user: ${esc(e.message)}</div>`; return; }
  const PERAN = { KEPALA: 'Kepala Bapas', KASI: 'Kasi', KASUBSI_REGISTRASI: 'Kasubsi Registrasi', KASUBSI_BIMKEMAS: 'Kasubsi Bimbingan Klien', KASUBSI_BIMKER: 'Kasubsi Bimbingan Kerja', PK: 'PK', ADMIN_TU: 'Admin TU' };
  v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><div><h2>Manajemen User</h2><p class="muted" style="margin:0">Hanya Kepala Bapas &amp; Admin TU • ${users.length} akun • password baru memaksa user ganti saat login pertama.</p></div></div>
  <div class="table-wrap"><table><thead><tr><th>User</th><th>Peran</th><th>Seksi</th><th>Status</th><th></th></tr></thead><tbody>
  ${users.map(u => `<tr><td><div class="cell-name"><div class="avatar sm ${avClass(u.nama)}">${initials(u.nama)}</div><div><b>${esc(u.nama)}</b><span>@${esc(u.username)}</span></div></div></td>
    <td>${esc(u.peran_label)}</td><td>${esc(u.seksi)}</td>
    <td>${u.aktif ? '<span class="badge">Aktif</span>' : '<span class="badge danger">Nonaktif</span>'} ${u.must_change_password ? '<span class="badge warn">Wajib ganti password</span>' : ''}</td>
    <td><button class="ghost sm" onclick="openResetPwModal(${u.id},'${esc(u.username)}')">Reset password</button></td></tr>`).join('')}
  </tbody></table></div></div>
  <div class="card anim-in-2"><h3>Tambah user</h3><div id="uMsg"></div>
    <div class="form-grid">
      <div><label>Username <span class="req">*</span></label><input id="uUser" placeholder="cth: pk_baru"></div>
      <div><label>Nama <span class="req">*</span></label><input id="uNama" placeholder="Nama lengkap"></div>
      <div><label>Password awal <span class="req">*</span></label><input id="uPass" type="password" placeholder="Min. 6 karakter"></div>
      <div><label>Peran</label><select id="uPeran">${Object.entries(PERAN).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
      <div><label>Seksi</label><select id="uSeksi"><option>UMUM</option><option>BKD</option><option>BKA</option></select></div>
    </div>
    <p><button class="primary" onclick="addUser()">Simpan User</button></p></div>`;
}
async function addUser() {
  if (!$('#uUser').value.trim() || !$('#uNama').value.trim() || !$('#uPass').value) { toast('Username, nama, dan password awal wajib diisi.', 'err'); return; }
  try {
    await api('/api/users', { method: 'POST', body: JSON.stringify({ username: $('#uUser').value.trim(), nama: $('#uNama').value.trim(), password: $('#uPass').value, peran: $('#uPeran').value, seksi: $('#uSeksi').value }) });
    toast('User dibuat. Minta user ganti password saat login pertama.'); show('users');
  } catch (e) { toast(e.message, 'err'); }
}
function openResetPwModal(id, username) {
  openModal('Reset Password — @' + username,
    `<form id="resetPwForm" onsubmit="event.preventDefault(); submitResetPw(${id})">
      <label>Password baru <span class="req">*</span></label><input id="mResetPw" type="password" placeholder="Min. 6 karakter" required>
      <label>Ulangi password baru <span class="req">*</span></label><input id="mResetPw2" type="password" placeholder="Ulangi password baru" required>
      <p class="hint">User akan diminta mengganti password ini saat login pertama setelah reset.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('resetPwForm').requestSubmit()">Reset Password</button>`);
}
async function submitResetPw(id) {
  const pw = $('#mResetPw').value, pw2 = $('#mResetPw2').value;
  if (pw.length < 6) { toast('Password baru minimal 6 karakter.', 'err'); return; }
  if (pw !== pw2) { toast('Password baru dan ulangannya tidak sama.', 'err'); return; }
  try { await api('/api/users/' + id + '/reset-password', { method: 'POST', body: JSON.stringify({ password: pw }) }); closeModal(); toast('Password berhasil direset.'); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- Init: cek sesi ---------- */
(async () => {
  try {
    const d = await api('/api/me'); ME = d.user;
    if (ME.must_change_password) { $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); }
    else start();
  } catch (e) { /* tetap di halaman login */ }
})();
