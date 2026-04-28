from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
import models
import schemas
import auth as auth_utils

router = APIRouter()


def get_required_roles(amount: float) -> list[models.UserRole]:
    if amount < 500:
        return [models.UserRole.manager]
    elif amount < 5000:
        return [models.UserRole.manager, models.UserRole.director]
    else:
        return [models.UserRole.manager, models.UserRole.director, models.UserRole.cfo]


def create_notification(user_id: int, transaction_id: int, message: str, db: Session):
    notif = models.Notification(
        user_id=user_id, transaction_id=transaction_id, message=message
    )
    db.add(notif)


@router.post("/", response_model=schemas.TransactionResponse)
async def create_transaction(
    data: schemas.TransactionCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    if data.amount <= 0:
        raise HTTPException(400, "Amount must be greater than 0")

    required_roles = get_required_roles(data.amount)

    transaction = models.Transaction(
        title=data.title,
        description=data.description,
        amount=data.amount,
        type=data.type,
        submitter_id=current_user.id,
        current_step=1,
        total_steps=len(required_roles),
        status=models.TransactionStatus.pending,
    )
    db.add(transaction)
    db.flush()

    for i, role in enumerate(required_roles, 1):
        step = models.ApprovalStep(
            transaction_id=transaction.id,
            required_role=role,
            step_number=i,
            status=models.ApprovalStatus.pending,
        )
        db.add(step)

    first_approvers = db.query(models.User).filter(
        models.User.role == required_roles[0],
        models.User.is_active == True,
    ).all()
    for approver in first_approvers:
        create_notification(
            approver.id,
            transaction.id,
            f"New transaction '{data.title}' (${data.amount:,.2f}) needs your approval",
            db,
        )

    db.commit()
    db.refresh(transaction)
    return transaction


@router.get("/stats")
async def get_stats(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    base = db.query(models.Transaction)
    if current_user.role == models.UserRole.employee:
        base = base.filter(models.Transaction.submitter_id == current_user.id)

    pending = base.filter(models.Transaction.status == models.TransactionStatus.pending).count()
    approved = base.filter(models.Transaction.status == models.TransactionStatus.approved).count()
    rejected = base.filter(models.Transaction.status == models.TransactionStatus.rejected).count()

    approved_q = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.status == models.TransactionStatus.approved
    )
    if current_user.role == models.UserRole.employee:
        approved_q = approved_q.filter(models.Transaction.submitter_id == current_user.id)
    total_spend = approved_q.scalar() or 0.0

    pending_my_approval = 0
    if current_user.role in [
        models.UserRole.manager,
        models.UserRole.director,
        models.UserRole.cfo,
        models.UserRole.admin,
    ]:
        pending_my_approval = (
            db.query(models.ApprovalStep)
            .join(models.Transaction)
            .filter(
                models.ApprovalStep.required_role == current_user.role,
                models.ApprovalStep.status == models.ApprovalStatus.pending,
                models.Transaction.current_step == models.ApprovalStep.step_number,
                models.Transaction.status == models.TransactionStatus.pending,
            )
            .count()
        )

    return {
        "pending_count": pending,
        "approved_count": approved,
        "rejected_count": rejected,
        "total_spend_approved": total_spend,
        "pending_my_approval": pending_my_approval,
    }


@router.get("/pending-approvals", response_model=list[schemas.TransactionResponse])
async def get_pending_approvals(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == models.UserRole.employee:
        raise HTTPException(403, "Not authorized")

    steps = (
        db.query(models.ApprovalStep)
        .join(models.Transaction)
        .filter(
            models.ApprovalStep.required_role == current_user.role,
            models.ApprovalStep.status == models.ApprovalStatus.pending,
            models.Transaction.current_step == models.ApprovalStep.step_number,
            models.Transaction.status == models.TransactionStatus.pending,
        )
        .all()
    )
    ids = [s.transaction_id for s in steps]
    return (
        db.query(models.Transaction)
        .filter(models.Transaction.id.in_(ids))
        .order_by(models.Transaction.created_at.desc())
        .all()
    )


@router.get("/", response_model=list[schemas.TransactionResponse])
async def list_transactions(
    status: str = None,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(models.Transaction)
    if current_user.role == models.UserRole.employee:
        query = query.filter(models.Transaction.submitter_id == current_user.id)
    if status:
        query = query.filter(models.Transaction.status == status)
    return query.order_by(models.Transaction.created_at.desc()).all()


@router.get("/{transaction_id}", response_model=schemas.TransactionResponse)
async def get_transaction(
    transaction_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    transaction = db.query(models.Transaction).filter(
        models.Transaction.id == transaction_id
    ).first()
    if not transaction:
        raise HTTPException(404, "Transaction not found")
    if (
        current_user.role == models.UserRole.employee
        and transaction.submitter_id != current_user.id
    ):
        raise HTTPException(403, "Not authorized")
    return transaction
