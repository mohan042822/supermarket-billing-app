
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from config import Config


class Base(DeclarativeBase):
    pass


if not Config.DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing in .env")

engine = create_engine(
    Config.DATABASE_URL,
    echo=False,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    expire_on_commit=False
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
