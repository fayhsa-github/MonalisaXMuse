/* v4.83 — service worker Web Push Monalisa (Fayhsa 31 Des
   2026): hanya menerima notifikasi umum petugas (chat anev,
   validasi wajib lapor kiosk) dan membuka Monalisa saat
   diketuk. TANPA cache halaman/data — Monalisa selalu
   memuat dari server (data sensitif tidak disimpan di HP). */
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  const judul = d.judul || 'MONALISA';
  e.waitUntil(self.registration.showNotification(judul, {
    body: d.isi || 'Ada pemberitahuan baru di Monalisa.',
    icon: '/logo-mark.svg',
    badge: '/logo-mark.svg',
    tag: d.tag || 'monalisa',
    renotify: true,
    data: { url: d.url || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const tujuan = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const daftar = await self.clients.matchAll({
      type: 'window', includeUncontrolled: true });
    for (const klien of daftar) {
      if ('focus' in klien) {
        try { await klien.navigate(tujuan); } catch (err) {}
        return klien.focus();
      }
    }
    return self.clients.openWindow(tujuan);
  })());
});
