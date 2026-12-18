import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY")
    DATABASE_URL = os.getenv("DATABASE_URL")
    DEBUG = os.getenv("DEBUG", "False").lower() == "true"

    if not SECRET_KEY:
        raise ValueError("SECRET_KEY is missing")

    if not DATABASE_URL:
        raise ValueError("DATABASE_URL is missing")