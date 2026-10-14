# ============================================================
# RoadWatch — FastAPI Main Application
# File: api/main.py
# ============================================================

from datetime import datetime, timezone
from io import BytesIO
from typing import Literal

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
)

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import (
    Base,
    engine,
    SessionLocal,
)

from models import Detection


Base.metadata.create_all(
    bind=engine
)


app = FastAPI(
    title="RoadWatch API"
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# REQUEST MODELS
# ============================================================

class DetectionCreate(BaseModel):
    damage_type: str = Field(
        min_length=1
    )

    confidence: float = Field(
        ge=0.0,
        le=1.0,
    )

    latitude: float = Field(
        ge=-90.0,
        le=90.0,
    )

    longitude: float = Field(
        ge=-180.0,
        le=180.0,
    )

    # Optional original detection time.
    #
    # ONLINE records normally omit this.
    # Offline synchronized records provide it.
    detected_at: datetime | None = None

    # Permanent ID generated on the phone for an
    # offline detection.
    #
    # Used as an idempotency key so retrying the same
    # pending record does not create duplicates.
    client_detection_id: str | None = Field(
        default=None,
        max_length=100,
    )


# ============================================================
# RESPONSE MODELS
# ============================================================

class DetectionResponse(BaseModel):
    id: int

    damage_type: str

    confidence: float

    latitude: float

    longitude: float

    detected_at: datetime

    client_detection_id: str | None = None
    verification_status: str
    status_updated_at: datetime | None = None

    model_config = ConfigDict(
        from_attributes=True
    )


class DetectionStatisticsResponse(BaseModel):
    total_detections: int

    total_potholes: int

    total_longitudinal_cracks: int

    total_transverse_cracks: int

    total_alligator_cracks: int

    average_confidence: float

    latest_detection: datetime | None
    unverified_count: int = 0
    verified_count: int = 0
    resolved_count: int = 0


# Review changes are intentionally separate from creation/sync.
class DetectionStatusUpdate(BaseModel):
    verification_status: Literal["Unverified", "Verified", "Resolved"]


# ============================================================
# DATABASE DEPENDENCY
# ============================================================

def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():
    return {
        "message":
            "RoadWatch API is running!"
    }


# ============================================================
# CREATE DETECTION
# ============================================================

@app.post(
    "/detections",
    response_model=DetectionResponse,
)
def create_detection(
    detection: DetectionCreate,
    db: Session = Depends(get_db),
):
    # ========================================================
    # DUPLICATE / IDEMPOTENCY CHECK
    # ========================================================
    #
    # If an offline record was already successfully stored
    # during an earlier synchronization attempt, simply
    # return the existing PostgreSQL record.
    #
    # This prevents:
    #
    # Mobile POST succeeds
    #       ↓
    # connection drops
    #       ↓
    # local queue does not remove record
    #       ↓
    # mobile retries
    #       ↓
    # duplicate PostgreSQL row
    #
    # ========================================================

    if detection.client_detection_id:
        existing_detection = (
            db.query(Detection)
            .filter(
                Detection.client_detection_id
                ==
                detection.client_detection_id
            )
            .first()
        )

        if existing_detection:
            return existing_detection

    # ========================================================
    # BUILD DATABASE RECORD
    # ========================================================

    detection_data = {
        "damage_type":
            detection.damage_type,

        "confidence":
            detection.confidence,

        "latitude":
            detection.latitude,

        "longitude":
            detection.longitude,

        "client_detection_id":
            detection.client_detection_id,
    }

    # Preserve the original offline detection time
    # when supplied.
    #
    # Otherwise PostgreSQL uses server_default=func.now().
    if detection.detected_at is not None:
        detection_data[
            "detected_at"
        ] = detection.detected_at

    new_detection = Detection(
        **detection_data
    )

    db.add(
        new_detection
    )

    try:
        db.commit()

    except IntegrityError:
        # ====================================================
        # RACE-SAFE DUPLICATE HANDLING
        # ====================================================
        #
        # The PostgreSQL unique index provides the final
        # protection if two requests with the same client ID
        # happen nearly simultaneously.
        # ====================================================

        db.rollback()

        if detection.client_detection_id:
            existing_detection = (
                db.query(Detection)
                .filter(
                    Detection.client_detection_id
                    ==
                    detection.client_detection_id
                )
                .first()
            )

            if existing_detection:
                return existing_detection

        raise

    db.refresh(
        new_detection
    )

    return new_detection


# ============================================================
# GET DETECTIONS
# ============================================================

@app.get(
    "/detections",
    response_model=list[DetectionResponse],
)
def get_detections(
    db: Session = Depends(get_db),
):
    detections = (
        db.query(Detection)
        .filter(Detection.is_deleted.is_(False))
        .order_by(
            Detection.detected_at.desc()
        )
        .all()
    )

    return detections


# ============================================================
# SOFT DELETE A FALSE DETECTION
# ============================================================
# Do not physically remove records: the original row retains
# the mobile client_detection_id, preserving idempotent syncing.
# Deleted rows are filtered from public map and statistics.
# IMPORTANT: Restrict this endpoint to authorized administrators
# before exposing the backend outside a trusted local network.

@app.delete("/detections/{detection_id}")
def delete_detection(
    detection_id: int,
    db: Session = Depends(get_db),
):
    detection = db.get(Detection, detection_id)
    if detection is None or detection.is_deleted:
        raise HTTPException(
            status_code=404,
            detail="Detection not found or already deleted",
        )

    detection.is_deleted = True
    db.commit()
    return {"message": "Detection deleted", "id": detection_id}


# ============================================================
# UPDATE VERIFICATION STATUS
# ============================================================
# TODO: Require administrator authentication before public deployment.
# A resolved hazard remains in the database and in historical reports.

@app.patch("/detections/{detection_id}/status", response_model=DetectionResponse)
def update_detection_status(
    detection_id: int,
    payload: DetectionStatusUpdate,
    db: Session = Depends(get_db),
):
    detection = db.get(Detection, detection_id)
    if detection is None or detection.is_deleted:
        raise HTTPException(status_code=404, detail="Detection not found")
    if detection.verification_status != payload.verification_status:
        detection.verification_status = payload.verification_status
        detection.status_updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(detection)
    return detection


# ============================================================
# PDF ROAD MONITORING REPORT
# ============================================================
# Includes only non-deleted records; resolved records remain visible
# for historical accountability. Import at request time so all other
# endpoints can start even if reportlab has not yet been installed.

@app.get("/reports/potholes.pdf")
def download_pothole_report(db: Session = Depends(get_db)):
    try:
        from reportlab.lib import colors
        from reportlab.lib.enums import TA_CENTER
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import mm
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
        )
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail="PDF reporting requires reportlab (pip install reportlab)",
        ) from exc

    rows = (
        db.query(Detection)
        .filter(Detection.is_deleted.is_(False))
        .order_by(Detection.detected_at.desc(), Detection.id.desc())
        .all()
    )
    counts = {name: sum(d.verification_status == name for d in rows)
              for name in ("Unverified", "Verified", "Resolved")}
    generated = datetime.now(timezone.utc)
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=landscape(A4),
        leftMargin=13 * mm, rightMargin=13 * mm,
        topMargin=14 * mm, bottomMargin=14 * mm,
        title="RoadWatch Road Monitoring Report",
        author="RoadWatch",
    )
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="RoadWatchTitle", parent=styles["Heading1"],
        alignment=TA_CENTER, fontSize=17, spaceAfter=10,
    ))
    story = [
        Paragraph("RoadWatch Road Monitoring Report", styles["RoadWatchTitle"]),
        Paragraph(f"Generated (UTC): {generated:%Y-%m-%d %H:%M:%S}", styles["Normal"]),
        Spacer(1, 7 * mm),
        Paragraph(
            f"Active records: {len(rows)} &nbsp;&nbsp; "
            f"Unverified: {counts['Unverified']} &nbsp;&nbsp; "
            f"Verified: {counts['Verified']} &nbsp;&nbsp; "
            f"Resolved: {counts['Resolved']}", styles["Normal"]
        ),
        Spacer(1, 5 * mm),
    ]
    data = [["ID", "Type", "Confidence", "Latitude", "Longitude", "Detected (UTC)", "Review status"]]
    for d in rows:
        at = d.detected_at
        if at is not None and at.tzinfo is None:
            at = at.replace(tzinfo=timezone.utc)
        when = at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M") if at else "-"
        data.append([
            str(d.id), str(d.damage_type), f"{d.confidence * 100:.1f}%",
            f"{d.latitude:.6f}", f"{d.longitude:.6f}",
            when, str(d.verification_status),
        ])
    if not rows:
        data.append(["-", "No detections", "-", "-", "-", "-", "-"])
    table = Table(data, repeatRows=1,
        colWidths=[14*mm, 43*mm, 25*mm, 33*mm, 33*mm, 46*mm, 33*mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#17365D")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE", (0,0), (-1,-1), 8),
        ("VALIGN", (0,0), (-1,-1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, colors.HexColor("#F0F4F8")]),
        ("BOTTOMPADDING", (0,0), (-1,-1), 6),
        ("TOPPADDING", (0,0), (-1,-1), 6),
        ("LINEBELOW", (0,0), (-1,0), 0.5, colors.HexColor("#738399")),
    ]))
    story.append(table)
    story.extend([Spacer(1, 5*mm), Paragraph(
        "Note: Results reflect database records and administrative review statuses; "
        "a Verified status is not a substitute for independent field validation.",
        styles["Normal"]
    )])
    doc.build(story)
    buffer.seek(0)
    return StreamingResponse(
        buffer, media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="RoadWatch_Monitoring_Report.pdf"'},
    )


# ============================================================
# GET DETECTION STATISTICS
# ============================================================

@app.get(
    "/detections/statistics",
    response_model=DetectionStatisticsResponse,
)
def get_detection_statistics(
    db: Session = Depends(get_db),
):
    total_detections = (
        db.query(
            func.count(
                Detection.id
            )
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    ) or 0

    total_potholes = (
        db.query(
            func.count(
                Detection.id
            )
        )
        .filter(
            Detection.damage_type
            ==
            "Pothole"
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    ) or 0

    total_longitudinal_cracks = (
        db.query(
            func.count(
                Detection.id
            )
        )
        .filter(
            Detection.damage_type
            ==
            "Longitudinal Crack"
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    ) or 0

    total_transverse_cracks = (
        db.query(
            func.count(
                Detection.id
            )
        )
        .filter(
            Detection.damage_type
            ==
            "Transverse Crack"
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    ) or 0

    total_alligator_cracks = (
        db.query(
            func.count(
                Detection.id
            )
        )
        .filter(
            Detection.damage_type
            ==
            "Alligator Crack"
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    ) or 0

    average_confidence = (
        db.query(
            func.avg(
                Detection.confidence
            )
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    )

    latest_detection = (
        db.query(
            func.max(
                Detection.detected_at
            )
        )
        .filter(Detection.is_deleted.is_(False))
        .scalar()
    )

    return DetectionStatisticsResponse(
        total_detections=
            total_detections,

        total_potholes=
            total_potholes,

        total_longitudinal_cracks=
            total_longitudinal_cracks,

        total_transverse_cracks=
            total_transverse_cracks,

        total_alligator_cracks=
            total_alligator_cracks,

        average_confidence=round(
            float(
                average_confidence
            )
            if average_confidence
            is not None
            else 0.0,
            4,
        ),

        latest_detection=
            latest_detection,
        unverified_count=db.query(func.count(Detection.id)).filter(
            Detection.is_deleted.is_(False),
            Detection.verification_status == "Unverified"
        ).scalar() or 0,
        verified_count=db.query(func.count(Detection.id)).filter(
            Detection.is_deleted.is_(False),
            Detection.verification_status == "Verified"
        ).scalar() or 0,
        resolved_count=db.query(func.count(Detection.id)).filter(
            Detection.is_deleted.is_(False),
            Detection.verification_status == "Resolved"
        ).scalar() or 0,
    )