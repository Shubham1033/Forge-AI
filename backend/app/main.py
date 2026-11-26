import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.db.database import init_db
from backend.app.api.routes import runs, agents, artifacts, health
import backend.app.tools.implementations  # Ensure default tools are registered

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("forgeai.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing ForgeAI Database...")
    await init_db()
    logger.info("ForgeAI backend ready.")
    yield

app = FastAPI(
    title=settings.APP_NAME,
    description="The Agent That Builds Agents — Factory Backend",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(runs.router)
app.include_router(agents.router)
app.include_router(artifacts.router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
