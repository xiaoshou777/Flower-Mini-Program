import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env from project root (parent directory of backend/)
_project_root = Path(__file__).resolve().parent.parent
load_dotenv(_project_root / ".env")

API_KEY = os.getenv("API_KEY", "")
MODEL_ID = os.getenv("MODEL_ID", "deepseek-v4-pro")
BASE_URL = os.getenv("BASE_URL", "https://api.deepseek.com")

DATABASE_PATH = str(Path(__file__).resolve().parent / "data" / "fish.db")
