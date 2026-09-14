// Logika frontend -- skeleton Fase 2/3 roadmap.
// Tidak pakai framework, murni HTML/CSS/JS, supaya mudah dipahami dan
// gampang di-hosting statis (mis. GitHub Pages / Netlify) terpisah
// dari backend.

const els = {
  btnModeCamera: document.getElementById("btn-mode-camera"),
  btnModeUpload: document.getElementById("btn-mode-upload"),
  panelCamera: document.getElementById("panel-camera"),
  panelUpload: document.getElementById("panel-upload"),
  video: document.getElementById("video-preview"),
  canvas: document.getElementById("canvas-capture"),
  btnStartCamera: document.getElementById("btn-start-camera"),
  btnCapture: document.getElementById("btn-capture"),
  cameraError: document.getElementById("camera-error"),
  inputFile: document.getElementById("input-file"),
  previewSection: document.getElementById("preview-section"),
  previewImage: document.getElementById("preview-image"),
  btnClassify: document.getElementById("btn-classify"),
  btnReset: document.getElementById("btn-reset"),
  loadingSection: document.getElementById("loading-section"),
  resultSection: document.getElementById("result-section"),
  resultWarna: document.getElementById("result-warna"),
  resultLabel: document.getElementById("result-label"),
  resultConfidence: document.getElementById("result-confidence"),
  resultDeskripsi: document.getElementById("result-deskripsi"),
  resultMask: document.getElementById("result-mask"),
  btnFeedbackYa: document.getElementById("btn-feedback-ya"),
  btnFeedbackTidak: document.getElementById("btn-feedback-tidak"),
  feedbackThanks: document.getElementById("feedback-thanks"),
  globalError: document.getElementById("global-error"),
};

let mediaStream = null;
let currentBlob = null;
let currentPredictionId = null;

function showError(message) {
  els.globalError.textContent = message;
  els.globalError.hidden = false;
}

function clearError() {
  els.globalError.hidden = true;
}

// ---------- Toggle mode kamera / upload ----------

function setMode(mode) {
  const isCamera = mode === "camera";
  els.btnModeCamera.classList.toggle("active", isCamera);
  els.btnModeUpload.classList.toggle("active", !isCamera);
  els.btnModeCamera.setAttribute("aria-selected", String(isCamera));
  els.btnModeUpload.setAttribute("aria-selected", String(!isCamera));
  els.panelCamera.hidden = !isCamera;
  els.panelUpload.hidden = isCamera;

  if (!isCamera) {
    stopCamera();
  }
}

els.btnModeCamera.addEventListener("click", () => setMode("camera"));
els.btnModeUpload.addEventListener("click", () => setMode("upload"));

// ---------- Kamera ----------

async function startCamera() {
  clearError();
  els.cameraError.hidden = true;
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
    els.video.srcObject = mediaStream;
    els.btnCapture.disabled = false;
  } catch (err) {
    els.cameraError.textContent =
      "Tidak bisa mengakses kamera. Pastikan izin kamera diberikan, atau gunakan opsi Upload Foto.";
    els.cameraError.hidden = false;
  }
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  els.btnCapture.disabled = true;
}

els.btnStartCamera.addEventListener("click", startCamera);

els.btnCapture.addEventListener("click", () => {
  const { video, canvas } = els;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  canvas.toBlob((blob) => {
    if (blob) {
      setPreview(blob);
    }
  }, "image/jpeg", 0.92);
});

// ---------- Upload file ----------

els.inputFile.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) {
    setPreview(file);
  }
});

// ---------- Preview & klasifikasi ----------

function setPreview(blob) {
  currentBlob = blob;
  els.previewImage.src = URL.createObjectURL(blob);
  els.previewSection.hidden = false;
  els.resultSection.hidden = true;
  clearError();
  els.previewSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

els.btnReset.addEventListener("click", () => {
  currentBlob = null;
  els.previewSection.hidden = true;
  els.resultSection.hidden = true;
  els.inputFile.value = "";
});

els.btnClassify.addEventListener("click", async () => {
  if (!currentBlob) return;
  clearError();
  els.previewSection.hidden = true;
  els.loadingSection.hidden = false;

  try {
    const formData = new FormData();
    formData.append("file", currentBlob, "foto.jpg");

    const response = await fetch(`${API_BASE_URL}/api/classify`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const detail = await safeReadDetail(response);
      throw new Error(detail || `Server error (${response.status})`);
    }

    const data = await response.json();
    showResult(data);
  } catch (err) {
    showError(
      `Gagal menghubungi server klasifikasi: ${err.message}. Pastikan backend sudah berjalan di ${API_BASE_URL}.`
    );
    els.previewSection.hidden = false;
  } finally {
    els.loadingSection.hidden = true;
  }
});

async function safeReadDetail(response) {
  try {
    const body = await response.json();
    return body.detail;
  } catch {
    return null;
  }
}

function showResult(data) {
  currentPredictionId = data.id_prediksi || null;

  els.resultLabel.textContent = data.label || "-";
  els.resultConfidence.textContent = `Tingkat keyakinan: ${Math.round(
    (data.confidence || 0) * 100
  )}%`;
  els.resultDeskripsi.textContent = data.deskripsi || "";

  els.resultWarna.className = "result-badge";
  const warna = (data.warna_tempat_sampah || "").toLowerCase();
  if (warna.includes("hijau")) els.resultWarna.classList.add("warna-hijau");
  else if (warna.includes("kuning")) els.resultWarna.classList.add("warna-kuning");
  else if (warna.includes("merah")) els.resultWarna.classList.add("warna-merah");

  if (data.mask_url) {
    els.resultMask.src = data.mask_url;
    els.resultMask.hidden = false;
  } else {
    els.resultMask.hidden = true;
  }

  els.feedbackThanks.hidden = true;
  els.btnFeedbackYa.disabled = false;
  els.btnFeedbackTidak.disabled = false;

  els.resultSection.hidden = false;
  els.resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Feedback ----------

async function sendFeedback(benar) {
  if (!currentPredictionId) return;
  els.btnFeedbackYa.disabled = true;
  els.btnFeedbackTidak.disabled = true;
  try {
    await fetch(`${API_BASE_URL}/api/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id_prediksi: currentPredictionId, benar }),
    });
    els.feedbackThanks.hidden = false;
  } catch {
    // Kegagalan kirim feedback tidak kritis untuk alur utama -- diamkan
    // di UI, cukup biarkan tombol aktif lagi supaya bisa dicoba ulang.
    els.btnFeedbackYa.disabled = false;
    els.btnFeedbackTidak.disabled = false;
  }
}

els.btnFeedbackYa.addEventListener("click", () => sendFeedback(true));
els.btnFeedbackTidak.addEventListener("click", () => sendFeedback(false));
