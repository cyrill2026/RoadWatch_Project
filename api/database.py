import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Use the original configuration beside this file, regardless of startup directory.
load_dotenv(Path(__file__).resolve().parent / '.env')
DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL or not DATABASE_URL.strip():
    raise RuntimeError('DATABASE_URL is missing. Restore your original api/.env from api.zip; do not recreate the database. Then restart RoadWatch.')
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()
