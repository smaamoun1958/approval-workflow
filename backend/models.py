import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean, Enum
from sqlalchemy.orm import relationship
from database import Base


class UserRole(str, enum.Enum):
    employee = "employee"
    manager = "manager"
    director = "director"
    cfo = "cfo"
    admin = "admin"


class TransactionType(str, enum.Enum):
    expense_reimbursement = "expense_reimbursement"
    vendor_payment = "vendor_payment"
    purchase_order = "purchase_order"
    general_payment = "general_payment"


class TransactionStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class ApprovalStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(UserRole), default=UserRole.employee, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    transactions = relationship(
        "Transaction", back_populates="submitter",
        foreign_keys="Transaction.submitter_id"
    )
    approval_steps = relationship("ApprovalStep", back_populates="approver")
    notifications = relationship("Notification", back_populates="user")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String)
    amount = Column(Float, nullable=False)
    type = Column(Enum(TransactionType), nullable=False)
    status = Column(Enum(TransactionStatus), default=TransactionStatus.pending)
    submitter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    current_step = Column(Integer, default=1)
    total_steps = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    submitter = relationship(
        "User", back_populates="transactions",
        foreign_keys=[submitter_id], lazy="selectin"
    )
    approval_steps = relationship(
        "ApprovalStep", back_populates="transaction",
        order_by="ApprovalStep.step_number", lazy="selectin"
    )
    notifications = relationship("Notification", back_populates="transaction")


class ApprovalStep(Base):
    __tablename__ = "approval_steps"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), nullable=False)
    approver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    required_role = Column(Enum(UserRole), nullable=False)
    step_number = Column(Integer, nullable=False)
    status = Column(Enum(ApprovalStatus), default=ApprovalStatus.pending)
    comment = Column(String, nullable=True)
    acted_at = Column(DateTime, nullable=True)

    transaction = relationship("Transaction", back_populates="approval_steps")
    approver = relationship("User", back_populates="approval_steps", lazy="selectin")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), nullable=False)
    message = Column(String, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")
    transaction = relationship("Transaction", back_populates="notifications")
