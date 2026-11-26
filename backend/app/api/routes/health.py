from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.core.gemini import gemini_service
from backend.app.tools.registry import tool_registry

router = APIRouter(prefix="/api/health", tags=["health"])

@router.get("")
def health_check():
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "gemini": {
            "configured": gemini_service.is_configured,
            "model_id": gemini_service.model_id
        },
        "available_tools": [t.name for t in tool_registry.list_tools()]
    }
