2

# Roadmap Pengembangan Sistem Web Klasifikasi Sampah

**Tujuan:** membangun sistem web yang bisa diakses publik, di mana pengguna umum (bukan cuma anggota kelompok) bisa memindai sampah mereka sendiri lewat kamera HP/laptop atau upload foto, lalu langsung mendapat hasil klasifikasi jenisnya secara otomatis.

**Perubahan arah (2026-09-14):** stack web app diganti dari Streamlit menjadi **frontend custom (HTML/CSS/JS) + backend API (FastAPI)**, supaya tampilan lebih bisa dikontrol dan backend bisa dipakai ulang lewat REST API. Skeleton-nya sudah dibangun di `Project-Prototype/WebApp/` — lihat Fase 0.

**Perubahan arah (2026-12-06):** backend dipisah ke repo tersendiri (`Pengolahan-Sampah-BACKEND`, folder `WebApp/backend/` yang lama sudah dihapus dari repo ini) supaya bisa dideploy sebagai **Vercel Function (Python)**. Frontend (`WebApp/frontend/`) tetap di repo ini, dideploy sebagai project Vercel terpisah. Penyimpanan feedback diganti dari file lokal ke **Postgres (Neon, lewat Vercel Marketplace)** karena Vercel Function tidak punya disk persisten; fallback SQLite tetap dipakai untuk development lokal.

---

## Gambaran Arsitektur

```
Pengguna (browser, kamera HP/laptop)
        |
        v
  Frontend (HTML/CSS/JS statis)
        |  fetch() ke REST API
        v
  Backend API (FastAPI)
        |
        v
Preprocessing -> Segmentasi -> Ekstraksi Fitur -> Model Klasifikasi
        |
        v
  Hasil (JSON) ditampilkan ke pengguna di frontend
```

Model dilatih sekali di Colab, lalu di-export (`model.pkl` + `label_encoder.pkl`) dan di-load oleh backend API tanpa perlu training ulang setiap ada pengguna baru. Frontend dan backend bisa di-deploy terpisah (frontend statis, backend sebagai service Python).

---

## Fase 0 — Fondasi (sudah berjalan)

- [X] Riset landasan teori (15 paper pendukung)
- [X] Rancang pipeline: preprocessing -> segmentasi -> ekstraksi fitur -> klasifikasi
- [X] Skeleton web app custom (`WebApp/backend` FastAPI + `WebApp/frontend` HTML/CSS/JS) — alur kamera/upload -> API -> hasil -> feedback sudah jalan end-to-end dengan model **dummy** (lihat `WebApp/backend/model/classifier.py`)
- [ ] Training model final di Colab
- [ ] ~~Prototype Streamlit~~ — digantikan skeleton web custom di atas

---

## Fase 1 — Dataset & Model (Minggu 1-2)

**Tujuan:** punya model yang sudah teruji dan siap dipakai di backend API.

- [ ] Gabungkan dataset publik + data original (foto sendiri), proporsi seimbang tiap kelas
- [ ] Cek lisensi dataset publik yang dipakai — pastikan boleh dipakai & didistribusikan ulang untuk sistem yang diakses publik
- [ ] Jalankan preprocessing & ekstraksi fitur (warna, tekstur GLCM, bentuk) di Colab
- [ ] Tambahkan augmentasi data (rotasi, brightness, crop) supaya model lebih tahan terhadap variasi pencahayaan/background dunia nyata
- [ ] Split data latih/uji secara **stratified**, pakai **k-fold cross-validation** supaya perbandingan antar model adil
- [ ] Training KNN, SVM, dan Random Forest, dengan **hyperparameter tuning** (GridSearch/RandomSearch) tiap model
- [ ] Bandingkan akurasi, precision, recall tiap model — pilih yang terbaik
- [ ] Export model (`joblib.dump`) beserta label encoder-nya, cek ukuran file (< 25 MB supaya aman untuk push ke GitHub tanpa Git LFS)

**Deliverable:** `model.pkl`, `label_encoder.pkl`, laporan evaluasi (confusion matrix + akurasi + hasil cross-validation)

---

## Fase 2 — Fungsi Inti Backend API (Minggu 2-3)

**Tujuan:** backend API bisa menerima gambar dan mengeluarkan prediksi dengan benar di komputer sendiri (localhost), menggantikan model dummy di skeleton Fase 0.

- [ ] Ganti isi `classify_image()` di `WebApp/backend/model/classifier.py` dari dummy menjadi model asli: load `model.pkl` + `label_encoder.pkl` sekali saat startup (bukan tiap request)
- [ ] Pastikan fungsi ekstraksi fitur di backend **identik** dengan yang dipakai saat training di Colab — ini poin paling rawan bug (prediksi backend tidak cocok dengan hasil evaluasi Colab kalau ada perbedaan sekecil apa pun)
- [ ] Pertahankan kontrak response API yang sudah ada di skeleton (`kelas`, `label`, `warna_tempat_sampah`, `deskripsi`, `confidence`, `mask_url`) supaya frontend tidak perlu diubah
- [ ] Isi `mask_url` dengan hasil visualisasi segmentasi
- [ ] Uji input dari kamera dan dari upload file lewat frontend yang sudah ada
- [ ] Uji dengan berbagai kondisi pencahayaan & background untuk lihat kestabilan segmentasi
- [ ] Tulis test otomatis sederhana yang membandingkan output ekstraksi fitur backend vs Colab pada beberapa gambar sample, supaya penyimpangan ketahuan lebih awal

**Deliverable:** backend API berjalan lancar secara lokal dengan model asli, prediksi konsisten dengan hasil di Colab

---

## Fase 3 — Pengalaman Pengguna Umum / UX (Minggu 3-4)

Karena target penggunanya sekarang orang awam (bukan cuma demo internal kelompok), perlu penyesuaian supaya mudah dipakai tanpa penjelasan tambahan. Sebagian sudah ada di skeleton Fase 0, sisanya perlu ditambahkan:

- [X] Instruksi singkat di halaman utama (*"Foto satu jenis sampah dengan latar polos, pastikan pencahayaan cukup"*) — sudah ada di skeleton
- [X] Tampilkan tingkat keyakinan model (%) di samping hasil klasifikasi — sudah ada di skeleton
- [X] Tambahkan keterangan singkat tiap kelas beserta warna tempat sampah — sudah ada di skeleton
- [X] Tombol feedback sederhana *"Apakah hasil ini benar?"* (Ya/Tidak) — sudah ada di skeleton
- [ ] Tampilkan hasil segmentasi (mask) begitu `mask_url` terisi di Fase 2, supaya pengguna paham kenapa hasilnya seperti itu
- [X] Tambahkan notice privasi singkat sebelum kamera diaktifkan (foto tidak disimpan permanen / dipakai untuk apa) — sudah ditambahkan di `panel-camera` (`index.html`)
- [X] Pindahkan penyimpanan feedback dari file lokal (`feedback.jsonl`) ke penyimpanan persisten (database ringan atau Google Sheets API) supaya data tidak hilang tiap redeploy backend — sudah diganti ke SQLite (`feedback.db`), lokasi file diatur lewat env var `FEEDBACK_DB_PATH` supaya bisa diarahkan ke volume/disk persisten platform deploy
- [ ] Cek tampilan di layar HP asli (bukan cuma DevTools responsive mode) — Android Chrome dan iOS Safari, karena akses kamera browser sering berbeda perilaku di keduanya

**Deliverable:** antarmuka yang bisa dipakai orang awam tanpa perlu dijelaskan dulu, feedback tersimpan aman

---

## Fase 4 — Pengujian (Minggu 4)

- [ ] Uji fungsional: berbagai jenis sampah, pencahayaan, dan background
- [ ] Uji usability: minta 5-10 orang di luar kelompok (teman/keluarga) coba scan sampah asli mereka
- [ ] Tetapkan target kuantitatif: akurasi hasil live-test tidak boleh turun lebih dari 15% dibanding akurasi test-set di Colab — kalau turun lebih dari itu, wajib perbaikan sebelum lanjut ke Fase 5
- [ ] Catat kasus yang salah klasifikasi, cari polanya (background tertentu? kelas tertentu?)
- [ ] Perbaiki preprocessing/segmentasi atau tambah data training kalau target di atas belum tercapai

**Deliverable:** catatan hasil pengujian + daftar perbaikan yang sudah diterapkan + bukti target akurasi tercapai

---

## Fase 5 — Deployment (Minggu 5)

**Tujuan:** sistem bisa diakses lewat link, tanpa pengguna perlu install apa pun.

- [X] Siapkan backend sebagai repo tersendiri (`Pengolahan-Sampah-BACKEND`) dengan struktur file & entrypoint (`main.py`) yang dikenali otomatis oleh Vercel (zero-config Python Function) — tinggal push ke GitHub baru & import di dashboard Vercel
- [ ] Push repo backend (`Pengolahan-Sampah-BACKEND`) ke GitHub (repo baru), import ke **Vercel** sebagai project terpisah
- [ ] Pasang integrasi **Neon** (Postgres) lewat Vercel Marketplace di project backend, supaya `DATABASE_URL` otomatis terisi dan feedback tersimpan permanen
- [ ] Push seluruh project (`WebApp/`) ke repository GitHub (`Prototype-Image-Processing`), import folder `WebApp/frontend` sebagai project **Vercel** terpisah, arahkan `config.js` ke URL backend yang sudah live
- [X] Batasi `allow_origins` CORS di backend ke domain frontend yang sudah live (bukan wildcard `*` seperti di skeleton) — mekanismenya sudah siap lewat env var `ALLOWED_ORIGINS` (lihat README repo backend), tinggal diisi domain frontend asli (URL Vercel frontend) begitu sudah live
- [ ] Uji akses dari berbagai perangkat (laptop, HP Android, HP iOS) dan browser (Chrome, Safari, Firefox) — khususnya izin kamera lewat HTTPS
- [ ] (Opsional) buat QR code yang mengarah ke link web app, supaya gampang diakses saat presentasi/sidang

**Deliverable:** link web app publik (frontend + backend live) yang bisa diakses siapa saja

---

## Fase 6 — Dokumentasi & Presentasi (Minggu 5-6)

- [ ] Susun laporan akhir project (BAB 1-5)
- [ ] Update PPT dengan screenshot/demo langsung sistem yang sudah jadi
- [ ] Siapkan skenario demo untuk sidang (live scan di depan dosen)
- [ ] Siapkan rencana cadangan kalau koneksi internet bermasalah saat demo (rekam video demo sebagai backup, atau jalankan backend+frontend lokal sebagai fallback)

**Deliverable:** project siap dipresentasikan

---

## Fase 7 — Lanjutan / Opsional (setelah project selesai)

- [ ] Kumpulkan feedback dari tombol "Apakah hasil ini benar?" (sudah tersimpan persisten sejak Fase 3) untuk retraining
- [ ] Analisis kelas yang paling sering salah klasifikasi, tambah data khusus kelas tersebut
- [ ] Pertimbangkan upgrade ke deep learning (CNN/MobileNet) kalau dataset sudah jauh lebih besar
- [ ] Tambah riwayat/statistik: berapa banyak scan per kategori (kalau mau kembangkan lebih jauh)

---

## Tech Stack

| Komponen            | Tools                                              |
| ------------------- | -------------------------------------------------- |
| Ekstraksi fitur     | OpenCV, scikit-image                               |
| Model klasifikasi   | scikit-learn (KNN, SVM, Random Forest)             |
| Backend API         | FastAPI (Python)                                   |
| Frontend            | HTML, CSS, JavaScript (vanilla, tanpa framework)   |
| Deployment backend  | Render / Railway (mendukung Python + HTTPS gratis) |
| Deployment frontend | GitHub Pages / Netlify                             |
| Version control     | Git + GitHub                                       |

---

## Risiko & Mitigasi

| Risiko                                                                   | Mitigasi                                                                                                   |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Background bervariasi di dunia nyata (beda dari dataset training)        | Beri instruksi jelas soal latar polos; uji dengan banyak kondisi background; augmentasi data saat training |
| Akurasi turun saat dipakai pengguna asli dibanding saat training         | Kumpulkan data dari hasil uji coba nyata (Fase 4), tetapkan target kuantitatif, retrain model bila perlu   |
| Kualitas kamera pengguna bervariasi (resolusi, fokus)                    | Pastikan tahap resize/normalize di awal pipeline cukup toleran                                             |
| Fungsi ekstraksi fitur di backend berbeda dari Colab                     | Tulis test otomatis pembanding output, jangan hanya salin manual (Fase 2)                                  |
| Data feedback hilang karena disimpan di filesystem ephemeral saat deploy | Sudah dipindahkan ke Postgres (Neon) lewat `DATABASE_URL`, wajib dipasang saat deploy backend ke Vercel (Fase 3/5) |
| Frontend & backend di-deploy terpisah, rawan salah konfigurasi CORS/URL  | Checklist eksplisit di Fase 5: update`config.js` dan `allow_origins` sebelum dianggap selesai          |
| Koneksi internet lambat saat presentasi                                  | Siapkan versi lokal (frontend + backend) + video demo sebagai cadangan                                     |

---

## Timeline Ringkas

| Minggu | Fase   | Fokus                                       |
| ------ | ------ | ------------------------------------------- |
| —     | Fase 0 | Skeleton web app custom (selesai)           |
| 1-2    | Fase 1 | Dataset & training model                    |
| 2-3    | Fase 2 | Pasang model asli ke backend API            |
| 3-4    | Fase 3 | UX untuk pengguna umum + feedback persisten |
| 4      | Fase 4 | Pengujian dengan target akurasi kuantitatif |
| 5      | Fase 5 | Deployment (backend + frontend terpisah)    |
| 5-6    | Fase 6 | Dokumentasi & presentasi                    |
