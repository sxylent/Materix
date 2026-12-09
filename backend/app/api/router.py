from fastapi import APIRouter

from app.api.routes import (
    assignments,
    auth,
    classification,
    courses,
    dashboard,
    files,
    folders,
    health,
    search,
    semesters,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(semesters.router)
api_router.include_router(courses.router)
api_router.include_router(folders.router)
api_router.include_router(files.router)
api_router.include_router(classification.router)
api_router.include_router(search.router)
api_router.include_router(assignments.router)
api_router.include_router(dashboard.router)
