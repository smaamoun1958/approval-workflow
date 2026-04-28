from database import SessionLocal, engine, Base
import models
import auth as auth_utils
from datetime import datetime, timedelta

Base.metadata.create_all(bind=engine)

USERS = [
    {"username": "admin",   "email": "admin@company.com",   "full_name": "Admin User",    "role": models.UserRole.admin,    "password": "Admin@123"},
    {"username": "john",    "email": "john@company.com",    "full_name": "John Smith",     "role": models.UserRole.employee, "password": "John@123"},
    {"username": "alice",   "email": "alice@company.com",   "full_name": "Alice Johnson",  "role": models.UserRole.employee, "password": "Alice@123"},
    {"username": "sarah",   "email": "sarah@company.com",   "full_name": "Sarah Miller",   "role": models.UserRole.manager,  "password": "Sarah@123"},
    {"username": "david",   "email": "david@company.com",   "full_name": "David Kim",      "role": models.UserRole.director, "password": "David@123"},
    {"username": "cfo",     "email": "cfo@company.com",     "full_name": "Robert Chen",    "role": models.UserRole.cfo,      "password": "CFO@123"},
]

SAMPLE_TRANSACTIONS = [
    {
        "title": "Office Supplies Q1",
        "description": "Pens, paper, printer ink for Q1",
        "amount": 245.00,
        "type": models.TransactionType.expense_reimbursement,
        "submitter": "john",
    },
    {
        "title": "AWS Invoice March",
        "description": "Monthly cloud infrastructure payment",
        "amount": 1850.00,
        "type": models.TransactionType.vendor_payment,
        "submitter": "alice",
    },
    {
        "title": "New Laptops x5",
        "description": "MacBook Pro 14 for engineering team",
        "amount": 12500.00,
        "type": models.TransactionType.purchase_order,
        "submitter": "john",
    },
]


def seed():
    db = SessionLocal()

    created = {}
    for u in USERS:
        existing = db.query(models.User).filter(models.User.username == u["username"]).first()
        if not existing:
            user = models.User(
                username=u["username"],
                email=u["email"],
                full_name=u["full_name"],
                role=u["role"],
                password_hash=auth_utils.get_password_hash(u["password"]),
            )
            db.add(user)
            db.flush()
            created[u["username"]] = user
        else:
            created[u["username"]] = existing

    db.commit()

    # Create sample transactions if none exist
    if db.query(models.Transaction).count() == 0:
        from routes.transactions import get_required_roles

        for t in SAMPLE_TRANSACTIONS:
            submitter = created[t["submitter"]]
            roles = get_required_roles(t["amount"])
            transaction = models.Transaction(
                title=t["title"],
                description=t["description"],
                amount=t["amount"],
                type=t["type"],
                submitter_id=submitter.id,
                current_step=1,
                total_steps=len(roles),
                status=models.TransactionStatus.pending,
                created_at=datetime.utcnow() - timedelta(hours=2),
                updated_at=datetime.utcnow() - timedelta(hours=2),
            )
            db.add(transaction)
            db.flush()

            for i, role in enumerate(roles, 1):
                step = models.ApprovalStep(
                    transaction_id=transaction.id,
                    required_role=role,
                    step_number=i,
                    status=models.ApprovalStatus.pending,
                )
                db.add(step)

            manager = created["sarah"]
            notif = models.Notification(
                user_id=manager.id,
                transaction_id=transaction.id,
                message=f"New transaction '{t['title']}' (${t['amount']:,.2f}) needs your approval",
            )
            db.add(notif)

        db.commit()

    db.close()

    print("\n=== Seed complete! Demo accounts: ===")
    for u in USERS:
        print(f"  {u['username']:8s} / {u['password']:12s}  ({u['role']})")
    print()


if __name__ == "__main__":
    seed()
