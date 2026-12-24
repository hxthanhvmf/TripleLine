/* Service worker của Triple Line: lưu game vào máy để chơi offline.
 * Chiến lược: có bản lưu thì dùng ngay (mở nhanh, offline được) và âm thầm tải bản mới về cho lần mở sau.
 * Chỉ cần đổi CACHE (v1 -> v2...) khi bạn thêm/bớt tệp trong ASSETS; sửa index.html thì KHÔNG cần đổi. */
const CACHE = "tripleline-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    const refresh = fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
        return res;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(refresh); // cập nhật nền, lần mở sau sẽ dùng bản mới
      return cached;
    }
    const res = await refresh;
    if (res) return res;
    // Offline và chưa có trong bộ nhớ: với trang thì trả về game
    if (req.mode === "navigate") {
      const fallback = await cache.match("./index.html");
      if (fallback) return fallback;
    }
    return Response.error();
  })());
});
