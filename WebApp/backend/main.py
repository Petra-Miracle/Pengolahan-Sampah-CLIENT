"""
Backend API -- Sistem Klasifikasi Sampah.

Skeleton awal (Fase 2 roadmap). Endpoint klasifikasi masih memakai
model dummy (lihat model/classifier.py) supaya alur kamera/upload ->
backend -> hasil sudah bisa didemokan sebelum model asli (Fase 1)
selesai dilatih.

Jalankan lokal:
    pip install -r requirements.txt
    uvicorn main:app --reload

Dokumentasi otomatis endpoint tersedia di http://localhost:8000/docs
"""

import json
import time
import uuid
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from model.classifier import CLASSES, classify_image

BASE_DIR = Path(__file__).resolve().parent
FEEDBACK_LOG = BASE_DIR / "data" / "feedback.jsonl"
FEEDBACK_LOG.parent.mkdir(exist_ok=True)

app = FastAPI(title="API Klasifikasi Sampah", version="0.1.0-skeleton")

# TODO sebelum deploy publik: ganti allow_origins ke domain frontend asli,
# bukan wildcard "*".
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class FeedbackIn(BaseModel):
    id_prediksi: str
    benar: bool


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/classes")
def get_classes():
    """Daftar kelas sampah beserta keterangan singkatnya (untuk ditampilkan di UI)."""
    return CLASSES


@app.post("/api/classify")
async def classify(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(400, "File harus berupa gambar")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(400, "File gambar kosong")

    try:
        result = classify_image(image_bytes)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:  # pragma: no cover - guard rail untuk skeleton
        raise HTTPException(500, f"Gagal memproses gambar: {exc}") from exc

    result["id_prediksi"] = str(uuid.uuid4())
    return result


@app.post("/api/feedback")
async def feedback(payload: FeedbackIn):
    """Simpan feedback pengguna (Ya/Tidak benar) -- dipakai untuk evaluasi
    dan retraining di kemudian hari (Fase 7 roadmap).

    Catatan: disimpan ke file lokal untuk skeleton ini. Kalau nanti
    dideploy ke platform dengan filesystem ephemeral (mis. sebagian
    layanan serverless), pindahkan ke penyimpanan persisten
    (mis. Google Sheets API / database) supaya data tidak hilang tiap
    restart/redeploy.
    """
    entry = {
        "id_prediksi": payload.id_prediksi,
        "benar": payload.benar,
        "waktu": time.time(),
    }
    with FEEDBACK_LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return {"status": "tersimpan"}
