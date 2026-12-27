# ADR 0010 — AI lokal bawaan; gagal jujur, tidak dialihkan diam-diam

- Status: Berlaku (siaga terus atas kata Fayhsa)
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Data klien tidak boleh pergi ke layanan luar tanpa keputusan sadar; tingkat gratis Google dipakai pengembangan dan bisa ditinjau manusia.

## Keputusan

Bawaan AI Lokal Qwen3-8B + llama.cpp di PC (127.0.0.1, siaga selama saklar aktif). Google API hanya bila Admin TU memilih, key server-side tersamar, `store:false`. AI lokal gagal = 503 jujur. Saran wajib lapor khusus lokal. Mona tetap AI lokal dan datanya dari server sesuai hak akses.

## Konsekuensi

Jangan menambah fallback diam-diam antarpenyedia. Perluasan Mona = prompt/contoh/pemeriksa/lingkup, bukan melatih ulang bobot.
