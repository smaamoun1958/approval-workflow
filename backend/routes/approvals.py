from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth as auth_utils

router = APIRouter()


def create_notification(user_id: int, transaction_id: int, message: str, db: Session):
    notif = models.Notification(
        user_id=user_id, transaction_id=transaction_id, message=message
    )
    db.add(notif)


@router.post("/{transaction_id}/approve")
async def approve(
    transaction_id: int,
    data: schemas.ApprovalAction,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    transaction = db.query(models.Transaction).filter(
        models.Transaction.id == transaction_id
    ).first()
    if not transaction:
        raise HTTPException(404, "Transaction not found")
    if transaction.status != models.TransactionStatus.pending:
        raise HTTPException(400, "Transaction is not awaiting approval")

    step = db.query(models.ApprovalStep).filter(
        models.ApprovalStep.transaction_id == transaction_id,
        models.ApprovalStep.step_number == transaction.current_step,
    ).first()

    if step.required_role != current_user.role and current_user.role != models.UserRole.admin:
        raise HTTPException(403, "You are not authorized to approve this step")

    step.approver_id = current_user.id
    step.status = models.ApprovalStatus.approved
    step.comment = data.comment
    step.acted_at = datetime.utcnow()
    transaction.updated_at = datetime.utcnow()

    if transaction.current_step >= transaction.total_steps:
        transaction.status = models.TransactionStatus.approved
        create_notification(
            transaction.submitter_id,
            transaction.id,
            f"Your transaction '{transaction.title}' (${transaction.amount:,.2f}) has been fully approved!",
            db,
        )
    else:
        transaction.current_step += 1
        next_step = db.query(models.ApprovalStep).filter(
            models.ApprovalStep.transaction_id == transaction_id,
            models.ApprovalStep.step_number == transaction.current_step,
        ).first()
        next_approvers = db.query(models.User).filter(
            models.User.role == next_step.required_role,
            models.User.is_active == True,
        ).all()
        for approver in next_approvers:
            create_notification(
                approver.id,
                transaction.id,
                f"Transaction '{transaction.title}' (${transaction.amount:,.2f}) needs your approval",
                db,
            )

    db.commit()
    return {"message": "Approved successfully"}


@router.post("/{transaction_id}/reject")
async def reject(
    transaction_id: int,
    data: schemas.ApprovalAction,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    transaction = db.query(models.Transaction).filter(
        models.Transaction.id == transaction_id
    ).first()
    if not transaction:
        raise HTTPException(404, "Transaction not found")
    if transaction.status != models.TransactionStatus.pending:
        raise HTTPException(400, "Transaction is not awaiting approval")

    step = db.query(models.ApprovalStep).filter(
        models.ApprovalStep.transaction_id == transaction_id,
        models.ApprovalStep.step_number == transaction.current_step,
    ).first()

    if step.required_role != current_user.role and current_user.role != models.UserRole.admin:
        raise HTTPException(403, "You are not authorized to reject this step")

    step.approver_id = current_user.id
    step.status = models.ApprovalStatus.rejected
    step.comment = data.comment
    step.acted_at = datetime.utcnow()
    transaction.status = models.TransactionStatus.rejected
    transaction.updated_at = datetime.utcnow()

    create_notification(
        transaction.submitter_id,
        transaction.id,
        f"Your transaction '{transaction.title}' (${transaction.amount:,.2f}) was rejected by {current_user.full_name}",
        db,
    )

    db.commit()
    return {"message": "Rejected successfully"}
