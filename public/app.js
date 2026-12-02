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
  gavel: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 13-7.5 7.5a2.12 2.12 0 1 1-3-3L11 10"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/></svg>',
  briefcase: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  clipboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/></svg>',
  alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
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
    ['litmas', 'Litmas', 'doc', 'Litmas & Sidang'],
    ['sidang', 'Sidang TPP', 'gavel', 'Litmas & Sidang'],
    ['pembimbingan', 'Pembimbingan', 'clipboard', 'Pembimbingan'],
    ['bimker', 'Bimbingan Kerja', 'briefcase', 'Pembimbingan'],
    ['pelanggaran', 'Pelanggaran & Pencabutan', 'alert', 'Pembimbingan'],
    ['laporan', 'Laporan & Statistik', 'chart', 'Laporan & Agenda'],
    ['agenda', 'Agenda & Pengingat', 'cal', 'Laporan & Agenda'],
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
  if (view === 'litmas') { setPage('Litmas', 'Daftar Litmas, penugasan PK, dan alur penelitian'); v.innerHTML = skeleton(2); await renderLitmas(v); return; }
  if (view === 'sidang') { if (arg) { setPage('Sidang TPP', 'Detail sidang, peserta, keputusan & berita acara'); v.innerHTML = skeleton(3); await renderSidangDetail(v, arg); return; } setPage('Sidang TPP', 'Sidang Tim Pengamat Pemasyarakatan'); v.innerHTML = skeleton(2); await renderSidang(v); return; }
  if (view === 'bimker') { setPage('Bimbingan Kerja', 'Asesmen kemandirian, program, penempatan & rekap mitra'); v.innerHTML = skeleton(2); await renderBimker(v); return; }
  if (view === 'pembimbingan') { setPage('Pembimbingan', 'Agenda jadwal, catatan bimbingan & evaluasi berkala'); v.innerHTML = skeleton(2); await renderPembimbingan(v); return; }
  if (view === 'pelanggaran') { setPage('Pelanggaran & Pencabutan', 'Pelanggaran, pelanggar berulang & usulan pencabutan'); v.innerHTML = skeleton(2); await renderPelanggaran(v); return; }
  if (view === 'laporan') { setPage('Laporan & Statistik', 'Rekap bulanan administratif MONALISA'); v.innerHTML = skeleton(2); await renderLaporan(v); return; }
  if (view === 'agenda') { setPage('Agenda & Pengingat', 'Agenda gabungan: Litmas, jadwal, sidang & akhir bimbingan'); v.innerHTML = skeleton(2); await renderAgenda(v); return; }
  if (view === 'referensi') { setPage('Referensi', 'Master data dropdown — bukan ketik bebas'); v.innerHTML = skeleton(2); await renderReferensi(v); return; }
  if (view === 'users') { setPage('Manajemen User', 'Hanya Kepala Bapas & Admin TU'); v.innerHTML = skeleton(2); await renderUsers(v); return; }
}

/* ---------- Dashboard ---------- */
async function renderDashboard(v) {
  let d;
  try { d = await api('/api/dashboard'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat dashboard: ${esc(e.message)}</div>`; return; }
  const bulanIni = new Date().toISOString().slice(0, 7);
  let lap = null;
  try { lap = await api('/api/laporan?bulan=' + bulanIni); } catch (e) { lap = null; }
  const programParts = (lap && lap.perProgram ? lap.perProgram : []).map(p => ({ label: programLabel(p.program), value: p.jumlah })).sort((a, b) => b.value - a.value);
  // Donut status butuh data per klien. Bila total klien > 500, jangan memuat
  // seluruh daftar klien ke memori — ganti donut status dengan ringkasan program
  // (dari /api/laporan) dan tampilkan catatan.
  const bigData = d.totalKlien > 500;
  let klien = [], statusParts = [];
  if (!bigData) {
    try { klien = await api('/api/klien'); KLIEN = klien; } catch (e) { klien = []; }
    const byStatus = {};
    klien.forEach(k => { byStatus[k.status] = (byStatus[k.status] || 0) + 1; });
    statusParts = Object.entries(byStatus).map(([label, value]) => ({ label, value }));
  }
  const pipeCounts = STAGES.map((s, i) => ({ label: s.label, n: klien.filter(k => pipelineStage(k) === i).length }));
  const doneN = klien.filter(k => pipelineStage(k) >= 7).length;
  let agendaItems = [];
  try { agendaItems = await api('/api/agenda'); } catch (e) { agendaItems = []; }
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Selamat ${new Date().getHours() < 11 ? 'pagi' : new Date().getHours() < 15 ? 'siang' : new Date().getHours() < 19 ? 'sore' : 'malam'}, ${esc(ME.nama.split(' ')[0])} 👋</h2>
    <p class="muted" style="margin:0">Anda masuk sebagai <b>${esc(ME.peran_label)}</b> • Seksi ${esc(ME.seksi)}. Data di bawah sudah difilter sesuai peran &amp; seksi Anda.</p></div>
    <button class="gold" onclick="show('klien')">+ Registrasi Klien</button></div>
    <div class="grid" style="margin-top:14px">
      <div class="stat accent-green"><div class="stat-icon">${ico('users', 20)}</div><b data-count="${d.totalKlien}">0</b><span>Klien yang Anda akses</span><div class="stat-sub">${bigData ? 'data besar — rincian di menu Klien' : doneN + ' selesai dibimbing'}</div></div>
      <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.litmasJalan}">0</b><span>Litmas berjalan</span><div class="stat-sub">${d.litmasDeadline.length} mendekati deadline</div></div>
      <div class="stat accent-gold"><div class="stat-icon">${ico('cal', 20)}</div><b data-count="${d.jadwalHariIni.length}">0</b><span>Jadwal hari ini</span><div class="stat-sub">Wajib Lapor • Home Visit • Konseling</div></div>
      <div class="stat accent-amber"><div class="stat-icon">${ico('clock', 20)}</div><b data-count="${d.akhirBimbingan.length}">0</b><span>Klien hampir selesai</span><div class="stat-sub">Berakhir dalam 30 hari</div></div>
    </div>
  </div>

  <div class="card anim-in-2">
    <div class="card-head"><h3>Alur Proses Bisnis — Pipeline Pembimbingan</h3><span class="chip">Registrasi → Selesai</span></div>
    <p class="muted small">Setiap klien berada di satu tahap. Tahap ditentukan otomatis dari status klien dan Litmas-nya — ubah status di Profil 360 untuk memajukan klien ke tahap berikutnya.${bigData ? ' <b>Data klien besar (&gt;500):</b> hitungan per tahap tidak dimuat di Beranda agar halaman tetap ringan; lihat rincian per klien di menu Klien.' : ''}</p>
    <div class="pipeline">${STAGES.map((s, i) => `<div class="pipe-step ${pipeCounts[i].n ? 'active' : ''}"><div class="pipe-dot">${bigData ? '•' : pipeCounts[i].n}</div><div class="pipe-label">${s.label}</div></div>`).join('')}</div>
    <div class="grid" style="margin-top:14px">${pipeCounts.map((p, i) => `<div style="background:var(--slate-soft);border-radius:10px;padding:10px 12px"><b>${bigData ? '—' : p.n}</b> <span class="small muted">${esc(p.label)}</span></div>`).join('')}</div>
  </div>

  <div class="grid-2">
    <div class="card anim-in-3"><h3>${bigData ? 'Klien per Program' : 'Status Klien'}</h3>
      ${bigData
        ? (programParts.length ? donutSVG(programParts, d.totalKlien, 'klien') + '<p class="hint" style="margin-top:10px">Data klien besar (&gt;500): donut di atas memakai rekap program dari Laporan bulan berjalan. Rincian status per klien tersedia di menu Klien (pagination) dan Laporan &amp; Statistik.</p>' : emptyState('📊', 'Belum ada klien', 'Belum ada klien yang bisa Anda akses.'))
        : (statusParts.length ? donutSVG(statusParts, klien.length, 'klien') : emptyState('📊', 'Belum ada klien', 'Belum ada klien yang bisa Anda akses.'))}</div>
    <div class="card anim-in-3"><h3>Klien per Program</h3>${programParts.length ? barsHTML(programParts, Math.max(...programParts.map(p => p.value))) : emptyState('📈', 'Belum ada data program', 'Program klien akan muncul setelah ada registrasi.')}
    <p class="hint" style="margin-top:12px">PB/CB/CMB &amp; Asimilasi — UU 22/2022 • Pidana Pengawasan maks 36 bln &amp; Kerja Sosial 8–240 jam — KUHP UU 1/2023.</p></div>
  </div>

  <div class="grid-2">
    <div class="card anim-in-4"><div class="card-head"><h3>⚠ Litmas mendekati deadline (7 hari)</h3><span class="badge warn">${d.litmasDeadline.length}</span></div>
      ${d.litmasDeadline.length ? d.litmasDeadline.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.klien_nama)}</b> <span class="muted">• ${esc(x.no_permintaan || '')}</span><div class="meta">Deadline ${fmtTgl(x.deadline)} • ${esc(x.status)} • ${esc(x.pemohon || '-')}</div></div>${urgencyBadge(x.deadline)}</div>`).join('') : emptyState('✅', 'Tidak ada Litmas mendesak', 'Semua Litmas masih jauh dari deadline.')}</div>
    <div class="card anim-in-4"><div class="card-head"><h3>🗓 Jadwal hari ini</h3><span class="badge info">${d.jadwalHariIni.length}</span></div>
      ${d.jadwalHariIni.length ? d.jadwalHariIni.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.jenis)}</b> — ${esc(x.klien_nama)}<div class="meta">${esc(x.keterangan || 'Tanpa keterangan')}</div></div><span class="badge slate">${esc(x.status || 'Terjadwal')}</span></div>`).join('') : emptyState('🗓', 'Tidak ada jadwal hari ini', 'Tidak ada Wajib Lapor, Home Visit, atau Konseling yang terjadwal hari ini.')}</div>
  </div>

  <div class="card anim-in-5"><div class="card-head"><h3>📅 Agenda minggu ini</h3><button class="ghost sm" onclick="show('agenda')">Lihat Agenda Lengkap →</button></div>
    ${agendaItems.length ? agendaItems.slice(0, 5).map(a => `<div class="list-row clickable" onclick="agendaGo('${esc(a.ref_type)}', ${a.ref_id})"><div class="grow"><b>${esc(a.jenis)}</b> — ${esc(a.judul)}<div class="meta">${fmtTgl(a.tanggal)}${a.klien_nama ? ' • ' + esc(a.klien_nama) : ''}</div></div>${agendaUrgencyBadge(a.urgensi)}</div>`).join('') + (agendaItems.length > 5 ? `<p class="hint">+ ${agendaItems.length - 5} agenda lainnya minggu ini.</p>` : '') : emptyState('📅', 'Tidak ada agenda minggu ini', 'Tidak ada deadline Litmas, jadwal, sidang TPP, atau akhir bimbingan dalam 7 hari ke depan.')}</div>

  <div class="card anim-in-5"><div class="card-head"><h3>Klien mendekati akhir bimbingan (30 hari)</h3><span class="badge warn">${d.akhirBimbingan.length}</span></div>
    ${d.akhirBimbingan.length ? d.akhirBimbingan.map(x => `<div class="list-row"><div class="avatar sm ${avClass(x.nama)}">${initials(x.nama)}</div><div class="grow"><b>${esc(x.nama)}</b> <span class="muted">• ${esc(x.no_registrasi)}</span><div class="meta">${programLabel(x.jenis_program)} • Berakhir ${fmtTgl(x.tgl_akhir)}</div></div><button class="ghost sm" onclick="show('profil',${x.id})">Profil 360 →</button></div>`).join('') : emptyState('🎉', 'Tidak ada klien yang hampir selesai', 'Tidak ada klien yang masa bimbingannya berakhir dalam 30 hari.')}</div>`;
  animateCounters(v);
}

/* ---------- Klien & Registrasi (wizard) ---------- */
const KLIEN_FILTER = { q: '', status: '', program: '', kategori: '' };
let KLIEN_PAGE = 1; const KLIEN_LIMIT = 50; let KLIEN_TOTAL = 0; let KLIEN_ROWS = [];
const KLIEN_STATUSES = ['Registrasi', 'Litmas', 'Rekomendasi', 'Sidang TPP', 'Program Aktif', 'Pembimbingan', 'Selesai'];
let _klienSearchTimer = null;
function klienSearchInput(val) {
  KLIEN_FILTER.q = val;
  clearTimeout(_klienSearchTimer);
  _klienSearchTimer = setTimeout(() => { KLIEN_PAGE = 1; loadKlien(); }, 400);
}
function klienFilterChange(key, val) { KLIEN_FILTER[key] = val; KLIEN_PAGE = 1; loadKlien(); }
async function renderKlien(v) {
  KLIEN_PAGE = 1;
  const canReg = can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU']);
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Klien &amp; Registrasi</h2><p class="muted" style="margin:0">Pencarian &amp; filter dihitung server (pagination) — klik <b>Profil 360</b> untuk Litmas, jadwal, dokumen &amp; timeline.</p></div>
    <button class="ghost" onclick="show('klien')">↻ Muat ulang</button></div>
    <div class="toolbar">
      <div class="search"><input id="q" placeholder="Cari nama / no registrasi…" value="${esc(KLIEN_FILTER.q)}" oninput="klienSearchInput(this.value)"></div>
      <select onchange="klienFilterChange('status', this.value)"><option value="">Semua status</option>${KLIEN_STATUSES.map(s => `<option ${KLIEN_FILTER.status === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <select onchange="klienFilterChange('program', this.value)"><option value="">Semua program</option>${Object.keys(PROGRAM_LABEL).map(s => `<option value="${esc(s)}" ${KLIEN_FILTER.program === s ? 'selected' : ''}>${programLabel(s)}</option>`).join('')}</select>
      <select onchange="klienFilterChange('kategori', this.value)"><option value="">Dewasa &amp; Anak</option><option ${KLIEN_FILTER.kategori === 'Dewasa' ? 'selected' : ''}>Dewasa</option><option ${KLIEN_FILTER.kategori === 'Anak' ? 'selected' : ''}>Anak</option></select>
    </div>
    <div id="klienList"></div>
  </div>
  ${canReg ? `<div class="card anim-in-2">
    <div class="card-head"><div><h3>Impor Klien (CSV)</h3><p class="muted small" style="margin:0">Kolom wajib: <b>nama + kategori + jenis program</b>. Baris gagal dilewati dan dilaporkan di bawah; duplikat no_registrasi dilewati.</p></div>
    <a class="ghost sm" style="text-decoration:none" href="/api/import/template" download>⬇ Unduh Template CSV</a></div>
    <div class="form-grid"><div><label>File CSV</label><input type="file" id="csvFile" accept=".csv,text/csv"></div></div>
    <p><button class="primary" onclick="submitImportCSV()">⬆ Impor CSV</button></p>
    <div id="importResult"></div>
  </div>` : ''}
  ${canReg
    ? `<div class="card anim-in-2"><div class="card-head"><div><h3>Registrasi Klien Baru</h3><p class="muted small" style="margin:0">Wizard 5 langkah — data dikirim ke server hanya setelah Review, dengan validasi KUHP di setiap langkah.</p></div><span class="chip">Kasubsi Registrasi</span></div><div id="regMsg"></div><div id="wizardBox"></div></div>`
    : `<div class="card anim-in-2"><div class="notice" style="margin:0"><b>Registrasi dibuat oleh Kasubsi Registrasi.</b><br>Peran PK / Kasubsi Bimkemas / Bimker tidak membuat registrasi baru — registrasi dibuat Kasubsi Registrasi, lalu PK ditunjuk sebagai penanggung jawab klien.</div></div>`}`;
  loadKlien();
  if (canReg) renderWizard();
}
async function loadKlien() {
  const el = $('#klienList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat klien…</p>';
  const qs = new URLSearchParams({ page: String(KLIEN_PAGE), limit: String(KLIEN_LIMIT) });
  if (KLIEN_FILTER.q) qs.set('q', KLIEN_FILTER.q);
  if (KLIEN_FILTER.status) qs.set('status', KLIEN_FILTER.status);
  if (KLIEN_FILTER.program) qs.set('program', KLIEN_FILTER.program);
  if (KLIEN_FILTER.kategori) qs.set('kategori', KLIEN_FILTER.kategori);
  try {
    const d = await api('/api/klien?' + qs.toString());
    const pg = pagedRows(d);
    KLIEN_ROWS = pg.rows; KLIEN_TOTAL = pg.total; KLIEN_PAGE = pg.page; KLIEN = pg.rows;
    renderKlienTable(pg.totalPages);
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat klien: ${esc(e.message)}</div>`; }
}
function renderKlienTable(totalPages) {
  const el = $('#klienList'); if (!el) return;
  const list = KLIEN_ROWS;
  if (!list.length) { el.innerHTML = emptyState('🔍', 'Tidak ada klien yang cocok', 'Coba ubah kata kunci atau hapus filter status / program / kategori.'); return; }
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Kategori</th><th>Program</th><th>PK</th><th>Risiko</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map(k => `<tr>
    <td><div class="cell-name"><div class="avatar sm ${avClass(k.nama)}">${initials(k.nama)}</div><div><b>${esc(k.nama)}</b> ${k.is_contoh ? '<span class="badge violet">CONTOH</span>' : ''}<span>${esc(k.no_registrasi)}</span></div></div></td>
    <td>${esc(k.kategori)}</td><td>${programLabel(k.jenis_program)}</td><td>${esc(k.pk_nama || '-')}</td>
    <td>${risikoBadge(k.asesmen_risiko)}</td><td>${statusBadge(k.status)}</td>
    <td><button class="primary sm" onclick="show('profil',${k.id})">Profil 360 →</button></td></tr>`).join('')}
  </tbody></table></div>${pagerHTML(KLIEN_TOTAL, KLIEN_PAGE, totalPages || 1, KLIEN_LIMIT, 'klien')}`;
}
async function submitImportCSV() {
  const f = $('#csvFile');
  if (!f || !f.files.length) { toast('Pilih file CSV dulu.', 'err'); return; }
  const fd = new FormData(); fd.append('file', f.files[0]);
  const box = $('#importResult'); if (box) box.innerHTML = '<p class="muted">Mengimpor…</p>';
  try {
    const r = await fetch('/api/import/klien', { method: 'POST', body: fd });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(t.error || ('HTTP ' + r.status));
    const errs = t.errors || [];
    if (box) box.innerHTML = `<div class="ok">Impor selesai: <b>${t.imported}</b> klien berhasil diimpor, <b>${t.skipped}</b> baris dilewati.</div>`
      + (errs.length ? `<div class="table-wrap"><table><thead><tr><th>Baris</th><th>Alasan dilewati</th></tr></thead><tbody>${errs.map(e => `<tr><td>${esc(e.row)}</td><td>${esc(e.reason)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Tidak ada baris yang gagal.</p>');
    toast(`Impor selesai: ${t.imported} berhasil, ${t.skipped} dilewati.`);
    KLIEN_PAGE = 1; loadKlien();
  } catch (e) {
    if (box) box.innerHTML = '<div class="alert">' + esc(e.message) + '</div>';
    toast(e.message, 'err');
  }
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

/* ================= MONALISA v1.2 — modul baru ================= */
/* ---------- Helper umum v1.2 ---------- */
function pagedRows(d) {
  if (Array.isArray(d)) return { rows: d, total: d.length, page: 1, limit: Math.max(d.length, 1), totalPages: 1 };
  return { rows: d.rows || [], total: d.total || 0, page: d.page || 1, limit: d.limit || 50, totalPages: d.totalPages || 1 };
}
function pagerHTML(total, page, totalPages, limit, ns) {
  const from = total ? (page - 1) * limit + 1 : 0, to = Math.min(total, page * limit);
  return `<div class="pager"><span class="muted small">Menampilkan ${from}–${to} dari ${total}</span><div class="btn-row">
    <button class="ghost sm" ${page <= 1 ? 'disabled' : ''} onclick="gotoPage('${ns}', ${page - 1})">← Sebelumnya</button>
    <span class="small">Hal ${page} / ${totalPages}</span>
    <button class="ghost sm" ${page >= totalPages ? 'disabled' : ''} onclick="gotoPage('${ns}', ${page + 1})">Berikutnya →</button></div></div>`;
}
function gotoPage(ns, p) {
  if (p < 1) return;
  if (ns === 'klien') { KLIEN_PAGE = p; loadKlien(); }
  else if (ns === 'litmas') { LITMAS.page = p; loadLitmasList(); }
  else if (ns === 'sidang') { SIDANG.page = p; loadSidangList(); }
  else if (ns === 'pelanggaran') { PEL.page = p; loadPelanggaranList(); }
}
const _debTimers = {};
function debounced(key, fn, ms) { clearTimeout(_debTimers[key]); _debTimers[key] = setTimeout(fn, ms || 400); }
function todayISO(off) { const t = new Date(); t.setDate(t.getDate() + (off || 0)); return t.toISOString().slice(0, 10); }
function monthISO() { return new Date().toISOString().slice(0, 7); }
function klienPickerHTML(prefix, label) {
  return `<label>${label || 'Pilih klien'}</label>
  <div class="picker"><input id="${prefix}Q" placeholder="Ketik nama / no registrasi…" onkeydown="if(event.key==='Enter'){event.preventDefault();searchKlienPicker('${prefix}')}"><button type="button" class="ghost" onclick="searchKlienPicker('${prefix}')">🔍 Cari</button></div>
  <select id="${prefix}Sel" style="margin-top:8px"><option value="">— Cari klien dulu, lalu pilih dari daftar —</option></select>
  <p class="hint">Ketik nama atau no registrasi, tekan Cari, lalu pilih dari daftar (maks 10 hasil).</p>`;
}
async function searchKlienPicker(prefix) {
  const qEl = $('#' + prefix + 'Q'), sel = $('#' + prefix + 'Sel');
  const q = qEl ? qEl.value.trim() : '';
  if (!q) { toast('Ketik nama atau no registrasi klien dulu.', 'err'); return; }
  try {
    const d = await api('/api/klien?q=' + encodeURIComponent(q) + '&limit=10');
    const rows = pagedRows(d).rows;
    if (!rows.length) { sel.innerHTML = '<option value="">— Tidak ditemukan —</option>'; toast('Klien tidak ditemukan.', 'err'); return; }
    sel.innerHTML = rows.map(k => `<option value="${k.id}">${esc(k.nama)} — ${esc(k.no_registrasi)}</option>`).join('');
  } catch (e) { toast(e.message, 'err'); }
}
function pickedKlien(prefix) { const s = $('#' + prefix + 'Sel'); return s ? s.value : ''; }
function tingkatBadge(t) {
  if (!t) return '<span class="badge slate">Tingkat —</span>';
  return t === 'Berat' ? '<span class="badge danger">Berat</span>'
    : t === 'Sedang' ? '<span class="badge warn">Sedang</span>'
    : '<span class="badge">Ringan</span>';
}
function keputusanBadge(k) {
  const m = { 'Disetujui': '', 'Ditolak': 'danger', 'Ditunda': 'warn', 'Perlu Perbaikan': 'warn', 'Diajukan': 'info' };
  return `<span class="badge ${m[k] || 'slate'}">${esc(k || '-')}</span>`;
}
function usulanBadge(s) {
  return s === 'Disetujui' ? '<span class="badge">Disetujui</span>'
    : s === 'Ditolak' ? '<span class="badge danger">Ditolak</span>'
    : '<span class="badge info">Diajukan</span>';
}
function agendaUrgencyBadge(u) {
  if (u === 'Lewat') return '<span class="badge danger">Lewat</span>';
  if (u === 'Hari ini') return '<span class="badge danger">Hari ini</span>';
  if (u === 'Segera') return '<span class="badge warn">Segera</span>';
  return '<span class="badge">Normal</span>';
}
const LITMAS_STEPS = ['Permintaan Masuk', 'Ditugaskan ke PK', 'Penelitian Berjalan', 'Laporan Selesai', 'Rekomendasi', 'Sidang TPP'];
function litmasStep(l) {
  if (l.status === 'Selesai') return l.rekomendasi ? 4 : 3;
  if (l.status === 'Diproses') return l.pk_id ? 2 : 1;
  return 0;
}
function litmasMiniStepper(l) {
  const cur = litmasStep(l);
  return `<div class="mini-steps">${LITMAS_STEPS.map((s, i) => `<div class="mini-step ${i < cur ? 'done' : i === cur ? 'active' : ''}"><div class="mini-dot">${i < cur ? '✓' : i + 1}</div><div class="mini-label">${s}</div></div>`).join('')}</div>`;
}
function agendaGo(refType, refId) {
  if (!refId) return;
  if (refType === 'klien') show('profil', refId);
  else if (refType === 'sidang') show('sidang', refId);
  else if (refType === 'litmas') openLitmasDetail(refId);
  else if (refType === 'jadwal') show('pembimbingan');
}

/* ---------- 1. Litmas ---------- */
const LITMAS = { page: 1, limit: 20, q: '', status: '', pk_id: '' };
let LITMAS_ROWS = [];
async function renderLitmas(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Litmas — Penelitian Kemasyarakatan</h2><p class="muted" style="margin:0">Daftar semua Litmas dengan pagination server. Klik nomor permintaan untuk melihat alur &amp; detail.</p></div>
    <div class="btn-row"><button class="ghost" onclick="window.print()">🖨 Cetak</button><button class="gold" onclick="openLitmasAddModal()">+ Tambah Litmas</button></div></div>
    <div class="toolbar">
      <div class="search"><input id="litQ" placeholder="Cari nama klien / no registrasi / no permintaan…" value="${esc(LITMAS.q)}" oninput="LITMAS.q=this.value; debounced('litmas', ()=>{LITMAS.page=1; loadLitmasList();})"></div>
      <select onchange="LITMAS.status=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Semua status</option>${['Masuk', 'Diproses', 'Selesai'].map(s => `<option ${LITMAS.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select onchange="LITMAS.pk_id=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(LITMAS.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
    </div>
    <div id="litmasList"></div>
  </div>
  <div class="print-only" id="litmasPrint"></div>`;
  loadLitmasList();
}
async function loadLitmasList() {
  const el = $('#litmasList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat Litmas…</p>';
  const qs = new URLSearchParams({ page: String(LITMAS.page), limit: String(LITMAS.limit) });
  if (LITMAS.q) qs.set('q', LITMAS.q);
  if (LITMAS.status) qs.set('status', LITMAS.status);
  if (LITMAS.pk_id) qs.set('pk_id', LITMAS.pk_id);
  try {
    const d = await api('/api/litmas?' + qs.toString());
    const pg = pagedRows(d);
    LITMAS_ROWS = pg.rows; LITMAS.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('📄', 'Tidak ada Litmas yang cocok', 'Coba ubah kata kunci atau hapus filter status / PK.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>No Permintaan</th><th>Klien</th><th>Pemohon</th><th>Deadline</th><th>PK</th><th>Status</th><th>Rekomendasi</th><th></th></tr></thead><tbody>
    ${pg.rows.map(l => `<tr>
      <td><button class="linklike" onclick="openLitmasDetail(${l.id})">${esc(l.no_permintaan || '-')}</button></td>
      <td><button class="linklike" onclick="show('profil',${l.klien_id})">${esc(l.klien_nama || '-')}</button><br><span class="muted small">${esc(l.no_registrasi || '')}</span></td>
      <td>${esc(l.pemohon || '-')}</td>
      <td>${fmtTgl(l.deadline)}<br>${urgencyBadge(l.deadline)}</td>
      <td>${esc(l.pk_nama || '-')}</td>
      <td><span class="badge ${l.status === 'Selesai' ? '' : l.status === 'Diproses' ? 'info' : 'warn'}">${esc(l.status)}</span></td>
      <td class="small">${esc(l.rekomendasi || '—')}</td>
      <td><button class="ghost sm" onclick="openLitmasEditModal(${l.id})">Perbarui</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'litmas')}`;
    const pr = $('#litmasPrint');
    if (pr) pr.innerHTML = `<h2>Laporan Litmas — Bapas Kelas I Jakarta Barat</h2><p class="muted">Dicetak ${new Date().toLocaleDateString('id-ID')} • Halaman ${pg.page} dari ${pg.totalPages} • Total ${pg.total} Litmas</p>
    <table class="print-table"><thead><tr><th>No Permintaan</th><th>Klien</th><th>Pemohon</th><th>Deadline</th><th>Rekomendasi</th></tr></thead><tbody>
    ${pg.rows.map(l => `<tr><td>${esc(l.no_permintaan || '-')}</td><td>${esc(l.klien_nama || '-')}</td><td>${esc(l.pemohon || '-')}</td><td>${fmtTgl(l.deadline)}</td><td>${esc(l.rekomendasi || '—')}</td></tr>`).join('')}
    </tbody></table>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat Litmas: ${esc(e.message)}</div>`; }
}
async function openLitmasDetail(id) {
  try {
    const l = await api('/api/litmas/' + id);
    openModal('Litmas ' + (l.no_permintaan || '#' + l.id),
      `<div class="section-label" style="margin-top:0">Alur Litmas</div>${litmasMiniStepper(l)}
      <dl class="kv" style="margin-top:14px">
        <dt>Klien</dt><dd><b>${esc(l.klien_nama)}</b> (${esc(l.no_registrasi || '-')})</dd>
        <dt>Pemohon</dt><dd>${esc(l.pemohon || '-')}</dd>
        <dt>Tanggal permintaan</dt><dd>${fmtTgl(l.tgl_permintaan)}</dd>
        <dt>Deadline</dt><dd>${fmtTgl(l.deadline)} ${urgencyBadge(l.deadline)}</dd>
        <dt>PK</dt><dd>${esc(l.pk_nama || '-')}</dd>
        <dt>Jalur KUHAP</dt><dd>${esc(l.jalur_kuhap || '-')}</dd>
        <dt>Pasal 54</dt><dd>${esc(l.pasal54 || '-')}</dd>
        <dt>Status</dt><dd>${esc(l.status)}</dd>
        <dt>Rekomendasi</dt><dd>${esc(l.rekomendasi || '—')}</dd></dl>
      <p class="hint">Tahap ditentukan dari status Litmas dan rekomendasi: Masuk → Ditugaskan ke PK → Penelitian Berjalan → Laporan Selesai → Rekomendasi → Sidang TPP.</p>`,
      `<button class="ghost" onclick="closeModal()">Tutup</button><button class="ghost" onclick="closeModal(); show('profil',${l.klien_id})">Profil Klien →</button><button class="primary" onclick="closeModal(); openLitmasEditModal(${l.id})">Perbarui Litmas</button>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function openLitmasEditModal(id) {
  try {
    const l = await api('/api/litmas/' + id);
    openModal('Perbarui Litmas — ' + (l.no_permintaan || '#' + l.id),
      `<form id="litEditForm" onsubmit="event.preventDefault(); submitLitmasEdit(${l.id})">
        <p class="muted small">Klien: <b>${esc(l.klien_nama)}</b> • Pemohon: ${esc(l.pemohon || '-')}</p>
        <label>PK penanggung jawab</label><select id="mLitEditPk">${opt(PKLIST, l.pk_id, 'nama')}</select>
        <label>Deadline <span class="req">*</span></label><input id="mLitEditDeadline" type="date" value="${esc(l.deadline || '')}" required>
        <label>Status Litmas</label><select id="mLitEditStatus">${['Masuk', 'Diproses', 'Selesai'].map(s => `<option ${l.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <label>Rekomendasi PK</label><textarea id="mLitEditRekom" rows="3" placeholder="cth: Layak menjalani Pidana Kerja Sosial 120 jam">${esc(l.rekomendasi || '')}</textarea>
        <p class="hint">Penugasan PK dan perubahan deadline dicatat di timeline klien.</p>
      </form>`,
      `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('litEditForm').requestSubmit()">Simpan Perubahan</button>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function submitLitmasEdit(id) {
  const body = { pk_id: $('#mLitEditPk').value || null, deadline: $('#mLitEditDeadline').value || null, status: $('#mLitEditStatus').value, rekomendasi: $('#mLitEditRekom').value.trim() };
  if (!body.deadline) { toast('Deadline wajib diisi.', 'err'); return; }
  try {
    await api('/api/litmas/' + id, { method: 'PUT', body: JSON.stringify(body) });
    closeModal(); toast('Litmas diperbarui.');
    if (CUR_VIEW === 'litmas') loadLitmasList();
    else if (CUR_KLIEN) await profil(CUR_KLIEN.id);
  } catch (e) { toast(e.message, 'err'); }
}
function openLitmasAddModal() {
  const today = todayISO(0);
  openModal('Tambah Litmas',
    `<form id="litAddForm" onsubmit="event.preventDefault(); submitLitmasAdd()">
      ${klienPickerHTML('litAdd', 'Klien <span class="req">*</span>')}
      <label>No permintaan Litmas <span class="req">*</span></label><input id="mLitAddNo" placeholder="cth: LIT-2026-010" required>
      <label>Pemohon <span class="req">*</span></label><input id="mLitAddPemohon" placeholder="cth: PN Jakarta Barat" required>
      <div class="form-grid">
        <div><label>Tanggal permintaan</label><input id="mLitAddTgl" type="date" value="${today}"></div>
        <div><label>Deadline <span class="req">*</span></label><input id="mLitAddDeadline" type="date" required></div>
      </div>
      <label>Jalur KUHAP (UU 20/2025)</label><select id="mLitAddJalur">${JALUR_KUHAP.map(j => `<option>${j}</option>`).join('')}</select>
      <label>Pertimbangan Pasal 54 KUHAP</label><textarea id="mLitAddPasal54" rows="2" placeholder="Pertimbangan latar keluarga, penyesalan, kerja sama klien…"></textarea>
      <label>Rekomendasi PK</label><textarea id="mLitAddRekom" rows="2" placeholder="cth: Layak menjalani Pidana Kerja Sosial 120 jam"></textarea>
      <label>Status Litmas</label><select id="mLitAddStatus">${['Masuk', 'Diproses', 'Selesai'].map(s => `<option>${s}</option>`).join('')}</select>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('litAddForm').requestSubmit()">Simpan Litmas</button>`);
}
async function submitLitmasAdd() {
  const kid = pickedKlien('litAdd');
  const body = {
    klien_id: kid ? Number(kid) : null,
    no_permintaan: $('#mLitAddNo').value.trim(), pemohon: $('#mLitAddPemohon').value.trim(),
    tgl_permintaan: $('#mLitAddTgl').value || null, deadline: $('#mLitAddDeadline').value || null,
    jalur_kuhap: $('#mLitAddJalur').value, pasal54: $('#mLitAddPasal54').value.trim(),
    rekomendasi: $('#mLitAddRekom').value.trim(), status: $('#mLitAddStatus').value,
  };
  if (!body.klien_id) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  if (!body.no_permintaan || !body.pemohon || !body.deadline) { toast('No permintaan, pemohon, dan deadline wajib diisi.', 'err'); return; }
  try {
    await api('/api/litmas', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Litmas berhasil ditambahkan.');
    LITMAS.page = 1; loadLitmasList();
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- 2. Sidang TPP ---------- */
const SIDANG = { page: 1, limit: 20, q: '', status: '' };
let SIDANG_ROWS = [], SIDANG_CUR = null;
const SIDANG_STATUSES = ['Terjadwal', 'Berlangsung', 'Selesai', 'Ditunda'];
async function renderSidang(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Sidang TPP — Tim Pengamat Pemasyarakatan</h2><p class="muted" style="margin:0">Keputusan Sidang TPP diputuskan oleh pejabat berwenang dalam sidang; MONALISA hanya mencatat keputusan dan menindaklanjutinya secara administratif.</p></div>
    ${can(['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU']) ? '<button class="gold" onclick="openSidangModal()">+ Buat Sidang</button>' : ''}</div>
    <div class="toolbar">
      <div class="search"><input id="sdQ" placeholder="Cari no sidang / ketua / tempat…" value="${esc(SIDANG.q)}" oninput="SIDANG.q=this.value; debounced('sidang', ()=>{SIDANG.page=1; loadSidangList();})"></div>
      <select onchange="SIDANG.status=this.value; SIDANG.page=1; loadSidangList()"><option value="">Semua status</option>${SIDANG_STATUSES.map(s => `<option ${SIDANG.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    </div>
    <div id="sidangList"></div>
  </div>`;
  loadSidangList();
}
async function loadSidangList() {
  const el = $('#sidangList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat sidang…</p>';
  const qs = new URLSearchParams({ page: String(SIDANG.page), limit: String(SIDANG.limit) });
  if (SIDANG.q) qs.set('q', SIDANG.q);
  if (SIDANG.status) qs.set('status', SIDANG.status);
  try {
    const d = await api('/api/sidang?' + qs.toString());
    const pg = pagedRows(d);
    SIDANG_ROWS = pg.rows; SIDANG.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('⚖️', 'Belum ada sidang', 'Buat sidang TPP baru, lalu ajukan klien yang Litmas-nya sudah Selesai.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>No Sidang</th><th>Tanggal</th><th>Tempat</th><th>Ketua</th><th>Status</th><th>Peserta</th><th></th></tr></thead><tbody>
    ${pg.rows.map(s => `<tr class="clickable" onclick="show('sidang', ${s.id})">
      <td><b>${esc(s.no_sidang || '-')}</b></td><td>${fmtTgl(s.tanggal)}</td><td>${esc(s.tempat || '-')}</td><td>${esc(s.ketua || '-')}</td>
      <td><span class="badge ${s.status === 'Selesai' ? '' : s.status === 'Berlangsung' ? 'info' : 'gold'}">${esc(s.status)}</span></td>
      <td>${s.jumlah_peserta || 0} klien</td><td><button class="primary sm" onclick="event.stopPropagation(); show('sidang', ${s.id})">Detail →</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'sidang')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat sidang: ${esc(e.message)}</div>`; }
}
function openSidangModal() {
  openModal('Buat Sidang TPP',
    `<form id="sidangForm" onsubmit="event.preventDefault(); submitSidang()">
      <label>No sidang (kosong = dibuat otomatis)</label><input id="mSdNo" placeholder="cth: TPP-2026-012">
      <label>Tanggal sidang <span class="req">*</span></label><input id="mSdTgl" type="date" value="${todayISO(0)}" required>
      <label>Tempat</label><input id="mSdTempat" placeholder="cth: Bapas Jakarta Barat">
      <label>Ketua sidang</label><input id="mSdKetua" placeholder="cth: Kepala Bapas">
      <label>Peserta sidang</label><textarea id="mSdPeserta" rows="2" placeholder="cth: Kasi BKD, Kasubsi Bimkemas, PK"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('sidangForm').requestSubmit()">Simpan Sidang</button>`);
}
async function submitSidang() {
  const body = { no_sidang: $('#mSdNo').value.trim() || undefined, tanggal: $('#mSdTgl').value, tempat: $('#mSdTempat').value.trim(), ketua: $('#mSdKetua').value.trim(), peserta: $('#mSdPeserta').value.trim() };
  if (!body.tanggal) { toast('Tanggal sidang wajib diisi.', 'err'); return; }
  try {
    const d = await api('/api/sidang', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Sidang TPP dibuat.');
    show('sidang', d.id);
  } catch (e) { toast(e.message, 'err'); }
}
async function renderSidangDetail(v, id) {
  v.innerHTML = skeleton(3);
  let s;
  try { s = await api('/api/sidang/' + id); SIDANG_CUR = s; }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat sidang: ${esc(e.message)}</div><p><button class="ghost" onclick="show('sidang')">← Kembali ke daftar sidang</button></p>`; return; }
  setPage('Sidang TPP — ' + (s.no_sidang || '#' + s.id), 'Detail sidang, peserta, keputusan & berita acara');
  v.innerHTML = `
  <div class="card anim-in-1">
    <button class="ghost sm noprint" onclick="show('sidang')">← Kembali ke daftar sidang</button>
    <div class="notice" style="margin-top:12px"><b>Keputusan Sidang TPP diputuskan oleh pejabat berwenang dalam sidang;</b> MONALISA hanya mencatat keputusan dan menindaklanjutinya secara administratif.</div>
    <dl class="kv" style="margin-top:14px">
      <dt>No sidang</dt><dd><b>${esc(s.no_sidang || '-')}</b></dd>
      <dt>Tanggal</dt><dd>${fmtTgl(s.tanggal)}</dd>
      <dt>Tempat</dt><dd>${esc(s.tempat || '-')}</dd>
      <dt>Ketua</dt><dd>${esc(s.ketua || '-')}</dd>
      <dt>Peserta</dt><dd>${esc(s.peserta || '-')}</dd>
      <dt>Status</dt><dd><span class="badge ${s.status === 'Selesai' ? '' : s.status === 'Berlangsung' ? 'info' : 'gold'}">${esc(s.status)}</span></dd></dl>
    <div class="btn-row noprint" style="margin-top:12px">
      <label style="margin:0">Ubah status sidang:</label>
      <select id="sdStatus" style="width:auto;min-width:170px">${SIDANG_STATUSES.map(x => `<option ${s.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <button class="ghost" onclick="saveSidangStatus(${s.id})">Simpan Status</button>
    </div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Klien yang diajukan (${(s.items || []).length})</h3>
    <button class="primary sm" onclick="openAjukanKlienModal(${s.id})">+ Ajukan Klien (Litmas Selesai)</button></div>
    ${(s.items || []).length ? `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>No Permintaan Litmas</th><th>Keputusan</th><th>Tindak Lanjut</th><th>Catatan Keputusan</th><th></th></tr></thead><tbody>
    ${s.items.map(it => `<tr>
      <td><button class="linklike" onclick="show('profil',${it.klien_id})">${esc(it.klien_nama)}</button></td>
      <td>${esc(it.litmas_no || it.no_permintaan || '-')}</td>
      <td>${keputusanBadge(it.keputusan)}</td>
      <td>${esc(it.tindak_lanjut || '—')}</td>
      <td class="small">${esc(it.catatan_keputusan || '—')}</td>
      <td><button class="ghost sm" onclick="openKeputusanModal(${s.id}, ${it.id})">Ubah Keputusan</button></td></tr>`).join('')}
    </tbody></table></div>` : emptyState('👥', 'Belum ada klien diajukan', 'Ajukan klien yang Litmas-nya sudah berstatus Selesai. Setelah diajukan, status klien menjadi "Sidang TPP".')}
  </div>
  <div class="card anim-in-3">
    <h3>Berita Acara Sidang</h3>
    <textarea id="sdBA" rows="5" placeholder="Ringkasan jalannya sidang, daftar hadir, dan keputusan yang diambil…">${esc(s.berita_acara || '')}</textarea>
    <p><button class="primary" onclick="saveBeritaAcara(${s.id})">Simpan Berita Acara</button></p>
  </div>`;
}
async function saveSidangStatus(id) {
  try { await api('/api/sidang/' + id, { method: 'PUT', body: JSON.stringify({ status: $('#sdStatus').value }) }); toast('Status sidang diperbarui.'); await renderSidangDetail($('#appView'), id); }
  catch (e) { toast(e.message, 'err'); }
}
async function saveBeritaAcara(id) {
  try { await api('/api/sidang/' + id, { method: 'PUT', body: JSON.stringify({ berita_acara: $('#sdBA').value }) }); toast('Berita acara tersimpan.'); }
  catch (e) { toast(e.message, 'err'); }
}
function openAjukanKlienModal(sidangId) {
  openModal('Ajukan Klien ke Sidang TPP',
    `<form id="ajukanForm" onsubmit="event.preventDefault(); submitAjukanKlien(${sidangId})">
      <p class="muted small">Hanya Litmas berstatus <b>Selesai</b> yang bisa diajukan. Cari berdasarkan nama klien / no permintaan.</p>
      <label>Cari Litmas Selesai</label>
      <div class="picker"><input id="ajkQ" placeholder="Ketik nama klien / no permintaan…" onkeydown="if(event.key==='Enter'){event.preventDefault();searchLitmasSelesai('ajk')}"><button type="button" class="ghost" onclick="searchLitmasSelesai('ajk')">🔍 Cari</button></div>
      <select id="ajkSel" style="margin-top:8px"><option value="">— Cari Litmas Selesai dulu, lalu pilih —</option></select>
      <p class="hint">Setelah diajukan, status klien berubah menjadi "Sidang TPP". Litmas yang sudah diajukan ke sidang aktif tidak bisa diajukan lagi.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('ajukanForm').requestSubmit()">Ajukan ke Sidang</button>`);
}
async function searchLitmasSelesai(prefix) {
  const qEl = $('#' + prefix + 'Q'), sel = $('#' + prefix + 'Sel');
  const q = qEl ? qEl.value.trim() : '';
  try {
    const qs = new URLSearchParams({ status: 'Selesai', limit: '10' });
    if (q) qs.set('q', q);
    const d = await api('/api/litmas?' + qs.toString());
    const rows = pagedRows(d).rows;
    if (!rows.length) { sel.innerHTML = '<option value="">— Tidak ada Litmas Selesai yang cocok —</option>'; toast('Tidak ada Litmas Selesai yang cocok.', 'err'); return; }
    sel.innerHTML = rows.map(l => `<option value="${l.id}">${esc(l.klien_nama || '')} — ${esc(l.no_permintaan || '')} (${esc(l.pemohon || '-')})</option>`).join('');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitAjukanKlien(sidangId) {
  const litmasId = $('#ajkSel').value;
  if (!litmasId) { toast('Pilih Litmas Selesai dulu (Cari → pilih dari daftar).', 'err'); return; }
  try {
    await api('/api/sidang/' + sidangId + '/klien', { method: 'POST', body: JSON.stringify({ litmas_id: Number(litmasId) }) });
    closeModal(); toast('Klien diajukan ke Sidang TPP. Status klien menjadi Sidang TPP.');
    await renderSidangDetail($('#appView'), sidangId);
  } catch (e) { toast(e.message, 'err'); }
}
function openKeputusanModal(sidangId, skId) {
  const it = (SIDANG_CUR && SIDANG_CUR.items || []).find(x => x.id === skId);
  if (!it) { toast('Peserta sidang tidak ditemukan.', 'err'); return; }
  openModal('Keputusan — ' + (it.klien_nama || ''),
    `<form id="kepForm" onsubmit="event.preventDefault(); submitKeputusan(${sidangId}, ${skId})">
      <p class="muted small">Keputusan dicatat sesuai hasil sidang. Bila keputusan <b>Disetujui</b> dengan tindak lanjut <b>Program Aktif</b>, status klien menjadi "Program Aktif".</p>
      <label>Keputusan <span class="req">*</span></label><select id="mKepKeputusan">${['Diajukan', 'Disetujui', 'Ditolak', 'Ditunda', 'Perlu Perbaikan'].map(k => `<option ${it.keputusan === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
      <label>Tindak lanjut</label><select id="mKepTindak"><option value="">— Pilih —</option>${['Program Aktif', 'Kembali ke PK'].map(t => `<option ${it.tindak_lanjut === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label>Catatan keputusan</label><textarea id="mKepCatatan" rows="3" placeholder="Alasan / pertimbangan sidang…">${esc(it.catatan_keputusan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('kepForm').requestSubmit()">Simpan Keputusan</button>`);
}
async function submitKeputusan(sidangId, skId) {
  const body = { keputusan: $('#mKepKeputusan').value, tindak_lanjut: $('#mKepTindak').value || null, catatan_keputusan: $('#mKepCatatan').value.trim() };
  try {
    await api('/api/sidang-klien/' + skId, { method: 'PUT', body: JSON.stringify(body) });
    closeModal(); toast('Keputusan sidang tersimpan.');
    await renderSidangDetail($('#appView'), sidangId);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- 3. Bimbingan Kerja ---------- */
const BIMKER = { klienId: '', progStatus: '', penStatus: '' };
let BIMKER_PROG_ROWS = [], BIMKER_PEN_ROWS = [];
async function renderBimker(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Bimbingan Kerja</h2><p class="muted" style="margin:0">Asesmen kemandirian, program pelatihan/keterampilan, penempatan kerja/usaha, dan rekap per mitra.</p></div>
    <button class="gold" onclick="openAsesmenModal()">+ Asesmen Kemandirian</button></div>
    <div class="section-label" style="margin-top:0">Asesmen kemandirian klien</div>
    ${klienPickerHTML('bkAs', 'Lihat asesmen klien')}
    <p><button class="ghost" onclick="BIMKER.klienId=pickedKlien('bkAs'); loadBimkerAsesmen()">Tampilkan Asesmen</button>
    <button class="ghost" onclick="BIMKER.klienId=''; loadBimkerAsesmen()">Tampilkan asesmen terbaru (semua klien)</button></p>
    <div id="bimAsesmen"></div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Program Pelatihan / Keterampilan</h3><button class="primary sm" onclick="openProgramKerjaModal()">+ Tambah Program</button></div>
    <div class="toolbar"><select onchange="BIMKER.progStatus=this.value; loadBimkerProgram()"><option value="">Semua status</option>${['Berjalan', 'Selesai', 'Berhenti'].map(s => `<option ${BIMKER.progStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div id="bimProgram"></div>
  </div>
  <div class="card anim-in-3">
    <div class="card-head"><h3>Penempatan Kerja / Usaha</h3><button class="primary sm" onclick="openPenempatanModal()">+ Tambah Penempatan</button></div>
    <div class="toolbar"><select onchange="BIMKER.penStatus=this.value; loadBimkerPenempatan()"><option value="">Semua status</option>${['Aktif', 'Selesai', 'Berhenti'].map(s => `<option ${BIMKER.penStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div id="bimPenempatan"></div>
  </div>
  <div class="card anim-in-4"><div class="card-head"><h3>Rekap per Mitra</h3><span class="chip">Program • Penempatan • Kerja Sosial</span></div><div id="bimRekap"></div></div>`;
  loadBimkerAsesmen(); loadBimkerProgram(); loadBimkerPenempatan(); loadBimkerRekap();
}
async function loadBimkerAsesmen() {
  const el = $('#bimAsesmen'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat asesmen…</p>';
  try {
    const d = await api('/api/asesmen-kerja' + (BIMKER.klienId ? '?klien_id=' + BIMKER.klienId : ''));
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = emptyState('🧰', 'Belum ada asesmen kerja', 'Buat asesmen kemandirian untuk melihat keterampilan, minat, dan tingkat kemandirian klien.'); return; }
    el.innerHTML = rows.slice(0, 10).map(a => `<div class="list-row"><div class="avatar sm ${avClass(a.klien_nama)}">${initials(a.klien_nama)}</div><div class="grow"><b>${esc(a.klien_nama)}</b> — ${fmtTgl(a.tanggal)}<div class="meta">Keterampilan: ${esc(a.keterampilan || '-')} • Minat: ${esc(a.minat || '-')}</div>${a.catatan ? `<div class="meta">${esc(a.catatan)}</div>` : ''}</div><span class="badge ${a.tingkat_kemandirian === 'Mandiri' ? '' : a.tingkat_kemandirian === 'Cukup Mandiri' ? 'info' : 'warn'}">${esc(a.tingkat_kemandirian || '—')}</span></div>`).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat asesmen: ${esc(e.message)}</div>`; }
}
function openAsesmenModal() {
  openModal('Asesmen Kemandirian Kerja',
    `<form id="asesmenForm" onsubmit="event.preventDefault(); submitAsesmen()">
      ${klienPickerHTML('bkAsNew', 'Klien <span class="req">*</span>')}
      <label>Tanggal asesmen <span class="req">*</span></label><input id="mAsTgl" type="date" value="${todayISO(0)}" required>
      <label>Tingkat kemandirian</label><select id="mAsTingkat"><option>Belum Mandiri</option><option>Cukup Mandiri</option><option>Mandiri</option></select>
      <label>Keterampilan</label><input id="mAsKet" placeholder="cth: Barista dasar, las, menjahit">
      <label>Minat</label><input id="mAsMinat" placeholder="cth: Kuliner, otomotif">
      <label>Catatan</label><textarea id="mAsCatatan" rows="2"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('asesmenForm').requestSubmit()">Simpan Asesmen</button>`);
}
async function submitAsesmen() {
  const kid = pickedKlien('bkAsNew');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), tanggal: $('#mAsTgl').value, tingkat_kemandirian: $('#mAsTingkat').value, keterampilan: $('#mAsKet').value.trim(), minat: $('#mAsMinat').value.trim(), catatan: $('#mAsCatatan').value.trim() };
  if (!body.tanggal) { toast('Tanggal asesmen wajib diisi.', 'err'); return; }
  try { await api('/api/asesmen-kerja', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Asesmen kerja tersimpan.'); BIMKER.klienId = String(kid); loadBimkerAsesmen(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadBimkerProgram() {
  const el = $('#bimProgram'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat program…</p>';
  try {
    const d = await api('/api/program-kerja' + (BIMKER.progStatus ? '?status=' + encodeURIComponent(BIMKER.progStatus) : ''));
    const rows = Array.isArray(d) ? d : [];
    BIMKER_PROG_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('🎓', 'Belum ada program kerja', 'Tambah program pelatihan atau keterampilan untuk klien.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Program</th><th>Klien</th><th>Mitra</th><th>Jenis</th><th>Periode</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map(p => `<tr><td><b>${esc(p.nama_program)}</b><br><span class="muted small">Penyelenggara: ${esc(p.penyelenggara || '-')}</span></td>
      <td><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama || '-')}</button></td>
      <td>${esc(p.mitra_nama || '-')}</td><td>${esc(p.jenis || '-')}</td>
      <td>${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_selesai)}</td>
      <td><span class="badge ${p.status === 'Berjalan' ? '' : p.status === 'Selesai' ? 'info' : 'slate'}">${esc(p.status)}</span></td>
      <td><button class="ghost sm" onclick="openProgramKerjaEditModal(${p.id})">Ubah Status</button></td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat program: ${esc(e.message)}</div>`; }
}
function openProgramKerjaModal() {
  openModal('Tambah Program Kerja',
    `<form id="progForm" onsubmit="event.preventDefault(); submitProgramKerja()">
      ${klienPickerHTML('bkPr', 'Klien <span class="req">*</span>')}
      <label>Nama program <span class="req">*</span></label><input id="mPrNama" placeholder="cth: Pelatihan Barista" required>
      <div class="form-grid">
        <div><label>Mitra</label><select id="mPrMitra">${opt(REFS.mitra)}</select></div>
        <div><label>Jenis</label><input id="mPrJenis" placeholder="cth: Pelatihan Kerja"></div>
        <div><label>Penyelenggara</label><input id="mPrPenyelenggara" placeholder="cth: BLK Jakarta Barat"></div>
        <div><label>Tanggal mulai</label><input id="mPrMulai" type="date"></div>
        <div><label>Tanggal selesai</label><input id="mPrSelesai" type="date"></div>
      </div>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('progForm').requestSubmit()">Simpan Program</button>`);
}
async function submitProgramKerja() {
  const kid = pickedKlien('bkPr');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), nama_program: $('#mPrNama').value.trim(), mitra_id: $('#mPrMitra').value || null, jenis: $('#mPrJenis').value.trim(), penyelenggara: $('#mPrPenyelenggara').value.trim(), tgl_mulai: $('#mPrMulai').value || null, tgl_selesai: $('#mPrSelesai').value || null };
  if (!body.nama_program) { toast('Nama program wajib diisi.', 'err'); return; }
  try { await api('/api/program-kerja', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Program kerja ditambahkan.'); loadBimkerProgram(); }
  catch (e) { toast(e.message, 'err'); }
}
function openProgramKerjaEditModal(id) {
  const p = BIMKER_PROG_ROWS.find(x => x.id === id);
  if (!p) { toast('Program tidak ditemukan.', 'err'); return; }
  openModal('Ubah Status Program — ' + p.nama_program,
    `<form id="progEditForm" onsubmit="event.preventDefault(); submitProgramKerjaEdit(${p.id})">
      <p class="muted small">Klien: <b>${esc(p.klien_nama || '-')}</b></p>
      <label>Status</label><select id="mPrEditStatus">${['Berjalan', 'Selesai', 'Berhenti'].map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label>Tanggal mulai</label><input id="mPrEditMulai" type="date" value="${esc(p.tgl_mulai || '')}">
      <label>Tanggal selesai</label><input id="mPrEditSelesai" type="date" value="${esc(p.tgl_selesai || '')}">
      <label>Penyelenggara</label><input id="mPrEditPenyelenggara" value="${esc(p.penyelenggara || '')}">
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('progEditForm').requestSubmit()">Simpan</button>`);
}
async function submitProgramKerjaEdit(id) {
  const body = { status: $('#mPrEditStatus').value, tgl_mulai: $('#mPrEditMulai').value || null, tgl_selesai: $('#mPrEditSelesai').value || null, penyelenggara: $('#mPrEditPenyelenggara').value.trim() };
  try { await api('/api/program-kerja/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Program kerja diperbarui.'); loadBimkerProgram(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadBimkerPenempatan() {
  const el = $('#bimPenempatan'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat penempatan…</p>';
  try {
    const d = await api('/api/penempatan' + (BIMKER.penStatus ? '?status=' + encodeURIComponent(BIMKER.penStatus) : ''));
    const rows = Array.isArray(d) ? d : [];
    BIMKER_PEN_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('💼', 'Belum ada penempatan', 'Tambah penempatan kerja atau usaha mandiri untuk klien.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Posisi</th><th>Klien</th><th>Mitra</th><th>Jenis</th><th>Mulai</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map(p => `<tr><td><b>${esc(p.posisi)}</b>${p.catatan ? `<br><span class="muted small">${esc(p.catatan)}</span>` : ''}</td>
      <td><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama || '-')}</button></td>
      <td>${esc(p.mitra_nama || '-')}</td><td>${esc(p.jenis || '-')}</td><td>${fmtTgl(p.tgl_mulai)}</td>
      <td><span class="badge ${p.status === 'Aktif' ? '' : p.status === 'Selesai' ? 'info' : 'slate'}">${esc(p.status)}</span></td>
      <td><div class="btn-row"><button class="ghost sm" onclick="openMonitoringModal(${p.id})">Monitoring</button><button class="ghost sm" onclick="openPenempatanEditModal(${p.id})">Ubah Status</button></div></td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat penempatan: ${esc(e.message)}</div>`; }
}
function openPenempatanModal() {
  openModal('Tambah Penempatan Kerja / Usaha',
    `<form id="penForm" onsubmit="event.preventDefault(); submitPenempatan()">
      ${klienPickerHTML('bkPn', 'Klien <span class="req">*</span>')}
      <label>Posisi / jenis usaha <span class="req">*</span></label><input id="mPnPosisi" placeholder="cth: Asisten Barista / Warung Kelontong" required>
      <div class="form-grid">
        <div><label>Mitra (perusahaan / tempat usaha)</label><select id="mPnMitra">${opt(REFS.mitra)}</select></div>
        <div><label>Jenis</label><select id="mPnJenis"><option>Kerja</option><option>Usaha Mandiri</option></select></div>
        <div><label>Tanggal mulai</label><input id="mPnMulai" type="date" value="${todayISO(0)}"></div>
      </div>
      <label>Catatan</label><textarea id="mPnCatatan" rows="2"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('penForm').requestSubmit()">Simpan Penempatan</button>`);
}
async function submitPenempatan() {
  const kid = pickedKlien('bkPn');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), mitra_id: $('#mPnMitra').value || null, posisi: $('#mPnPosisi').value.trim(), jenis: $('#mPnJenis').value, tgl_mulai: $('#mPnMulai').value || null, catatan: $('#mPnCatatan').value.trim() };
  if (!body.posisi) { toast('Posisi / jenis usaha wajib diisi.', 'err'); return; }
  try { await api('/api/penempatan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Penempatan ditambahkan.'); loadBimkerPenempatan(); }
  catch (e) { toast(e.message, 'err'); }
}
function openPenempatanEditModal(id) {
  const p = BIMKER_PEN_ROWS.find(x => x.id === id);
  if (!p) { toast('Penempatan tidak ditemukan.', 'err'); return; }
  openModal('Ubah Status Penempatan — ' + p.posisi,
    `<form id="penEditForm" onsubmit="event.preventDefault(); submitPenempatanEdit(${p.id})">
      <p class="muted small">Klien: <b>${esc(p.klien_nama || '-')}</b></p>
      <label>Status</label><select id="mPnEditStatus">${['Aktif', 'Selesai', 'Berhenti'].map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label>Tanggal selesai</label><input id="mPnEditSelesai" type="date" value="${esc(p.tgl_selesai || '')}">
      <label>Catatan</label><textarea id="mPnEditCatatan" rows="2">${esc(p.catatan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('penEditForm').requestSubmit()">Simpan</button>`);
}
async function submitPenempatanEdit(id) {
  const body = { status: $('#mPnEditStatus').value, tgl_selesai: $('#mPnEditSelesai').value || null, catatan: $('#mPnEditCatatan').value.trim() };
  try { await api('/api/penempatan/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Penempatan diperbarui.'); loadBimkerPenempatan(); }
  catch (e) { toast(e.message, 'err'); }
}
async function openMonitoringModal(penId) {
  const _prow = BIMKER_PEN_ROWS.find(x => x.id === penId);
  const posisi = _prow ? _prow.posisi : '';
  let items = [];
  try { items = await api('/api/penempatan/' + penId + '/monitoring'); } catch (e) { toast(e.message, 'err'); return; }
  openModal('Monitoring Pasca-Penempatan — ' + posisi,
    `<div id="monList">${items.length ? items.map(m => `<div class="list-row"><div class="grow"><b>${fmtTgl(m.tanggal)}</b>${m.status ? ' • ' + esc(m.status) : ''}<div class="meta">${esc(m.catatan || 'Tanpa catatan')}</div><div class="meta">oleh ${esc(m.created_nama || '-')}</div></div></div>`).join('') : '<p class="muted">Belum ada monitoring untuk penempatan ini.</p>'}</div>
    <div class="divider"></div>
    <form id="monForm" onsubmit="event.preventDefault(); submitMonitoring(${penId})">
      <label>Tanggal monitoring <span class="req">*</span></label><input id="mMonTgl" type="date" value="${todayISO(0)}" required>
      <label>Status penempatan saat ini</label><input id="mMonStatus" placeholder="cth: Bekerja baik / Perlu pendampingan">
      <label>Catatan monitoring <span class="req">*</span></label><textarea id="mMonCatatan" rows="3" placeholder="Hasil kunjungan / komunikasi dengan pemberi kerja…" required></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button><button class="primary" onclick="document.getElementById('monForm').requestSubmit()">Simpan Monitoring</button>`);
}
async function submitMonitoring(penId) {
  const body = { tanggal: $('#mMonTgl').value, status: $('#mMonStatus').value.trim(), catatan: $('#mMonCatatan').value.trim() };
  if (!body.tanggal || !body.catatan) { toast('Tanggal dan catatan monitoring wajib diisi.', 'err'); return; }
  try {
    await api('/api/penempatan/' + penId + '/monitoring', { method: 'POST', body: JSON.stringify(body) });
    toast('Monitoring tersimpan.');
    closeModal(); openMonitoringModal(penId);
  } catch (e) { toast(e.message, 'err'); }
}
async function loadBimkerRekap() {
  const el = $('#bimRekap'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat rekap mitra…</p>';
  try {
    const d = await api('/api/bimker/rekap-mitra');
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = emptyState('🏢', 'Belum ada mitra', 'Mitra kerja sosial ditambahkan di menu Referensi.'); return; }
    const parts = rows.map(r => ({ label: r.mitra_nama || r.nama || '-', value: (r.jumlah_program_kerja ?? r.jml_program ?? 0) + (r.jumlah_penempatan ?? r.jml_penempatan ?? 0) + (r.jumlah_kerja_sosial ?? r.jml_kerja_sosial ?? 0) }));
    const max = Math.max(...parts.map(p => p.value), 1);
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Mitra</th><th>Jenis</th><th>Program</th><th>Penempatan</th><th>Kerja Sosial</th><th>Total</th></tr></thead><tbody>
    ${rows.map(r => { const tot = (r.jumlah_program_kerja ?? r.jml_program ?? 0) + (r.jumlah_penempatan ?? r.jml_penempatan ?? 0) + (r.jumlah_kerja_sosial ?? r.jml_kerja_sosial ?? 0);
      return `<tr><td><b>${esc(r.mitra_nama || r.nama || '-')}</b></td><td>${esc(r.jenis || '-')}</td><td>${r.jumlah_program_kerja ?? r.jml_program ?? 0}</td><td>${r.jumlah_penempatan ?? r.jml_penempatan ?? 0}</td><td>${r.jumlah_kerja_sosial ?? r.jml_kerja_sosial ?? 0}</td><td><b>${tot}</b></td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="section-label">Total keterlibatan per mitra</div>${barsHTML(parts, max)}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat rekap mitra: ${esc(e.message)}</div>`; }
}

/* ---------- 4. Pembimbingan ---------- */
const BIMB = { dari: todayISO(0), sampai: todayISO(6), pk_id: '', jenis: '' };
let BIMB_ROWS = [];
async function renderPembimbingan(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Pembimbingan</h2><p class="muted" style="margin:0">Agenda gabungan semua jadwal: Wajib Lapor, Home Visit, Konseling, Pendampingan, dan Sidang. Tandai kehadiran dan catat hasil bimbingan per pertemuan.</p></div></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Dari</label><input type="date" id="bimbDari" value="${BIMB.dari}" onchange="BIMB.dari=this.value; loadPembimbinganList()"></div>
      <div><label style="margin:0 0 3px">Sampai</label><input type="date" id="bimbSampai" value="${BIMB.sampai}" onchange="BIMB.sampai=this.value; loadPembimbinganList()"></div>
      <select onchange="BIMB.pk_id=this.value; loadPembimbinganList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(BIMB.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
      <select onchange="BIMB.jenis=this.value; loadPembimbinganList()"><option value="">Semua jenis</option>${JENIS_JADWAL.map(j => `<option ${BIMB.jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select>
    </div>
    <div id="bimbList"></div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Evaluasi Berkala per Klien</h3><button class="primary sm" onclick="openEvaluasiModal()">+ Tambah Evaluasi</button></div>
    ${klienPickerHTML('evKlien', 'Pilih klien untuk melihat evaluasi')}
    <p><button class="ghost" onclick="loadEvaluasiList()">Tampilkan Evaluasi</button></p>
    <div id="evalList"><p class="muted small">Pilih klien di atas, lalu tekan "Tampilkan Evaluasi".</p></div>
  </div>`;
  loadPembimbinganList();
}
async function loadPembimbinganList() {
  const el = $('#bimbList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat jadwal…</p>';
  const qs = new URLSearchParams();
  if (BIMB.dari) qs.set('dari', BIMB.dari);
  if (BIMB.sampai) qs.set('sampai', BIMB.sampai);
  if (BIMB.pk_id) qs.set('pk_id', BIMB.pk_id);
  if (BIMB.jenis) qs.set('jenis', BIMB.jenis);
  try {
    const jadwal = await api('/api/jadwal-semua?' + qs.toString());
    BIMB_ROWS = Array.isArray(jadwal) ? jadwal : [];
    let catatan = [];
    try { catatan = await api('/api/catatan-bimbingan'); } catch (e) { catatan = []; }
    const byJadwal = {}, byKlien = {};
    (Array.isArray(catatan) ? catatan : []).forEach(c => {
      if (c.jadwal_id && !byJadwal[c.jadwal_id]) byJadwal[c.jadwal_id] = c;
      if (!byKlien[c.klien_id]) byKlien[c.klien_id] = c;
    });
    if (!BIMB_ROWS.length) { el.innerHTML = emptyState('🗓', 'Tidak ada jadwal pada rentang ini', 'Ubah rentang tanggal atau filter PK / jenis, atau buat jadwal baru dari Profil 360 klien.'); return; }
    el.innerHTML = BIMB_ROWS.map(j => {
      const cat = byJadwal[j.id] || byKlien[j.klien_id];
      return `<div class="list-row"><div class="grow"><b>${esc(j.jenis)}</b> — ${fmtTgl(j.tanggal)} • <button class="linklike" onclick="show('profil',${j.klien_id})">${esc(j.klien_nama)}</button><span class="muted"> (PK: ${esc(j.pk_nama || '-')})</span>
      <div class="meta">${esc(j.keterangan || 'Tanpa keterangan')}</div>
      ${cat ? `<div class="meta">📝 Catatan terakhir (${fmtTgl(cat.tanggal)}): ${esc(cat.catatan)}</div>` : ''}</div>
      <div class="btn-row">${j.status === 'Terjadwal'
        ? `<button class="primary sm" onclick="setJadwalBimb(${j.id}, 'Hadir')">✓ Hadir</button><button class="ghost sm" onclick="setJadwalBimb(${j.id}, 'Tidak Hadir')">Tidak Hadir</button>`
        : `<span class="badge ${j.status === 'Hadir' ? '' : 'danger'}">${esc(j.status)}</span>`}
      <button class="ghost sm" onclick="openCatatanModal(${j.id}, ${j.klien_id})">Catatan</button></div></div>`;
    }).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat jadwal: ${esc(e.message)}</div>`; }
}
async function setJadwalBimb(id, st) {
  try { await api('/api/jadwal/' + id, { method: 'PUT', body: JSON.stringify({ status: st }) }); toast('Jadwal ditandai ' + st + '.'); loadPembimbinganList(); }
  catch (e) { toast(e.message, 'err'); }
}
function openCatatanModal(jadwalId, klienId) {
  const _jrow = BIMB_ROWS.find(x => x.id === jadwalId);
  const klienNama = _jrow ? _jrow.klien_nama : '';
  openModal('Catatan Bimbingan — ' + klienNama,
    `<form id="catForm" onsubmit="event.preventDefault(); submitCatatan(${jadwalId}, ${klienId})">
      <label>Tanggal <span class="req">*</span></label><input id="mCatTgl" type="date" value="${todayISO(0)}" required>
      <label>Catatan bimbingan <span class="req">*</span></label><textarea id="mCatIsi" rows="4" placeholder="Hasil pertemuan: kehadiran, perkembangan, kendala, rencana tindak lanjut…" required></textarea>
      <p class="hint">Catatan tersimpan per pertemuan dan tampil di bawah jadwal terkait serta di timeline klien.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('catForm').requestSubmit()">Simpan Catatan</button>`);
}
async function submitCatatan(jadwalId, klienId) {
  const body = { jadwal_id: jadwalId, klien_id: klienId, tanggal: $('#mCatTgl').value, catatan: $('#mCatIsi').value.trim() };
  if (!body.tanggal || !body.catatan) { toast('Tanggal dan catatan wajib diisi.', 'err'); return; }
  try { await api('/api/catatan-bimbingan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Catatan bimbingan tersimpan.'); loadPembimbinganList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadEvaluasiList() {
  const el = $('#evalList'); if (!el) return;
  const kid = pickedKlien('evKlien');
  if (!kid) { el.innerHTML = '<p class="muted small">Pilih klien dulu (Cari → pilih dari daftar).</p>'; return; }
  el.innerHTML = '<p class="muted">Memuat evaluasi…</p>';
  try {
    const d = await api('/api/evaluasi?klien_id=' + kid);
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = emptyState('📋', 'Belum ada evaluasi', 'Tambah evaluasi berkala (per periode YYYY-MM) untuk klien ini.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Periode</th><th>Tanggal</th><th>Aspek</th><th>Nilai</th><th>Catatan</th></tr></thead><tbody>
    ${rows.map(e => `<tr><td><b>${esc(e.periode)}</b></td><td>${fmtTgl(e.tanggal)}</td><td>${esc(e.aspek || '-')}</td>
      <td><span class="badge ${e.nilai === 'Baik' ? '' : e.nilai === 'Cukup' ? 'info' : 'danger'}">${esc(e.nilai || '—')}</span></td>
      <td class="small">${esc(e.catatan || '—')}</td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat evaluasi: ${esc(e.message)}</div>`; }
}
function openEvaluasiModal() {
  openModal('Tambah Evaluasi Berkala',
    `<form id="evalForm" onsubmit="event.preventDefault(); submitEvaluasi()">
      ${klienPickerHTML('evNew', 'Klien <span class="req">*</span>')}
      <div class="form-grid">
        <div><label>Periode (YYYY-MM) <span class="req">*</span></label><input id="mEvPeriode" type="month" value="${monthISO()}" required></div>
        <div><label>Tanggal evaluasi</label><input id="mEvTgl" type="date" value="${todayISO(0)}"></div>
        <div><label>Aspek yang dievaluasi</label><input id="mEvAspek" placeholder="cth: Kepatuhan wajib lapor"></div>
        <div><label>Nilai</label><select id="mEvNilai"><option>Baik</option><option>Cukup</option><option>Kurang</option></select></div>
      </div>
      <label>Catatan</label><textarea id="mEvCatatan" rows="2"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('evalForm').requestSubmit()">Simpan Evaluasi</button>`);
}
async function submitEvaluasi() {
  const kid = pickedKlien('evNew');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), periode: $('#mEvPeriode').value, tanggal: $('#mEvTgl').value || null, aspek: $('#mEvAspek').value.trim(), nilai: $('#mEvNilai').value, catatan: $('#mEvCatatan').value.trim() };
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(body.periode || '')) { toast('Periode harus format YYYY-MM.', 'err'); return; }
  try { await api('/api/evaluasi', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Evaluasi tersimpan.'); loadEvaluasiList(); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- 5. Pelanggaran & Pencabutan ---------- */
const PEL = { page: 1, limit: 20, q: '', tingkat: '', usulanStatus: '' };
let PEL_ROWS = [], USULAN_ROWS = [];
async function renderPelanggaran(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Pelanggaran &amp; Pencabutan</h2><p class="muted" style="margin:0">Pelanggaran dicatat PK; usulan pencabutan hanya diputuskan Kepala Bapas / Kasi. Pencabutan tidak mengubah status klien secara otomatis.</p></div>
    <button class="gold" onclick="openPelanggaranAddModal()">+ Catat Pelanggaran</button></div>
    <div class="section-label" style="margin-top:0">⚠ Pengingat pelanggar berulang (≥ 2 pelanggaran)</div>
    <div id="pelRekap"></div>
    <div class="toolbar" style="margin-top:16px">
      <div class="search"><input id="pelQ" placeholder="Cari nama klien / jenis pelanggaran…" value="${esc(PEL.q)}" oninput="PEL.q=this.value; debounced('pelanggaran', ()=>{PEL.page=1; loadPelanggaranList();})"></div>
      <select onchange="PEL.tingkat=this.value; PEL.page=1; loadPelanggaranList()"><option value="">Semua tingkat</option>${['Ringan', 'Sedang', 'Berat'].map(t => `<option ${PEL.tingkat === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    </div>
    <div id="pelList"></div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Usulan Pencabutan</h3><button class="primary sm" onclick="openUsulanModal()">+ Usul Pencabutan</button></div>
    <div class="toolbar"><select onchange="PEL.usulanStatus=this.value; loadUsulanList()"><option value="">Semua status usulan</option>${['Diajukan', 'Disetujui', 'Ditolak'].map(s => `<option ${PEL.usulanStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div id="usulanList"></div>
  </div>`;
  loadPelanggaranRekap(); loadPelanggaranList(); loadUsulanList();
}
async function loadPelanggaranRekap() {
  const el = $('#pelRekap'); if (!el) return;
  try {
    const d = await api('/api/pelanggaran/rekap');
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = '<p class="muted small">Tidak ada klien dengan 2 pelanggaran atau lebih. Bagus — tetap pantau.</p>'; return; }
    el.innerHTML = `<div class="grid">${rows.map(r => `<div class="stat accent-red"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${r.jumlah}">0</b><span>pelanggaran • ${esc(r.klien_nama)}</span><div class="stat-sub">Terakhir ${fmtTgl(r.pelanggaran_terakhir || r.terakhir)} • <button class="linklike" onclick="show('profil',${r.klien_id})">Profil →</button></div></div>`).join('')}</div>`;
    animateCounters(el);
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat rekap: ${esc(e.message)}</div>`; }
}
async function loadPelanggaranList() {
  const el = $('#pelList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat pelanggaran…</p>';
  const qs = new URLSearchParams({ page: String(PEL.page), limit: String(PEL.limit) });
  if (PEL.q) qs.set('q', PEL.q);
  if (PEL.tingkat) qs.set('tingkat', PEL.tingkat);
  try {
    const d = await api('/api/pelanggaran?' + qs.toString());
    const pg = pagedRows(d);
    PEL_ROWS = pg.rows; PEL.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('✅', 'Tidak ada pelanggaran yang cocok', 'Coba ubah kata kunci atau hapus filter tingkat.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Klien</th><th>Jenis Pelanggaran</th><th>Tingkat</th><th>Tindak Lanjut</th><th>Keterangan</th><th></th></tr></thead><tbody>
    ${pg.rows.map(p => `<tr><td>${fmtTgl(p.tanggal)}</td>
      <td><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama)}</button><br><span class="muted small">${esc(p.klien_no_registrasi || '')}</span></td>
      <td><b>${esc(p.jenis)}</b></td><td>${tingkatBadge(p.tingkat)}</td>
      <td>${esc(p.tindak_lanjut || '—')}</td><td class="small">${esc(p.keterangan || '—')}</td>
      <td><button class="ghost sm" onclick="openPelanggaranEditModal(${p.id})">Ubah</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'pelanggaran')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat pelanggaran: ${esc(e.message)}</div>`; }
}
function openPelanggaranAddModal() {
  openModal('Catat Pelanggaran',
    `<form id="pelAddForm" onsubmit="event.preventDefault(); submitPelanggaranAdd()">
      ${klienPickerHTML('pelAdd', 'Klien <span class="req">*</span>')}
      <label>Jenis pelanggaran <span class="req">*</span></label>
      <input id="mPelAddJenis" list="pelJenisList2" placeholder="cth: Tidak wajib lapor" required>
      <datalist id="pelJenisList2"><option>Tidak wajib lapor</option><option>Melanggar syarat program</option><option>Berada di luar wilayah tanpa izin</option><option>Tindak pidana baru</option><option>Lainnya</option></datalist>
      <label>Tanggal <span class="req">*</span></label><input id="mPelAddTgl" type="date" value="${todayISO(0)}" required>
      <label>Keterangan</label><textarea id="mPelAddKet" rows="2" placeholder="Uraian singkat kejadian"></textarea>
      <label>Tindak lanjut</label><input id="mPelAddTindak" placeholder="cth: Pemanggilan & pembinaan oleh PK">
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelAddForm').requestSubmit()">Simpan Pelanggaran</button>`);
}
async function submitPelanggaranAdd() {
  const kid = pickedKlien('pelAdd');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), jenis: $('#mPelAddJenis').value.trim(), tanggal: $('#mPelAddTgl').value, keterangan: $('#mPelAddKet').value.trim(), tindak_lanjut: $('#mPelAddTindak').value.trim() };
  if (!body.jenis || !body.tanggal) { toast('Jenis dan tanggal pelanggaran wajib diisi.', 'err'); return; }
  try { await api('/api/pelanggaran', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Pelanggaran tercatat.'); PEL.page = 1; loadPelanggaranList(); loadPelanggaranRekap(); }
  catch (e) { toast(e.message, 'err'); }
}
function openPelanggaranEditModal(id) {
  const p = PEL_ROWS.find(x => x.id === id);
  if (!p) { toast('Pelanggaran tidak ditemukan.', 'err'); return; }
  openModal('Ubah Pelanggaran — ' + p.jenis,
    `<form id="pelEditForm" onsubmit="event.preventDefault(); submitPelanggaranEdit(${p.id})">
      <p class="muted small">Klien: <b>${esc(p.klien_nama)}</b> • ${fmtTgl(p.tanggal)}</p>
      <label>Tingkat pelanggaran</label><select id="mPelEditTingkat">${['Ringan', 'Sedang', 'Berat'].map(t => `<option ${p.tingkat === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label>Tindak lanjut</label><input id="mPelEditTindak" value="${esc(p.tindak_lanjut || '')}" placeholder="cth: Pemanggilan & pembinaan oleh PK">
      <label>Keterangan</label><textarea id="mPelEditKet" rows="3">${esc(p.keterangan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelEditForm').requestSubmit()">Simpan</button>`);
}
async function submitPelanggaranEdit(id) {
  const body = { tingkat: $('#mPelEditTingkat').value, tindak_lanjut: $('#mPelEditTindak').value.trim(), keterangan: $('#mPelEditKet').value.trim() };
  try { await api('/api/pelanggaran/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Pelanggaran diperbarui.'); loadPelanggaranList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadUsulanList() {
  const el = $('#usulanList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat usulan…</p>';
  try {
    const d = await api('/api/usulan-pencabutan' + (PEL.usulanStatus ? '?status=' + encodeURIComponent(PEL.usulanStatus) : ''));
    const rows = Array.isArray(d) ? d : [];
    USULAN_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('📝', 'Belum ada usulan pencabutan', 'Usulan diajukan bila klien berulang kali melanggar syarat program.'); return; }
    const canDecide = can(['KEPALA', 'KASI']);
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Pelanggaran Terkait</th><th>Alasan</th><th>Tgl Usulan</th><th>Status</th><th>Diputuskan Oleh</th><th></th></tr></thead><tbody>
    ${rows.map(u => `<tr><td><button class="linklike" onclick="show('profil',${u.klien_id})">${esc(u.klien_nama)}</button><br><span class="muted small">${esc(u.klien_no_registrasi || '')}</span></td>
      <td>${u.pelanggaran_jenis ? esc(u.pelanggaran_jenis) + ' (' + fmtTgl(u.pelanggaran_tanggal) + ')' : '—'}</td>
      <td class="small">${esc(u.alasan)}</td><td>${fmtTgl(u.tgl_usulan)}</td>
      <td>${usulanBadge(u.status)}</td><td>${esc(u.diputuskan_oleh || '—')}${u.catatan_keputusan ? `<br><span class="muted small">${esc(u.catatan_keputusan)}</span>` : ''}</td>
      <td><div class="btn-row">${canDecide && u.status === 'Diajukan' ? `<button class="primary sm" onclick="decideUsulan(${u.id}, 'Disetujui')">Setujui</button><button class="danger sm" onclick="decideUsulan(${u.id}, 'Ditolak')">Tolak</button>` : ''}<button class="ghost sm" onclick="openUsulanStatusModal(${u.id})">Ubah Status</button></div></td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat usulan: ${esc(e.message)}</div>`; }
}
function decideUsulan(id, status) {
  const label = status === 'Disetujui' ? 'Setujui' : 'Tolak';
  confirmModal(label + ' Usulan Pencabutan', label + ' usulan pencabutan ini? Keputusan dicatat atas nama Anda. Status klien TIDAK berubah otomatis — pencabutan diputuskan pejabat berwenang.', label, async () => {
    try { await api('/api/usulan-pencabutan/' + id, { method: 'PUT', body: JSON.stringify({ status }) }); toast('Usulan pencabutan ' + (status === 'Disetujui' ? 'disetujui.' : 'ditolak.')); loadUsulanList(); }
    catch (e) { toast(e.message, 'err'); }
  });
}
function openUsulanModal() {
  openModal('Usul Pencabutan Program',
    `<form id="usulanForm" onsubmit="event.preventDefault(); submitUsulan()">
      ${klienPickerHTML('usKlien', 'Klien <span class="req">*</span>')}
      <p><button type="button" class="ghost sm" onclick="loadPelanggaranForKlien('usKlien')">Muat pelanggaran klien ini ↓</button></p>
      <label>Pelanggaran terkait (opsional)</label><select id="usPel"><option value="">— Tanpa pelanggaran spesifik —</option></select>
      <label>Alasan usulan <span class="req">*</span></label><textarea id="mUsAlasan" rows="3" placeholder="cth: Klien 3x tidak wajib lapor tanpa keterangan dan melanggar syarat program" required></textarea>
      <label>Tanggal usulan <span class="req">*</span></label><input id="mUsTgl" type="date" value="${todayISO(0)}" required>
      <p class="hint">Usulan berstatus "Diajukan" sampai diputuskan Kepala Bapas / Kasi. Keputusan tidak mengubah status klien secara otomatis.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('usulanForm').requestSubmit()">Ajukan Usulan</button>`);
}
async function loadPelanggaranForKlien(prefix) {
  const kid = pickedKlien(prefix), sel = $('#usPel');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  try {
    const k = await api('/api/klien/' + kid);
    const rows = k.pelanggaran || [];
    sel.innerHTML = '<option value="">— Tanpa pelanggaran spesifik —</option>' + rows.map(p => `<option value="${p.id}">${esc(p.jenis)} — ${fmtTgl(p.tanggal)}</option>`).join('');
    if (!rows.length) toast('Klien ini belum punya catatan pelanggaran.');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitUsulan() {
  const kid = pickedKlien('usKlien');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), pelanggaran_id: $('#usPel').value ? Number($('#usPel').value) : null, alasan: $('#mUsAlasan').value.trim(), tgl_usulan: $('#mUsTgl').value };
  if (!body.alasan || !body.tgl_usulan) { toast('Alasan dan tanggal usulan wajib diisi.', 'err'); return; }
  try { await api('/api/usulan-pencabutan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Usulan pencabutan diajukan.'); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}
function openUsulanStatusModal(id) {
  const u = USULAN_ROWS.find(x => x.id === id);
  if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
  const canDecide = can(['KEPALA', 'KASI']);
  const opts = canDecide ? ['Diajukan', 'Disetujui', 'Ditolak'] : ['Diajukan'];
  openModal('Ubah Status Usulan — ' + u.klien_nama,
    `<form id="usStatusForm" onsubmit="event.preventDefault(); submitUsulanStatus(${u.id})">
      <p class="muted small">Alasan: ${esc(u.alasan)}</p>
      <label>Status usulan</label><select id="mUsStatus">${opts.map(s => `<option ${u.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      ${canDecide ? '' : '<p class="hint">Hanya Kepala Bapas / Kasi yang dapat menyetujui atau menolak usulan.</p>'}
      <label>Catatan keputusan</label><textarea id="mUsCatatan" rows="2">${esc(u.catatan_keputusan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('usStatusForm').requestSubmit()">Simpan</button>`);
}
async function submitUsulanStatus(id) {
  const body = { status: $('#mUsStatus').value, catatan_keputusan: $('#mUsCatatan').value.trim() };
  try { await api('/api/usulan-pencabutan/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Status usulan diperbarui.'); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- 6. Laporan & Statistik ---------- */
let LAP_BULAN = monthISO();
async function renderLaporan(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Laporan &amp; Statistik</h2><p class="muted" style="margin:0">Laporan ini rekap administratif dari data MONALISA; keputusan hukum (PB/CB/CMB) tetap diputuskan pejabat berwenang.</p></div>
    <button class="ghost" onclick="window.print()">🖨 Cetak Laporan</button></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Bulan laporan</label><input type="month" id="lapBulan" value="${LAP_BULAN}"></div>
      <button class="primary" style="align-self:flex-end" onclick="LAP_BULAN=$('#lapBulan').value||LAP_BULAN; loadLaporan()">Muat Laporan</button>
    </div>
    <div id="lapBody"></div>
  </div>
  <div class="print-only" id="lapPrint"></div>`;
  loadLaporan();
}
async function loadLaporan() {
  const el = $('#lapBody'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat laporan…</p>';
  try {
    const d = await api('/api/laporan?bulan=' + LAP_BULAN);
    const progParts = (d.perProgram || []).map(p => ({ label: programLabel(p.program), value: p.jumlah })).sort((a, b) => b.value - a.value);
    const kecParts = (d.perKecamatan || []).map(k => ({ label: k.nama, value: k.jumlah }));
    const pkParts = (d.perPK || []).filter(p => p.jumlah > 0).map(p => ({ label: p.nama, value: p.jumlah }));
    el.innerHTML = `
    <div class="grid" style="margin-top:6px">
      <div class="stat"><div class="stat-icon">${ico('users', 20)}</div><b data-count="${d.totalKlien}">0</b><span>Total klien</span><div class="stat-sub">${d.klienBaruBulanIni} baru bulan ini</div></div>
      <div class="stat accent-green"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.litmas.selesai}">0</b><span>Litmas selesai (semua waktu)</span><div class="stat-sub">${d.litmas.masuk} masuk • ${d.litmas.diproses} diproses</div></div>
      <div class="stat accent-gold"><div class="stat-icon">${ico('gavel', 20)}</div><b data-count="${d.sidangBulanIni}">0</b><span>Sidang TPP bulan ini</span><div class="stat-sub">berpeserta dalam scope Anda</div></div>
      <div class="stat accent-amber"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${d.pelanggaranBulanIni}">0</b><span>Pelanggaran bulan ini</span><div class="stat-sub">${d.selesaiBulanIni} klien selesai bulan ini</div></div>
    </div>
    <div class="grid-2" style="margin-top:16px">
      <div class="card" style="margin-bottom:0"><h3>Klien per Program</h3>${progParts.length ? donutSVG(progParts, d.totalKlien, 'klien') : '<p class="muted">Belum ada data program.</p>'}</div>
      <div class="card" style="margin-bottom:0"><h3>Klien per Kecamatan</h3>${kecParts.length ? barsHTML(kecParts, Math.max(...kecParts.map(p => p.value), 1)) : '<p class="muted">Belum ada data kecamatan.</p>'}</div>
    </div>
    <div class="card" style="margin:16px 0 0"><h3>Klien per PK</h3>${pkParts.length ? barsHTML(pkParts, Math.max(...pkParts.map(p => p.value), 1)) : '<p class="muted">Belum ada klien yang ditugaskan ke PK.</p>'}</div>
    <div class="grid-2" style="margin-top:16px">
      <div><div class="section-label" style="margin-top:0">Rekap per Seksi</div>
        <div class="table-wrap"><table><tbody><tr><td>Bimbingan Klien Dewasa (BKD)</td><td><b>${d.perSeksi.BKD}</b></td></tr><tr><td>Bimbingan Klien Anak (BKA)</td><td><b>${d.perSeksi.BKA}</b></td></tr></tbody></table></div></div>
      <div><div class="section-label" style="margin-top:0">Rekap per Program</div>
        <div class="table-wrap"><table><tbody>${(d.perProgram || []).map(p => `<tr><td>${programLabel(p.program)}</td><td><b>${p.jumlah}</b></td></tr>`).join('') || '<tr><td colspan="2" class="muted">Belum ada data.</td></tr>'}</tbody></table></div></div>
    </div>
    <div class="grid-2" style="margin-top:16px">
      <div><div class="section-label" style="margin-top:0">Rekap per Kecamatan</div>
        <div class="table-wrap"><table><tbody>${(d.perKecamatan || []).map(k => `<tr><td>${esc(k.nama)}</td><td><b>${k.jumlah}</b></td></tr>`).join('')}</tbody></table></div></div>
      <div><div class="section-label" style="margin-top:0">Rekap per PK</div>
        <div class="table-wrap"><table><tbody>${(d.perPK || []).map(p => `<tr><td>${esc(p.nama)}</td><td><b>${p.jumlah}</b></td></tr>`).join('') || '<tr><td colspan="2" class="muted">Belum ada data.</td></tr>'}</tbody></table></div></div>
    </div>
    <p class="hint" style="margin-top:14px">Definisi: Litmas dihitung sepanjang waktu per status; "selesai bulan ini" = klien yang masa bimbingannya (tgl_akhir) berakhir pada bulan ${esc(d.bulan)}; sidang bulan ini = sidang berpeserta dalam scope Anda.</p>`;
    animateCounters(el);
    const pr = $('#lapPrint');
    if (pr) pr.innerHTML = `<h2>Laporan Bulanan MONALISA — ${esc(d.bulan)}</h2><p class="muted">Bapas Kelas I Jakarta Barat • Dicetak ${new Date().toLocaleDateString('id-ID')}</p>
    <table class="print-table"><tbody>
      <tr><td>Total klien</td><td><b>${d.totalKlien}</b></td></tr>
      <tr><td>Klien baru bulan ini</td><td><b>${d.klienBaruBulanIni}</b></td></tr>
      <tr><td>Seksi BKD / BKA</td><td><b>${d.perSeksi.BKD} / ${d.perSeksi.BKA}</b></td></tr>
      <tr><td>Litmas masuk / diproses / selesai</td><td><b>${d.litmas.masuk} / ${d.litmas.diproses} / ${d.litmas.selesai}</b></td></tr>
      <tr><td>Sidang TPP bulan ini</td><td><b>${d.sidangBulanIni}</b></td></tr>
      <tr><td>Pelanggaran bulan ini</td><td><b>${d.pelanggaranBulanIni}</b></td></tr>
      <tr><td>Klien selesai bulan ini</td><td><b>${d.selesaiBulanIni}</b></td></tr>
    </tbody></table>
    <h3>Per Program</h3><table class="print-table"><tbody>${(d.perProgram || []).map(p => `<tr><td>${programLabel(p.program)}</td><td><b>${p.jumlah}</b></td></tr>`).join('')}</tbody></table>
    <h3>Per Kecamatan</h3><table class="print-table"><tbody>${(d.perKecamatan || []).map(k => `<tr><td>${esc(k.nama)}</td><td><b>${k.jumlah}</b></td></tr>`).join('')}</tbody></table>
    <p class="muted small">Laporan ini rekap administratif dari data MONALISA; keputusan hukum (PB/CB/CMB) tetap diputuskan pejabat berwenang.</p>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat laporan: ${esc(e.message)}</div>`; }
}

/* ---------- 7. Agenda & Pengingat ---------- */
const AG = { dari: todayISO(0), sampai: todayISO(7), pk_id: '' };
async function renderAgenda(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Agenda &amp; Pengingat</h2><p class="muted" style="margin:0">Gabungan deadline Litmas, jadwal bimbingan, Sidang TPP, dan akhir masa bimbingan. Klik item untuk membuka Litmas / Sidang / Profil klien terkait.</p></div></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Dari</label><input type="date" id="agDari" value="${AG.dari}" onchange="AG.dari=this.value; loadAgendaList()"></div>
      <div><label style="margin:0 0 3px">Sampai</label><input type="date" id="agSampai" value="${AG.sampai}" onchange="AG.sampai=this.value; loadAgendaList()"></div>
      <select onchange="AG.pk_id=this.value; loadAgendaList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(AG.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
    </div>
    <div id="agendaList"></div>
  </div>`;
  loadAgendaList();
}
async function loadAgendaList() {
  const el = $('#agendaList'); if (!el) return;
  el.innerHTML = '<p class="muted">Memuat agenda…</p>';
  const qs = new URLSearchParams();
  if (AG.dari) qs.set('dari', AG.dari);
  if (AG.sampai) qs.set('sampai', AG.sampai);
  if (AG.pk_id) qs.set('pk_id', AG.pk_id);
  try {
    const d = await api('/api/agenda?' + qs.toString());
    const items = Array.isArray(d) ? d : [];
    if (!items.length) { el.innerHTML = emptyState('📅', 'Tidak ada agenda pada rentang ini', 'Ubah rentang tanggal atau filter PK.'); return; }
    const groups = {};
    items.forEach(a => { (groups[a.tanggal] = groups[a.tanggal] || []).push(a); });
    el.innerHTML = Object.keys(groups).sort().map(tgl => {
      const dayUrg = groups[tgl].some(a => a.urgensi === 'Lewat' || a.urgensi === 'Hari ini') ? 'danger' : groups[tgl].some(a => a.urgensi === 'Segera') ? 'warn' : '';
      return `<div class="agenda-date"><b>${new Date(tgl + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b> <span class="badge ${dayUrg}">${groups[tgl].length} agenda</span></div>`
        + groups[tgl].map(a => `<div class="list-row clickable" onclick="agendaGo('${esc(a.ref_type)}', ${a.ref_id})"><div class="grow"><b>${esc(a.jenis)}</b> — ${esc(a.judul)}<div class="meta">${a.klien_nama ? esc(a.klien_nama) : 'Tanpa klien terkait'}</div></div>${agendaUrgencyBadge(a.urgensi)}</div>`).join('');
    }).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat agenda: ${esc(e.message)}</div>`; }
}

/* ---------- Init: cek sesi ---------- */
(async () => {
  try {
    const d = await api('/api/me'); ME = d.user;
    if (ME.must_change_password) { $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); }
    else start();
  } catch (e) { /* tetap di halaman login */ }
})();
