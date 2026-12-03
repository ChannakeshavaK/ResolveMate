import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BASE_DIR / ".env"

if ENV_PATH.exists():
    load_dotenv(dotenv_path=ENV_PATH)
else:
    load_dotenv()


class Settings:
    PROJECT_NAME: str = "ResolveMate – Digital Payment Dispute Resolution"
    VERSION: str = "1.0.0"
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", f"sqlite:///{(BASE_DIR / 'resolvemate.db').as_posix()}"
    )
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
    MODEL_NAME: str = os.getenv("MODEL_NAME", "gpt-4o-mini").strip() or "gpt-4o-mini"
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "").strip()

    @property
    def ai_enabled(self) -> bool:
        return bool(self.OPENAI_API_KEY)


settings = Settings()
