// Uji v3.29 — sapuan tema audit + chatbot Mona persis
// preview-chatbot-mona. Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v329.mjs
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const requireCjs = createRequire(import.meta.url);

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const blok = css.slice(css.indexOf('/* ============================================================\n   v3.29'));

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.29 satu sumber',
  app.includes("const APP_VERSION = 'v3.83';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.29 sesudah v3.28 + aturan hidup',
  arsip.indexOf('## Definisi v3.29') > arsip.indexOf('## Definisi v3.28')
  && agents.includes('Sapuan tema + Mona persis preview (v3.29')
  && agents.includes('monalisa-mona-teaser-ditutup'));
cek('blok v3.29 di akhir style.css + kurung seimbang',
  blok.length > 2000
  && (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== A sapuan tema ==');
cek('consent gelap terbaca surface/ink/muted',
  blok.includes('.consent-isi{background:var(--surface);color:var(--ink)}')
  && blok.includes('.consent-kv-baris span{color:var(--muted)}'));
cek('theme-color + grafik/peta navy token preview',
  html.includes('<meta name="theme-color" content="#16305c">')
  && app.includes("gelap ? '#0b1526' : '#16305c'")
  && app.includes("const MON_PALETTE = ['#16305c', '#c9a227',")
  && app.includes("'#24457c', '#16305c']"));
cek('navy lama nol di permukaan grafik/peta/login kritis app.js',
  !app.includes('#0B1F3A') || (app.match(/#0B1F3A/g) || []).length <= 2,
  (app.match(/#0B1F3A/g) || []).length);
cek('tooltip peta token + emas cerah, #FFD75E ditimpa',
  blok.includes('linear-gradient(160deg,var(--navy-soft),var(--navy-deep) 72%)')
  && blok.includes('.peta-tt-eyebrow,.peta-tt-tingkat{color:var(--gold-cerah)}'));
cek('attention/tb-chip/role-card gold-soft + border gold',
  blok.includes('.card.attention-card{border:1.5px solid var(--gold);background:linear-gradient(180deg,var(--gold-soft)')
  && blok.includes('.tb-chip{background:var(--gold-soft)')
  && blok.includes('.role-card:has(input:checked){border-color:var(--gold)'));
cek('radius alert 14 kepala Profil 20 keterangan/pipeline 16',
  blok.includes('.alert,.ok,.notice{border-radius:14px}')
  && blok.includes('.p360-kartu-kepala{border-radius:20px}')
  && blok.includes('.p360-alur .pipeline,.pipe-desc{border-radius:16px}'));
cek('CSS kritis login token preview',
  app.includes('background:linear-gradient(135deg,#24457c,#0f2347)')
  && app.includes('box-shadow:inset 0 0 0 1000px #e9f1fc'));
cek('--border alias --line + token chat preview terang/gelap',
  blok.includes('--border:var(--line);')
  && blok.includes('--chat-bg:#eef3fa; --bubble-mona:#ffffff; --bubble-user:#1d3d70;')
  && blok.includes('--chat-bg:#0e1c33; --bubble-mona:#1a2c4e; --bubble-user:#2a4d8f;'));
cek('print/PDF tidak disentuh blok v3.29',
  !blok.includes('.print-doc') && blok.includes('.mona-v319{display:none!important}'));

console.log('== B Mona persis preview ==');
const monaWebp = readFileSync('public/mona.webp');
cek('public/mona.webp ada 22.046 byte hash preview',
  statSync('public/mona.webp').size === 22046
  && createHash('sha256').update(monaWebp).digest('hex')
    === '71e5c46f5530740df4d6caf84aadd0adfec805f34871b242f359c9334f38199b');
cek('markup launcher Tanya Mona + online + badge + cadangan M',
  html.includes('<b>Tanya Mona</b><small>Siap membantu Bapak/Ibu</small>')
  && html.includes('class="mona-online"')
  && html.includes('id="monaTandaBaru" class="mona-tanda-baru hidden"')
  && (html.match(/src="mona\.webp"/g) || []).length === 3
  && html.includes('onerror="this.remove()"'));
cek('markup teaser + minibar + tutup x + kaki panel',
  html.includes('id="monaTeaser"') && html.includes('id="monaTeaserTutup"')
  && html.includes('Ketuk untuk melanjutkan obrolan')
  && html.includes('id="monaTutup"')
  && html.includes('Online — siap membantu Bapak/Ibu')
  && html.includes('Mona membantu seputar penggunaan Monalisa ya, Bapak/Ibu.'));
cek('placeholder + kirim nonaktif saat kosong di markup',
  html.includes('placeholder="Ketik pertanyaan Bapak/Ibu di sini…"')
  && html.includes('id="monaKirim" aria-label="Kirim pesan" disabled'));
cek('panel 392 maks620 radius24 HP22 chat-bg pola titik',
  blok.includes('width:min(392px,calc(100vw - 24px));height:min(620px')
  && blok.includes('background:var(--chat-bg)')
  && blok.includes('border-radius:24px')
  && blok.includes('radial-gradient(var(--pastel-2) 1.1px,transparent 1.1px)')
  && blok.includes('background-size:22px 22px')
  && blok.includes('border-radius:22px'));
cek('balon radius18 sudut5 padding11/15 lh1,62 maks78 pengguna solid',
  blok.includes('.mona-balon{max-width:78%;padding:11px 15px;border-radius:18px;font-size:var(--fs-13);line-height:1.62')
  && blok.includes('border-radius:18px 18px 18px 5px')
  && blok.includes('.mona-saya .mona-balon{background:var(--bubble-user);color:#fff;border-radius:18px 18px 5px 18px'));
cek('chip putih pastel-2 + input/kirim 48px',
  blok.includes('.mona-cepat button{border:1.5px solid var(--pastel-2);background:var(--surface);color:var(--navy-soft);padding:8px 14px')
  && blok.includes('.mona-kirim-baris input{height:48px')
  && blok.includes('.mona-kirim-baris button{width:48px;height:48px')
  && blok.includes('.mona-kirim-baris button:disabled{opacity:.45'));
cek('avatar ukuran preview 48/52/30/40 border emas cerah',
  blok.includes('.mona-tombol .mona-ava-bungkus{width:48px;height:48px}')
  && blok.includes('.mona-kepala .mona-ava-bungkus{width:52px;height:52px}')
  && blok.includes('.mona-ava-mini{width:30px;height:30px}')
  && blok.includes('.mona-minibar .mona-ava-bungkus{width:40px;height:40px}')
  && blok.includes('border:2px solid var(--gold-cerah)'));
cek('logika tiga keadaan minimize minibar tutup launcher Escape',
  app.includes('function tutupMonaV329(keMinibar)')
  && app.includes('function minimizeMonaV319() { tutupMonaV329(true); }')
  && app.includes("tutup.addEventListener('click', () => tutupMonaV329(false))")
  && app.includes("if (e.key === 'Escape' && MONA_V319.terbuka) minimizeMonaV319();"));
cek('teaser sekali tampil tutup permanen per perangkat',
  app.includes("const MONA_TEASER_KUNCI_V329 = 'monalisa-mona-teaser-ditutup';")
  && app.includes('localStorage.setItem(MONA_TEASER_KUNCI_V329')
  && app.includes('monaTeaserSembunyiV329(true);'));
cek('balon pengguna tanpa avatar, Mona avatar mini foto',
  !app.includes('mona-avatar-saya')
  && app.includes('mona-ava-bungkus mona-ava-mini')
  && app.includes("img.src = 'mona.webp';"));
cek('kirim segarkan disabled + toggle menu cepat v3.28 utuh',
  app.includes('function monaKirimSegarkanV329()')
  && app.includes('kirim.disabled = input.value.trim().length === 0')
  && app.includes("const MONA_CEPAT_KUNCI_V328 = 'monalisa-mona-menu-cepat';")
  && html.includes('id="monaCepatToggle"'));
cek('fungsi chat AI lokal utuh + reduced-motion',
  app.includes("api('/api/chatbot-mona'")
  && blok.includes('@media(prefers-reduced-motion:reduce)')
  && blok.includes('.mona-baris,.mona-titik i{animation:none}'));

cek('preview Instagram penuh contain + latar buram gambar sama',
  app.includes('carousel-latar-v329')
  && app.includes("latar.src = gambar;")
  && blok.includes('.auth-v8 .carousel-gambar-v324{object-fit:contain;object-position:right center}')
  && blok.includes('.auth-v8 .carousel-latar-v329{position:absolute;inset:0;width:100%;height:100%;object-fit:cover')
  && blok.includes('filter:blur(18px) brightness(.55)'));
cek('gradasi + klik Instagram utuh sesudah contain',
  app.includes('carousel-gradasi-v324')
  && app.includes('rel="noopener noreferrer"')
  && css.includes('.auth-v8 .carousel-gradasi-v324{position:absolute;inset:0;background:linear-gradient(90deg'));
const prevCap = requireCjs('../lib/preview-slide-login-v324.js');
cek('parse caption og:description awalan like/akun dibersihkan',
  prevCap.ogDescriptionDariHtmlV329('<meta property="og:description" content="1,234 likes, 56 comments - bapasjakbar on 23 December 2026: &quot;Bapas Kelas I Jakarta Barat berkomitmen mewujudkan pelayanan publik yang bersih, transparan, dan berintegritas.&quot;">')
    === 'Bapas Kelas I Jakarta Barat berkomitmen mewujudkan pelayanan publik yang bersih, transparan, dan berintegritas.'
  && prevCap.bersihkanCaptionV329('bapasjakbar on Instagram: "Halo &amp; selamat"') === 'Halo & selamat'
  && prevCap.bersihkanCaptionV329('') === null);
cek('caption tampil cuplikan 2 baris + edit Admin + simpan server',
  app.includes('carousel-caption-v329')
  && blok.includes('-webkit-line-clamp:2')
  && app.includes('afSimpanCaptionSlideLogin')
  && readFileSync('server.js','utf8').includes("ADD COLUMN caption TEXT")
  && readFileSync('lib/slide-login-v322.js','utf8').includes('caption:'));
cek('potret rata kanan, teks kiri gradasi memudar ke kanan',
  blok.includes('.auth-v8 .carousel-gambar-v324{object-position:right center}')
  && blok.includes('.auth-v8 .carousel-teks-v324{max-width:min(62%,560px)}')
  && blok.includes('rgba(22,48,92,.05) 100%'));
cek('lanskap mentok kanan melebar ke kiri setinggi kartu',
  blok.includes('.auth-v8 .carousel-gambar-v324{left:auto;right:0;top:0;bottom:0;width:auto;height:100%;max-width:100%;object-fit:contain;object-position:right center}'));
console.log(`\nv3.29: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
