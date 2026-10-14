from datetime import datetime

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from database import Base, engine, SessionLocal
from models import Detection

Base.metadata.create_all(bind=engine)

app = FastAPI(title="RoadWatch API")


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
# Request Models
# ============================================================

class DetectionCreate(BaseModel):
    damage_type: str = Field(min_length=1)
    confidence: float = Field(ge=0.0, le=1.0)
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)


# ============================================================
# Response Models
# ============================================================

class DetectionResponse(BaseModel):
    id: int
    damage_type: str
    confidence: float
    latitude: float
    longitude: float
    detected_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ============================================================
# Database Dependency
# ============================================================

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# ============================================================
# Routes
# ============================================================

@app.get("/")
def root():
    return {
        "message": "RoadWatch API is running!"
    }


@app.post("/detections", response_model=DetectionResponse)
def create_detection(
    detection: DetectionCreate,
    db: Session = Depends(get_db)
):
    new_detection = Detection(
        damage_type=detection.damage_type,
        confidence=detection.confidence,
        latitude=detection.latitude,
        longitude=detection.longitude
    )

    db.add(new_detection)
    db.commit()
    db.refresh(new_detection)

    return new_detection


@app.get("/detections", response_model=list[DetectionResponse])
def get_detections(db: Session = Depends(get_db)):
    detections = db.query(Detection).all()

    return detections