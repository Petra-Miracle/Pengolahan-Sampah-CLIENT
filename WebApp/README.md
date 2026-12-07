# WebApp -- Frontend Sistem Klasifikasi Sampah

Frontend custom (HTML/CSS/JS, tanpa framework) sesuai
`../Roadmap/ROADMAP-PEMBANGUNAN-SISTEM.md`. Alur lengkap -- ambil foto
dari kamera atau upload, kirim ke backend, tampilkan hasil, kirim
feedback -- sudah bisa didemokan.

**Backend-nya sudah dipisah ke repo sendiri** (`Pengolahan-Sampah-BACKEND`,
bukan lagi folder `backend/` di repo ini) supaya bisa dideploy langsung
sebagai Vercel Function Python. Lihat README di repo itu untuk detail
backend (model dummy, endpoint, env var, cara deploy).

## Struktur

```
WebApp/
  frontend/
    index.html
    style.css
    app.js
    config.js             # API_BASE_URL -> URL backend, ubah saat deploy
```

## Menjalankan secara lokal

Jalankan backend dari repo `Pengolahan-Sampah-BACKEND` secara terpisah
dulu (`uvicorn main:app --reload`, default di `http://localhost:8000`),
lalu jalankan frontend ini dengan static server sederhana (akses kamera
lewat `file://` bisa bermasalah di sebagian browser):

```bash
cd frontend
python -m http.server 5500
```

Lalu buka `http://localhost:5500` di browser. `config.js` sudah
diarahkan ke `http://localhost:8000` secara default, dan backend
(secara default, lihat README backend) sudah mengizinkan origin
`http://localhost:5500` lewat CORS untuk pengembangan lokal.

## Deploy ke Vercel

1. Pastikan commit frontend ini sudah di-push ke GitHub (repo
   `Prototype-Image-Processing`).
2. Di dashboard Vercel: **Add New -> Project**, import repo ini.
   Set **Root Directory** ke `Project-Prototype/WebApp/frontend`
   (karena repo ini berisi banyak folder lain, bukan cuma frontend).
   Tidak perlu build command -- HTML/CSS/JS statis, framework preset
   boleh dibiarkan "Other".
3. Setelah live, edit `frontend/config.js` -> `API_BASE_URL` ke URL
   backend yang sudah live di Vercel (repo `Pengolahan-Sampah-BACKEND`),
   commit, push -- Vercel akan auto-redeploy.
4. Di project backend, set env var `ALLOWED_ORIGINS` ke URL frontend
   yang baru live ini (lihat README backend).

## Status implementasi vs rencana production

- [X] Backend: CORS dibatasi lewat `ALLOWED_ORIGINS` (bukan wildcard `*`) -- lihat repo backend.
- [X] Backend: feedback disimpan permanen di Postgres (Neon, lewat `DATABASE_URL`) ketika dideploy ke Vercel, fallback SQLite untuk dev lokal -- lihat repo backend.
- [X] Frontend: notice privasi singkat sudah ditambahkan di atas tombol "Aktifkan Kamera" (lihat `panel-camera` di `index.html`).
- [ ] Deployment: **belum dieksekusi** -- backend sudah disiapkan di repo `Pengolahan-Sampah-BACKEND` (siap dihubungkan ke GitHub + Vercel), frontend di repo ini siap di-deploy sebagai project Vercel terpisah. Langkah deploy aktual (buat repo GitHub baru untuk backend, import ke Vercel, pasang integrasi Neon) masih perlu dieksekusi oleh kelompok karena menyangkut akun pribadi.
