from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth as auth_utils

router = APIRouter()


def require_admin(current_user: models.User = Depends(auth_utils.get_current_user)):
    if current_user.role != models.UserRole.admin:
        raise HTTPException(403, "Admin access required")
    return current_user


@router.get("/", response_model=list[schemas.UserResponse])
async def list_users(
    _: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(models.User).order_by(models.User.created_at).all()


@router.post("/", response_model=schemas.UserResponse)
async def create_user(
    data: schemas.UserCreate,
    _: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(models.User).filter(models.User.username == data.username).first():
        raise HTTPException(400, "Username already exists")
    if db.query(models.User).filter(models.User.email == data.email).first():
        raise HTTPException(400, "Email already exists")

    user = models.User(
        username=data.username,
        email=data.email,
        full_name=data.full_name,
        role=data.role,
        password_hash=auth_utils.get_password_hash(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.put("/{user_id}", response_model=schemas.UserResponse)
async def update_user(
    user_id: int,
    data: schemas.UserUpdate,
    _: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")

    if data.email is not None:
        user.email = data.email
    if data.full_name is not None:
        user.full_name = data.full_name
    if data.role is not None:
        user.role = data.role
    if data.is_active is not None:
        user.is_active = data.is_active
    if data.password is not None:
        user.password_hash = auth_utils.get_password_hash(data.password)

    db.commit()
    db.refresh(user)
    return user
