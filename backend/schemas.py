from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from models import UserRole, TransactionType, TransactionStatus, ApprovalStatus


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserCreate(BaseModel):
    username: str
    email: str
    full_name: str
    role: UserRole
    password: str


class UserUpdate(BaseModel):
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class ApprovalStepResponse(BaseModel):
    id: int
    step_number: int
    required_role: UserRole
    status: ApprovalStatus
    comment: Optional[str]
    acted_at: Optional[datetime]
    approver: Optional[UserResponse]

    model_config = {"from_attributes": True}


class TransactionCreate(BaseModel):
    title: str
    description: str
    amount: float
    type: TransactionType


class TransactionResponse(BaseModel):
    id: int
    title: str
    description: str
    amount: float
    type: TransactionType
    status: TransactionStatus
    submitter_id: int
    submitter: UserResponse
    current_step: int
    total_steps: int
    created_at: datetime
    updated_at: datetime
    approval_steps: list[ApprovalStepResponse] = []

    model_config = {"from_attributes": True}


class ApprovalAction(BaseModel):
    comment: Optional[str] = None


class NotificationResponse(BaseModel):
    id: int
    message: str
    is_read: bool
    created_at: datetime
    transaction_id: int

    model_config = {"from_attributes": True}
