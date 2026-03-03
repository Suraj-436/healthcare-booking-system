from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.database import Base, engine
from app.routers import doctors, appointments


# ── Lifespan: create tables on startup ──────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # In production, swap this for: `alembic upgrade head`
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Healthcare Appointment Booking System",
    description=(
        "REST API for managing doctor registrations and patient appointment bookings.\n\n"
        "**Business rules enforced:**\n"
        "- Appointments respect each doctor's working hours (`start_hour` ≤ slot < `end_hour`).\n"
        "- No two appointments may share the same doctor and timestamp (no double booking).\n"
        "- Booking requires a valid, existing doctor."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS Middleware ──────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global exception handlers ────────────────────────────────────────────────

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    errors = [
        {
            "field": " → ".join(str(loc) for loc in err["loc"]),
            "message": err["msg"],
            "type": err["type"],
        }
        for err in exc.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": "Request validation failed", "errors": errors},
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(
    request: Request, exc: SQLAlchemyError
) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred. Please try again later."},
    )


# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(doctors.router)
app.include_router(appointments.router)


# ── Health check ─────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"], summary="Service health check")
def root() -> dict:
    return {"status": "ok", "message": "Healthcare API is running."}