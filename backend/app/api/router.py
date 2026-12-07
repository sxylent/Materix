from fastapi import APIRouter

from app.api.routes import auth, courses, health, semesters

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(semesters.router)
api_router.include_router(courses.router)
