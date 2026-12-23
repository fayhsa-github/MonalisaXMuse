// Uji v3.06 — konsistensi UI/UX seluruh halaman (Fayhsa
// 23 Des 2026 08:27 WIB: jarak antar field mepet + klik tab
// me-refresh satu page). Audit hitungan permukaan/tab/form,
// token jarak bersama terpakai, tidak ada tab yang memicu
// skeleton/loading satu page, handler tab asli dijalankan
// melawan DOM samaran membuktikan hanya panel yang berubah.
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v306.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const seg = (dari, sampai) => {
  const a = app.indexOf(dari);
  const b = sampai ? app.indexOf(sampai, a + 1) : -1;
  if (a < 0 || (sampai && b < 0)) throw new Error('segmen tidak ketemu: ' + dari);
  return app.slice(a, b < 0 ? undefined : b);
};
const hitung = (s, re) => (s.match(re) || []).length;

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v3.06 satu sumber',
  app.includes("const APP_VERSION = 'v3.27';")
  && hitung(app, /const APP_VERSION =/g) === 1);
cek('definisi v3.06 sesudah v3.05 + aturan hidup',
  arsip.indexOf('## Definisi v3.06') > arsip.indexOf('## Definisi v3.05')
  && agents.includes('Konsistensi UI/UX seluruh halaman (v3.06'));

console.log('== Audit hitungan permukaan ==');
const nTablist = hitung(app, /role="tablist"/g);
const nModalTab = hitung(app, /modalTabsHTML\(/g) - 1;
const nLabel = hitung(app, /<label/g), nInput = hitung(app, /<input/g);
const nSelect = hitung(app, /<select/g), nTextarea = hitung(app, /<textarea/g);
const nFormGrid = hitung(app, /form-grid/g), nToolbar = hitung(app, /class="toolbar/g);
console.log(`  audit: tablist=${nTablist} definisi modal-tab=${nModalTab} label=${nLabel} input=${nInput} select=${nSelect} textarea=${nTextarea} form-grid=${nFormGrid} toolbar=${nToolbar}`);
cek('permukaan tab terinventaris (tablist>=6, modal-tab>=5)',
  nTablist >= 6 && nModalTab >= 5, `${nTablist}/${nModalTab}`);
cek('field terinventaris (label/input/select/textarea ratusan)',
  nLabel >= 400 && nInput >= 300 && nSelect >= 140 && nTextarea >= 50);
cek('form-grid + toolbar tersapu aturan bersama', nFormGrid >= 50 && nToolbar >= 25);

console.log('== Token jarak bersama ==');
const blok = css.slice(css.indexOf('v3.06 — konsistensi UI/UX'),
  css.indexOf('v3.23 — tema warna') > 0 ? css.indexOf('v3.23 — tema warna') : undefined); // v3.23 tema menyeluruh sesudahnya
cek('blok v3.06 ada di akhir style.css', blok.length > 2000);
cek('token jarak lengkap',
  ['--jarak-label:6px', '--jarak-field:14px', '--jarak-kolom:16px',
   '--jarak-hint:6px', '--jarak-seksi:22px', '--jarak-aksi:16px',
   '--jarak-tombol:10px'].every(t => blok.includes(t)));
cek('form-grid gap dari token (bukan row-gap 0)',
  blok.includes('.form-grid{gap:var(--jarak-field) var(--jarak-kolom)}')
  && blok.includes('.p360-isi .form-grid{gap:var(--jarak-field) var(--jarak-kolom)}'));
cek('label satu ritme + field pertama tidak dobel',
  blok.includes('margin:var(--jarak-field) 0 var(--jarak-label)')
  && blok.includes('.form-grid label'));
cek('label-kontrol tanpa margin label (sejajar field)',
  blok.includes('label.chk') && blok.includes('label.hak-cb')
  && blok.includes('label.role-card') && blok.includes('{margin:0}'));
cek('hint/error tidak mewarisi margin p',
  blok.includes('.hint{margin:var(--jarak-hint) 0 0}')
  && blok.includes('.field-err{margin:var(--jarak-hint) 0 0}'));
cek('.modal-actions/.form/.row kini beraturan',
  blok.includes('.modal-actions{display:flex;gap:var(--jarak-tombol)')
  && blok.includes('.row{display:flex;gap:var(--jarak-tombol)'));
cek('toolbar/btn-row/modal satu ritme',
  blok.includes('.toolbar{gap:var(--jarak-tombol)')
  && blok.includes('.btn-row{gap:var(--jarak-tombol)}')
  && blok.includes('padding:16px var(--pad-modal-x) 20px'));
cek('HP form satu kolom jarak sama + padding mengecil',
  blok.includes('@media(max-width:700px)')
  && blok.includes('.form-grid{grid-template-columns:1fr;gap:var(--jarak-field) 0}')
  && blok.includes('@media(max-width:640px)'));
cek('login tidak disentuh blok v3.06', !/^\.auth-v8/m.test(blok) && !blok.includes(' .auth-v8{'));
cek('panel tab fade singkat + reduced-motion mati',
  blok.includes('.tab-panel-masuk{animation:fadeIn .18s')
  && blok.includes('@media(prefers-reduced-motion:reduce){.tab-panel-masuk{animation:none}}'));

console.log('== Tidak ada tab loading satu page (statik) ==');
cek('Profil 360: panel #tabBody saja',
  seg('function setProfileTab(tab)', 'function pasangDokFormProfil360')
    .includes("document.getElementById('tabBody')")
  && !app.includes('CUR_TAB = tab; renderProfile();'));
cek('Sidang TPP: panel saja (shell dipertahankan)',
  app.includes('await renderSidang(v, tab, true)')
  && seg('async function renderSidang', 'async function muatIsiTabSidang')
    .includes("v.querySelector('#sidangTabIsi')"));
cek('Anev: nol refetch/render ulang saat ganti tab',
  !app.includes("renderAnev(document.getElementById('appView'))")
  && seg('function gantiTabAnev(tab)', 'function loadAnevList()')
    .includes('loadAnevList()'));
cek('Fungsi Tugas: tanpa show()/skeleton page saat ganti tab',
  !app.includes("function pilihFungsi(kode) { FUNGSI_PILIH = kode; show('fungsi'); }")
  && seg('function pilihFungsi(kode)', 'function kumpulFungsiHak()')
    .includes("document.getElementById('fungsiPanel')"));
cek('Wizard: langkah + mode klien panel saja',
  seg('function regWizGo(i)', '/* --- Penyerahan berkas')
    .includes('regWizGantiPanel()')
  && !app.includes("REGW.modeKlien='baru'; refreshRegWizard()")
  && !app.includes("REGW.modeKlien='ada'; refreshRegWizard()"));
cek('Arsip: chip/cari panel daftar saja',
  app.includes("onclick=\"ARSIP_FILTER.jenis=''; loadArsipList()\"")
  && !app.includes("renderArsip(document.querySelector('#appView'))\">Semua"));
cek('Audit Log: filter/cari/pager panel tabel saja',
  app.includes("debounced('audit', () => loadAuditList())")
  && !app.includes("debounced('audit', () => renderAuditLog"));
cek('Kelola Kritik: filter/pager/aksi chat panel saja',
  app.includes('loadKelolaKritikList()')
  && seg('async function refreshKelolaKritikPanel()', 'async function renderKelolaKritik(v)')
    .includes("document.getElementById('ksAdminList')"));
cek('Ganti Klien: toggle panel, alasan utuh',
  seg('function gantiModeGantiKlien(mode)', 'async function submitGantiKlien')
    .includes("document.getElementById('gkIsi')"));
cek('Referensi + modal-tab tetap panel saja',
  seg('function showRefTab(key)', 'function refPanelHTML(key)')
    .includes("document.getElementById('refPanelWrap')")
  && seg('function modalTab(btn, id)', 'function modalTabsHTML')
    .includes("b.setAttribute('aria-selected'"));

console.log('== Handler tab asli: hanya panel berubah ==');
// DOM samaran minimal
class El {
  constructor(id = '') {
    this.id = id; this.dataset = {}; this.attrs = {};
    this._html = ''; this.className = '';
    this.classList = {
      _s: new Set(),
      toggle: (c, on) => { on ? this.classList._s.add(c) : this.classList._s.delete(c); },
      add: c => this.classList._s.add(c),
      remove: c => this.classList._s.delete(c),
      contains: c => this.classList._s.has(c),
    };
  }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  get offsetWidth() { return 100; }
}
function buatDunia() {
  const els = {}; const tombolTab = [];
  const document = {
    getElementById: id => els[id] || null,
    querySelector: sel => sel === '.wizard-body' ? els.wizardBody
      : sel === '.wizard-steps' ? els.wizardSteps
      : sel === '.wizard-foot' ? els.wizardFoot : null,
    querySelectorAll: sel => sel.includes('button[data-tab]') ? tombolTab
      : sel.includes('input[data-modul]') ? (els._checkbox || [])
      : sel.includes('[data-gk-mode]') ? (els._gkBtn || []) : [],
  };
  return { els, tombolTab, document };
}

// Anev
{
  const { els, tombolTab, document } = buatDunia();
  els.anevList = new El('anevList');
  ['a', 'b'].forEach(t => { const b = new El(); b.dataset.tab = t; tombolTab.push(b); });
  let dimuat = 0;
  const ctx = vm.createContext({ document, ANEV: { tab: 'a' }, loadAnevList: () => { dimuat++; }, tabAdaptifKeAktif: () => {} });
  vm.runInContext(seg('function gantiTabAnev(tab)', 'function loadAnevList()'), ctx);
  vm.runInContext("gantiTabAnev('b')", ctx);
  cek('Anev: tab aktif pindah + daftar dimuat panel saja',
    ctx.ANEV.tab === 'b' && dimuat === 1
    && tombolTab[1].classList.contains('active')
    && tombolTab[1].attrs['aria-selected'] === 'true'
    && !tombolTab[0].classList.contains('active'));
}

// Fungsi: draft centang tidak hilang
{
  const { els, tombolTab, document } = buatDunia();
  els.fungsiPanel = new El('fungsiPanel');
  els._checkbox = [{ dataset: { modul: 'litmas', aksi: 'lihat' }, checked: false }];
  ['f1', 'f2'].forEach(t => { const b = new El(); b.dataset.tab = t; tombolTab.push(b); });
  const ctx = vm.createContext({
    document, FUNGSI_PILIH: 'f1', FUNGSI_DRAFT: {},
    FUNGSI_ALL: { fungsi: [{ kode: 'f1' }, { kode: 'f2' }] },
    kumpulFungsiHak: () => [{ modul: 'litmas', lihat: 0, submit: 1, edit: 0, hapus: 0 }],
    fungsiPanelHTML: () => '<div>panel f2</div>',
    show: () => { throw new Error('show() tidak boleh dipanggil'); }, tabAdaptifKeAktif: () => {},
  });
  // querySelector panel checkbox: sesuaikan stub
  document.querySelector = sel => sel.includes('#fungsiPanel') ? els._checkbox[0] : null;
  vm.runInContext(seg('function pilihFungsi(kode)', 'function kumpulFungsiHak()'), ctx);
  vm.runInContext("pilihFungsi('f2')", ctx);
  cek('Fungsi: panel berganti tanpa show(), draft f1 tersimpan',
    els.fungsiPanel.innerHTML.includes('panel f2')
    && ctx.FUNGSI_DRAFT.f1.litmas.submit === true
    && tombolTab[1].classList.contains('active'));
}

// Profil 360
{
  const { els, tombolTab, document } = buatDunia();
  els.tabBody = new El('tabBody'); els.tabBody.innerHTML = 'isi lama';
  ['ringkasan', 'litmas'].forEach(t => { const b = new El(); b.dataset.tab = t; tombolTab.push(b); });
  let section = 0;
  const ctx = vm.createContext({
    document, CUR_TAB: 'ringkasan',
    CUR_KLIEN: { id: 7, kerja_sosial: [] },
    tabBodyHTML: () => '<div>isi litmas</div>',
    pasangDokFormProfil360: () => {},
    muatSectionProfil360V206: () => { section++; },
    loadAsesmenSection: () => {},
    renderProfile: () => { throw new Error('renderProfile tidak boleh dipanggil'); }, tabAdaptifKeAktif: () => {},
  });
  vm.runInContext(seg('function setProfileTab(tab)', 'function pasangDokFormProfil360'), ctx);
  vm.runInContext("setProfileTab('litmas')", ctx);
  cek('Profil 360: hanya #tabBody berganti, kepala diam',
    els.tabBody.innerHTML.includes('isi litmas')
    && tombolTab[1].classList.contains('active') && section === 0);
}

// Ganti Klien: alasan tidak tersentuh
{
  const { els, document } = buatDunia();
  els.gkIsi = new El('gkIsi'); els.gkAlasan = new El('gkAlasan');
  els.gkAlasan.value = 'salah pilih';
  els._gkBtn = ['ada', 'baru'].map(m => { const b = new El(); b.dataset.gkMode = m; return b; });
  const ctx = vm.createContext({
    document, _gkMode: 'ada',
    klienPickerHTML: () => '<div>picker</div>',
    regWizKlienFormHTML: () => '<div>form baru</div>',
  });
  vm.runInContext(seg('function gantiModeGantiKlien(mode)', 'async function submitGantiKlien'), ctx);
  vm.runInContext("gantiModeGantiKlien('baru')", ctx);
  cek('Ganti Klien: panel berganti, alasan utuh',
    els.gkIsi.innerHTML.includes('form baru')
    && els.gkAlasan.value === 'salah pilih'
    && els._gkBtn[1].className === 'primary');
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
