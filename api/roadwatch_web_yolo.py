"""RoadWatch v27: isolated, authenticated, pothole-only ONNX inference.

Neither the existing /detections routes nor database/mobile synchronization are modified.
This module consumes raw JPEG/PNG/WebP bytes over POST /web-yolo/infer.
"""
from __future__ import annotations

import ast
import io
import os
import threading
import time
import warnings
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query, Request
from starlette.concurrency import run_in_threadpool

from roadwatch_admin_auth import authenticate_cookie, check_origin

router = APIRouter(prefix="/web-yolo", tags=["Web YOLO / Pothole only"])
MODEL_ENV = "ROADWATCH_YOLO_MODEL"
DEFAULT_MODEL = Path(__file__).resolve().parent.parent / "models" / "best.onnx"
MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 12_000_000
POTHOLE_CLASS = 3
INPUT_SIZE = 640


def model_path() -> Path:
    return Path(os.getenv(MODEL_ENV) or DEFAULT_MODEL).expanduser().resolve()


def require_admin(request: Request, check_write_origin: bool = False) -> None:
    if not authenticate_cookie(request):
        raise HTTPException(status_code=401, detail="Administrator sign-in required")
    if check_write_origin:
        check_origin(request)


def non_max_suppression(boxes, scores, threshold: float = 0.45, limit: int = 80):
    """Input is xyxy, 1D scores. Returns selected indices."""
    import numpy as np

    if not len(boxes):
        return []
    order = np.argsort(scores)[::-1]
    selected = []
    while len(order) and len(selected) < limit:
        best = int(order[0]); selected.append(best)
        if len(order) == 1:
            break
        candidates = order[1:]
        xx1 = np.maximum(boxes[best, 0], boxes[candidates, 0])
        yy1 = np.maximum(boxes[best, 1], boxes[candidates, 1])
        xx2 = np.minimum(boxes[best, 2], boxes[candidates, 2])
        yy2 = np.minimum(boxes[best, 3], boxes[candidates, 3])
        intersection = np.maximum(0., xx2 - xx1) * np.maximum(0., yy2 - yy1)
        area_a = np.maximum(0., boxes[best, 2] - boxes[best, 0]) * np.maximum(0., boxes[best, 3] - boxes[best, 1])
        areas_b = np.maximum(0., boxes[candidates, 2] - boxes[candidates, 0]) * np.maximum(0., boxes[candidates, 3] - boxes[candidates, 1])
        union = area_a + areas_b - intersection
        iou = intersection / np.maximum(union, 1e-6)
        order = candidates[iou <= threshold]
    return selected


class PotholeInference:
    def __init__(self):
        self.session = None
        self.input_name = None
        self.loaded_path = None
        self.lock = threading.Lock()

    def status(self):
        """Report ready only when the actual ONNX model opens successfully.

        Previous versions checked only file existence and installed packages,
        so the web UI could claim 'ready' before inference could run.
        """
        path = model_path()
        error = None
        with self.lock:
            try:
                self.ensure_loaded()
            except HTTPException as exc:
                error = str(exc.detail)
            except Exception:
                error = "Model verification failed. Check the FastAPI terminal for details."
        ready = error is None
        return {
            "ready": ready,
            "model_found": path.is_file(),
            "engine_available": bool(ready),
            "model_loaded": bool(ready and self.session is not None and self.loaded_path == path),
            "engine": getattr(self, "engine_kind", "not_loaded") if ready else "unavailable",
            "target_class": "Pothole",
            "target_class_id": POTHOLE_CLASS,
            "input_size": INPUT_SIZE,
            "max_upload_mb": 8,
            "database_writes": False,
            "error": error,
        }

    def ensure_loaded(self):
        path = model_path()
        if not path.is_file():
            raise HTTPException(503, "YOLO model not found. Put best.onnx in RoadWatch_Project/models/ or set ROADWATCH_YOLO_MODEL.")
        if self.session is not None and self.loaded_path == path:
            return
        try:
            try:
                import onnxruntime as ort
            except ImportError:
                ort = None
            if ort is not None:
                session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
                actual_shape = session.get_inputs()[0].shape
                if len(actual_shape) != 4 or (actual_shape[2], actual_shape[3]) != (INPUT_SIZE, INPUT_SIZE):
                    raise ValueError("Unsupported model input; expected 640 x 640 RGB image.")
                metadata = session.get_modelmeta().custom_metadata_map
                classes = ast.literal_eval(metadata.get("names", "{}"))
                if classes.get(POTHOLE_CLASS) != "Pothole":
                    raise ValueError("Model class mapping mismatch. Expected class 3 to be Pothole.")
                self.session, self.input_name, self.engine_kind = session, session.get_inputs()[0].name, "onnxruntime"
            else:
                # OpenCV DNN handles this export well and avoids a mandatory
                # ONNX Runtime install on existing RoadWatch Windows setups.
                import cv2
                with path.open("rb") as model_file:
                    model_file.seek(max(0, path.stat().st_size - 8192))
                    metadata_tail = model_file.read()
                if b"3: 'Pothole'" not in metadata_tail:
                    raise ValueError("Model class metadata does not identify class 3 as Pothole.")
                self.session = cv2.dnn.readNetFromONNX(str(path))
                self.engine_kind, self.input_name = "opencv", None
            self.loaded_path = path
        except (ImportError, ValueError, OSError) as exc:
            raise HTTPException(503, "YOLO model couldn't load. Install requirements-web-yolo.txt and check model compatibility.") from exc
        except Exception as exc:
            raise HTTPException(503, "YOLO model initialization failed. Check the model and inference dependencies.") from exc

    def predict(self, binary: bytes, confidence: float):
        import numpy as np
        from PIL import Image, ImageOps, UnidentifiedImageError
        t0 = time.perf_counter()
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            try:
                with Image.open(io.BytesIO(binary)) as source:
                    if source.format not in {"JPEG", "PNG", "WEBP"}:
                        raise ValueError("Only JPEG, PNG and WebP images are accepted.")
                    if source.width * source.height > MAX_PIXELS:
                        raise ValueError("Image dimensions exceed the 12-megapixel safety limit.")
                    rgb = ImageOps.exif_transpose(source).convert("RGB")
            except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombWarning, Image.DecompressionBombError) as exc:
                raise HTTPException(415, str(exc) or "Invalid image") from exc
        width, height = rgb.size
        scale = min(INPUT_SIZE / width, INPUT_SIZE / height)
        scaled_w, scaled_h = max(1, round(width * scale)), max(1, round(height * scale))
        pad_x = (INPUT_SIZE - scaled_w) // 2
        pad_y = (INPUT_SIZE - scaled_h) // 2
        resized = rgb.resize((scaled_w, scaled_h), Image.Resampling.BILINEAR)
        letterbox = Image.new("RGB", (INPUT_SIZE, INPUT_SIZE), (114, 114, 114))
        letterbox.paste(resized, (pad_x, pad_y))
        tensor = np.asarray(letterbox, dtype=np.float32).transpose(2, 0, 1)[None, ...] / 255.0
        tensor = np.ascontiguousarray(tensor)

        # Serialize CPU inference on local installations to avoid starving FastAPI
        # on repeated webcam requests. Protected by the lock, no DB use.
        with self.lock:
            self.ensure_loaded()
            if self.engine_kind == "onnxruntime":
                outputs = self.session.run(None, {self.input_name: tensor})
            else:
                self.session.setInput(tensor)
                outputs = [self.session.forward()]

        predictions = np.asarray(outputs[0])
        if predictions.ndim != 3 or predictions.shape[0] != 1:
            raise HTTPException(503, "Unexpected YOLO output dimensions.")
        # This existing model exports [1, 8, 8400]: xywh + 4 class scores.
        # Accept transposed [1, 8400, 8] with the same semantics.
        if predictions.shape[1] == 8:
            rows = predictions[0].T
        elif predictions.shape[2] == 8:
            rows = predictions[0]
        else:
            raise HTTPException(503, "Unexpected YOLO class/output layout; no results fabricated.")
        rows = rows[np.isfinite(rows).all(axis=1)]
        scores = rows[:, 4 + POTHOLE_CLASS]
        # Keep the highest raw pothole score as a diagnostic. It is NOT a
        # detection, and must never be counted as one unless threshold is met.
        highest_raw_score = round(float(np.clip(scores.max(), 0, 1)), 5) if len(scores) else 0.0
        candidates = rows[scores >= confidence]
        scores = scores[scores >= confidence]
        detections = []
        if len(candidates):
            xywh = candidates[:, :4]
            boxes = np.column_stack((xywh[:, 0] - xywh[:, 2] / 2,
                                     xywh[:, 1] - xywh[:, 3] / 2,
                                     xywh[:, 0] + xywh[:, 2] / 2,
                                     xywh[:, 1] + xywh[:, 3] / 2))
            boxes[:, [0, 2]] = (boxes[:, [0, 2]] - pad_x) / scale
            boxes[:, [1, 3]] = (boxes[:, [1, 3]] - pad_y) / scale
            boxes[:, [0, 2]] = boxes[:, [0, 2]].clip(0, width)
            boxes[:, [1, 3]] = boxes[:, [1, 3]].clip(0, height)
            valid = (boxes[:, 2] > boxes[:, 0]) & (boxes[:, 3] > boxes[:, 1])
            boxes, scores = boxes[valid], scores[valid]
            for idx in non_max_suppression(boxes, scores):
                x1, y1, x2, y2 = boxes[idx]
                detections.append({
                    "class_id": POTHOLE_CLASS,
                    "label": "Pothole",
                    "confidence": round(float(scores[idx]), 5),
                    "box": [round(float(x1), 1), round(float(y1), 1), round(float(x2), 1), round(float(y2), 1)],
                })
        return {
            "detections": detections,
            "count": len(detections),
            "image_width": width,
            "image_height": height,
            "target_class": "Pothole",
            "confidence_threshold": confidence,
            "highest_raw_pothole_score": highest_raw_score,
            "inference_ms": round((time.perf_counter() - t0) * 1000, 1),
            "saved_to_database": False,
        }


_engine = PotholeInference()


@router.get("/status")
def web_yolo_status(request: Request):
    require_admin(request)
    return _engine.status()


@router.post("/infer")
async def web_yolo_infer(request: Request, confidence: float = Query(0.35, ge=0.1, le=0.95)):
    require_admin(request, check_write_origin=True)
    if request.headers.get("content-type", "").split(";")[0].lower() not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(415, "Send a JPEG, PNG or WebP image")
    try:
        declared_length = int(request.headers.get("content-length", "0"))
    except ValueError:
        raise HTTPException(400, "Invalid Content-Length")
    if declared_length > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Image exceeds 8 MB maximum")
    # Stream and cap incoming request rather than buffering unlimited data.
    parts, size = [], 0
    async for part in request.stream():
        size += len(part)
        if size > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Image exceeds 8 MB maximum")
        parts.append(part)
    if not size:
        raise HTTPException(400, "Empty image")
    return await run_in_threadpool(_engine.predict, b"".join(parts), confidence)
