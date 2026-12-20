"""FastAPI application entrypoint and AWS Lambda Mangum handler."""

import sys
from pathlib import Path

_repo_root = Path(__file__).resolve().parents[2]
if str(_repo_root) not in sys.path:
    sys.path.insert(0, str(_repo_root))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from backend.app.api.routes import (
    activities,
    ai,
    auth,
    budget,
    destinations,
    groups,
    itinerary,
    packing,
    packages,
    simulations,
    trips,
    users,
    weather,
)
from backend.app.core.config import get_settings
from backend.app.core.exceptions import register_exception_handlers
from backend.app.core.logging import configure_logging


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.LOG_LEVEL)

    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    @app.get("/health", tags=["Health"])
    def health_check():
        return {
            "status": "ok",
            "environment": settings.APP_ENV,
            "cognito_configured": settings.cognito_configured,
            "ai_configured": settings.ai_configured,
        }

    api_prefix = "/api"
    app.include_router(auth.router, prefix=api_prefix)
    app.include_router(users.router, prefix=api_prefix)
    app.include_router(trips.router, prefix=api_prefix)
    app.include_router(itinerary.router, prefix=api_prefix)
    app.include_router(activities.router, prefix=api_prefix)
    app.include_router(weather.router, prefix=api_prefix)
    app.include_router(weather.public_router, prefix=api_prefix)
    app.include_router(budget.router, prefix=api_prefix)
    app.include_router(packing.router, prefix=api_prefix)
    app.include_router(destinations.router, prefix=api_prefix)
    app.include_router(groups.router, prefix=api_prefix)
    app.include_router(simulations.router, prefix=api_prefix)
    app.include_router(ai.router, prefix=api_prefix)
    app.include_router(packages.router, prefix=api_prefix)

    return app


app = create_app()
handler = Mangum(app, lifespan="off")
