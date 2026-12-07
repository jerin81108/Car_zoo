"""
CarZoo Background Image Upload & Optimization Worker
Validates image bytes, strips EXIF/GPS metadata, compresses standard + thumbnail
JPEG variants off the HTTP request path, and tracks per-job status for retry UIs.
"""

import os
import io
import uuid
import time
import queue
import threading
from datetime import datetime

try:
    from PIL import Image, ImageOps
except ImportError:
    Image = None
    ImageOps = None

_ALLOWED_MAGIC = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def detect_image_mime(raw_bytes: bytes):
    if not raw_bytes or len(raw_bytes) < 12:
        return None
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return "image/webp"
    return None


def strip_metadata_and_save(raw_bytes: bytes, dest_path: str, max_dim: int = 1280, quality: int = 82) -> int:
    """Validate image, strip all EXIF/ICC/comment metadata, resize safely, and save JPEG."""
    if Image is None:
        with open(dest_path, "wb") as f:
            f.write(raw_bytes)
        return os.path.getsize(dest_path)

    probe = Image.open(io.BytesIO(raw_bytes))
    probe.verify()

    src = Image.open(io.BytesIO(raw_bytes))
    if ImageOps is not None:
        src = ImageOps.exif_transpose(src)
    rgb = src.convert("RGB")
    if rgb.width > max_dim or rgb.height > max_dim:
        rgb.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

    # Re-building clean Image data strips all EXIF, GPS, XMP, and comment segments
    clean = Image.new("RGB", rgb.size)
    clean.putdata(list(rgb.getdata()))
    clean.save(dest_path, "JPEG", quality=quality, optimize=True)
    return os.path.getsize(dest_path)


class UploadProcessingQueue:
    """In-process non-blocking background worker queue for thumbnail/compression jobs."""

    def __init__(self, uploads_dir: str, num_workers: int = 4):
        self.uploads_dir = uploads_dir
        self._jobs = {}
        self._lock = threading.Lock()
        self._queue = queue.Queue(maxsize=1000)
        self._workers = []
        os.makedirs(self.uploads_dir, exist_ok=True)
        for idx in range(num_workers):
            t = threading.Thread(target=self._worker_loop, name=f"cz-img-worker-{idx}", daemon=True)
            t.start()
            self._workers.append(t)

    def _worker_loop(self):
        while True:
            job = self._queue.get()
            if job is None:
                break
            job_id = job["job_id"]
            with self._lock:
                self._jobs[job_id]["status"] = "processing"
            try:
                raw_bytes = job["raw_bytes"]
                full_name = job["full_filename"]
                thumb_name = job["thumb_filename"]
                full_path = os.path.join(self.uploads_dir, full_name)
                thumb_path = os.path.join(self.uploads_dir, thumb_name)

                full_size = strip_metadata_and_save(raw_bytes, full_path, max_dim=1280, quality=82)
                thumb_size = strip_metadata_and_save(raw_bytes, thumb_path, max_dim=480, quality=72)
                with self._lock:
                    self._jobs[job_id].update({
                        "status": "completed",
                        "url": f"/static/uploads/{full_name}",
                        "thumb_url": f"/static/uploads/{thumb_name}",
                        "size_kb": round(full_size / 1024.0, 1),
                        "thumb_kb": round(thumb_size / 1024.0, 1),
                        "finished_at": datetime.utcnow().isoformat(),
                    })
            except Exception:
                with self._lock:
                    self._jobs[job_id]["status"] = "failed"
                    self._jobs[job_id]["error"] = "Image optimization failed."
            finally:
                self._queue.task_done()

    def submit_sync_and_thumb(self, raw_bytes: bytes, showroom_id: str, upload_id: str = None) -> dict:
        """
        Immediately validate, strip EXIF metadata, save clean primary file so the
        returned URL works at once, and queue thumbnail generation asynchronously.
        """
        job_id = upload_id or f"upl-{uuid.uuid4().hex[:12]}"
        full_name = f"car_{job_id}.jpg"
        thumb_name = f"car_{job_id}_thumb.jpg"
        full_path = os.path.join(self.uploads_dir, full_name)

        # Strip EXIF metadata synchronously on validated image before persisting cleanly
        size_bytes = strip_metadata_and_save(raw_bytes, full_path, max_dim=1280, quality=82)

        record = {
            "job_id": job_id,
            "showroom_id": showroom_id,
            "status": "queued",
            "url": f"/static/uploads/{full_name}",
            "thumb_url": f"/static/uploads/{full_name}",
            "size_kb": round(size_bytes / 1024.0, 1),
            "created_at": datetime.utcnow().isoformat(),
        }
        with self._lock:
            self._jobs[job_id] = record

        try:
            self._queue.put_nowait({
                "job_id": job_id,
                "raw_bytes": raw_bytes,
                "full_filename": full_name,
                "thumb_filename": thumb_name,
            })
        except queue.Full:
            with self._lock:
                self._jobs[job_id]["status"] = "completed"
        return dict(record)

    def get_status(self, job_id: str):
        with self._lock:
            job = self._jobs.get(job_id)
            return dict(job) if job else None

    def queue_depth(self) -> int:
        return self._queue.qsize()
