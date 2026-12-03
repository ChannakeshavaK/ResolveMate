from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routes import assistant, dashboard, disputes, mcp_routes, transactions
from app.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="MCP-Powered AI Agent for Digital Payment Dispute Resolution (College Demo)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(transactions.router)
app.include_router(disputes.router)
app.include_router(dashboard.router)
app.include_router(assistant.router)
app.include_router(mcp_routes.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "ResolveMate Backend",
        "ai_mode": "openai" if settings.ai_enabled else "rule_based_fallback",
        "simulated_demo": True,
    }
