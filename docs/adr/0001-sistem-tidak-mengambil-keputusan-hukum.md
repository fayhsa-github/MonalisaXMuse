# ADR 0001 — Sistem tidak mengambil keputusan hukum

- Status: Berlaku sejak awal proyek (1 Des 2026)
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Monalisa dibangun untuk meringankan kerja Bapas, tetapi penilaian Litmas, keputusan PB/CB/CMB, anev, Sidang TPP, dan tanda tangan adalah kewenangan manusia berwenang.

## Keputusan

Monalisa hanya menggantikan kerja administratif/teknis Kasubsi: pencatatan, alur, pengingat, template, tracking. AI (Mona, Sempurnakan Kalimat) tidak menilai klien dan tidak menjawab pertanyaan hukum.

## Konsekuensi

Fitur baru yang menyentuh penilaian/keputusan harus berhenti di menyiapkan data dan dokumen; tombol keputusan tetap manusia. Usulan yang membuat sistem 'memutuskan' ditolak tanpa perlu diperdebatkan ulang.
