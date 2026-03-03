from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app import crud, schemas
from app.dependencies import get_db

router = APIRouter(prefix="/doctors", tags=["Doctors"])


@router.post(
    "/",
    response_model=schemas.DoctorResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new doctor",
    responses={
        201: {"description": "Doctor successfully created"},
        422: {"description": "Validation error (e.g. end_hour <= start_hour)"},
    },
)
def create_doctor(
    payload: schemas.DoctorCreate,
    db: Session = Depends(get_db),
) -> schemas.DoctorResponse:
    """
    Register a new doctor with their available working hours.

    - **name**: Full name of the doctor
    - **specialization**: Medical specialization (e.g. Cardiology)
    - **start_hour**: Start of working day (0–23, inclusive)
    - **end_hour**: End of working day (0–23, must be > start_hour)
    """
    return crud.create_doctor(db=db, doctor=payload)


@router.get(
    "/",
    response_model=list[schemas.DoctorResponse],
    status_code=status.HTTP_200_OK,
    summary="List all doctors",
    responses={
        200: {"description": "Paginated list of doctors"},
    },
)
def list_doctors(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> list[schemas.DoctorResponse]:
    """
    Retrieve all registered doctors.

    - **skip**: Number of records to skip (for pagination)
    - **limit**: Maximum number of records to return (default 100)
    """
    return crud.get_doctors(db=db, skip=skip, limit=limit)

