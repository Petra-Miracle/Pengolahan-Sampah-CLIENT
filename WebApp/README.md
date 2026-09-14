# WebApp -- Skeleton Sistem Klasifikasi Sampah

Skeleton implementasi web custom (frontend HTML/CSS/JS + backend
FastAPI) sesuai `ROADMAP-PEMBANGUNAN-SISTEM.md`. Model klasifikasi di
sini masih **dummy** (lihat `backend/model/classifier.py`) sehingga
alur lengkap -- ambil foto dari kamera atau upload, kirim ke backend,
tampilkan hasil, kirim feedback -- sudah bisa didemokan sebelum model
asli (Fase 1 roadmap) selesai dilatih.

## Struktur

```
WebApp/
  backend/
    main.py              # FastAPI app + endpoint
    model/
      classifier.py      # Logika klasifikasi (DUMMY, ganti dengan model asli nanti)
    data/
      feedback.jsonl      # Log feedback pengguna (dibuat otomatis)
    requirements.txt
  frontend/
    index.html
    style.css
    app.js
    config.js             # URL backend, ubah saat deploy
```

## Menjalankan secara lokal

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend jalan di `http://localhost:8000`. Dokumentasi endpoint
otomatis di `http://localhost:8000/docs`.

### 2. Frontend

Buka folder `frontend` dengan static server sederhana (akses kamera
lewat `file://` bisa bermasalah di sebagian browser):

```bash
cd frontend
python -m http.server 5500
```

Lalu buka `http://localhost:5500` di browser. `config.js` sudah
diarahkan ke `http://localhost:8000` secara default.

## Mengganti model dummy dengan model asli (setelah Fase 1 selesai)

Edit `backend/model/classifier.py`:
1. Load `model.pkl` + `label_encoder.pkl` (hasil `joblib.dump` dari
   Colab) sekali di level modul, bukan di dalam fungsi.
2. Ganti isi `classify_image()` supaya memanggil fungsi ekstraksi
   fitur (warna, GLCM tekstur, bentuk) yang **identik** dengan yang
   dipakai saat training -- lihat catatan di
   `../Roadmap/ROADMAP-PEMBANGUNAN-SISTEM.md` baris 53.
3. Pertahankan bentuk dictionary yang dikembalikan (`kelas`, `label`,
   `warna_tempat_sampah`, `deskripsi`, `confidence`, `mask_url`) supaya
   frontend tidak perlu diubah.

## Yang masih perlu dikerjakan sebelum production

- Backend: batasi `allow_origins` di CORS ke domain frontend asli
  (saat ini `*` untuk memudahkan development).
- Backend: pindahkan `feedback.jsonl` ke penyimpanan persisten kalau
  di-deploy ke platform dengan filesystem ephemeral.
- Frontend: tambahkan notice privasi singkat sebelum kamera
  diaktifkan (lihat catatan analisis roadmap).
- Deployment: pilih hosting untuk backend (mis. Render/Railway/VPS
  kampus) dan frontend (mis. GitHub Pages/Netlify), lalu update
  `config.js`.
