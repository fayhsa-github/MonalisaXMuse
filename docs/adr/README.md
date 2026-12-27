# ADR — Keputusan Arsitektur & Aturan Monalisa

Catatan keputusan besar yang sudah final beserta alasannya,
supaya tidak diperdebatkan ulang tiap paket. Aturan hidup
lengkapnya tetap di `AGENTS.md`; riwayat per versi di
`AGENTS-arsip-riwayat.md`; istilah di `GLOSSARY.md`.

Keputusan baru yang mengubah salah satu ADR di bawah ini
dicatat sebagai ADR baru yang menggantikannya (status ADR
lama diubah menjadi 'Digantikan ADR-XXXX'), bukan diedit
diam-diam.

- [ADR 0001 — Sistem tidak mengambil keputusan hukum](0001-sistem-tidak-mengambil-keputusan-hukum.md) — Berlaku sejak awal proyek (1 Des 2026)
- [ADR 0002 — Status klien murni turunan, tidak pernah manual](0002-status-turunan-tidak-manual.md) — Berlaku (dipertegas v2.19 Ditolak Sidang TPP)
- [ADR 0003 — Satu pekerjaan, satu pintu](0003-satu-pekerjaan-satu-pintu.md) — Berlaku
- [ADR 0004 — Satu klien satu nomor register seumur hidup](0004-satu-klien-satu-nomor-register.md) — Berlaku (format v2.22)
- [ADR 0005 — Hak akses ditegakkan server, PK hanya caseload-nya](0005-hak-akses-server-side-caseload.md) — Berlaku
- [ADR 0006 — Data klien lokal dan rahasia; tidak ikut GitHub](0006-data-klien-lokal-dan-rahasia.md) — Berlaku
- [ADR 0007 — Push, pull/restart, dan apply data masing-masing atas kata Fayhsa](0007-push-dan-apply-atas-kata-fayhsa.md) — Berlaku
- [ADR 0008 — Tanggal bisnis asli; fakta surat sumber tetap manual](0008-tanggal-bisnis-dan-fakta-surat-manual.md) — Berlaku
- [ADR 0009 — Semua PK sama, tanpa golongan Anak/Dewasa](0009-semua-pk-sama-tanpa-anak-dewasa.md) — Berlaku (v2.33)
- [ADR 0010 — AI lokal bawaan; gagal jujur, tidak dialihkan diam-diam](0010-ai-lokal-bawaan-tidak-dialihkan-diam-diam.md) — Berlaku (siaga terus atas kata Fayhsa)
- [ADR 0011 — WhatsApp pengiriman tetap Fonnte; gateway sendiri cadangan](0011-whatsapp-fonnte-gateway-cadangan.md) — Berlaku (keputusan Fayhsa 25 Des 2026)
- [ADR 0012 — Landing ELBAR publik tanpa nama Monalisa](0012-landing-publik-tanpa-monalisa.md) — Berlaku (live root elbar.my.id 24 Des 2026)
- [ADR 0013 — Paket kecil, test otomatis + cek cepat, tanpa Playwright](0013-paket-kecil-test-tanpa-playwright.md) — Berlaku (Playwright dihentikan Fayhsa 16 Des 2026)
- [ADR 0014 — Disiplin paket Superpowers ringan](0014-disiplin-paket-superpowers-ringan.md) — Berlaku (disetujui Fayhsa 27 Des 2026)
