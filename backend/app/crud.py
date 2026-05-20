import datetime
from sqlalchemy import func
from sqlalchemy.orm import Session
from decimal import Decimal
from . import models, schemas
from .auth import get_password_hash

# ----------------- Notifications Helper -----------------
def create_notification(db: Session, user_id: int, title: str, message: str) -> models.Notification:
    try:
        db_notification = models.Notification(
            user_id=user_id,
            title=title,
            message=message,
            date_created=datetime.datetime.utcnow()
        )
        db.add(db_notification)
        db.commit()
        db.refresh(db_notification)
        return db_notification
    except Exception:
        db.rollback()
        raise

# ----------------- User CRUD -----------------
def get_user(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_user_by_username(db: Session, username: str):
    return db.query(models.User).filter(models.User.username == username).first()

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def get_users(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.User).order_by(models.User.id).offset(skip).limit(limit).all()

def create_user(db: Session, user: schemas.UserCreate):
    try:
        hashed_pw = get_password_hash(user.password)
        db_user = models.User(
            username=user.username,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            hashed_password=hashed_pw,
            is_active=True
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    except Exception:
        db.rollback()
        raise

def update_user(db: Session, user_id: int, user_update: schemas.UserUpdate):
    try:
        db_user = get_user(db, user_id)
        if not db_user:
            return None
        
        update_data = user_update.model_dump(exclude_unset=True)
        if "password" in update_data and update_data["password"]:
            db_user.hashed_password = get_password_hash(update_data["password"])
            del update_data["password"]
            
        for key, value in update_data.items():
            setattr(db_user, key, value)
            
        db.commit()
        db.refresh(db_user)
        return db_user
    except Exception:
        db.rollback()
        raise

# ----------------- Project CRUD -----------------
def get_project(db: Session, project_id: int):
    # Returns project and calculates actual spent
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        return None
    return project

def get_project_by_name(db: Session, name: str):
    return db.query(models.Project).filter(models.Project.name == name).first()

def get_projects(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Project).order_by(models.Project.id).offset(skip).limit(limit).all()

def create_project(db: Session, project: schemas.ProjectCreate):
    try:
        db_project = models.Project(
            name=project.name,
            description=project.description,
            budget=project.budget,
            start_date=project.start_date,
            end_date=project.end_date,
            status=project.status
        )
        db.add(db_project)
        db.commit()
        db.refresh(db_project)
        return db_project
    except Exception:
        db.rollback()
        raise

def update_project(db: Session, project_id: int, project_update: schemas.ProjectUpdate):
    try:
        db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
        if not db_project:
            return None
        
        update_data = project_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_project, key, value)
            
        db.commit()
        db.refresh(db_project)
        return db_project
    except Exception:
        db.rollback()
        raise

def delete_project(db: Session, project_id: int):
    try:
        db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
        if not db_project:
            return False
        db.delete(db_project)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise

# ----------------- Task CRUD -----------------
def get_task(db: Session, task_id: int):
    return db.query(models.Task).filter(models.Task.id == task_id).first()

def get_tasks(db: Session, project_id: int = None, assigned_to_id: int = None, skip: int = 0, limit: int = 100):
    query = db.query(models.Task)
    if project_id:
        query = query.filter(models.Task.project_id == project_id)
    if assigned_to_id:
        query = query.filter(models.Task.assigned_to_id == assigned_to_id)
    return query.order_by(models.Task.id).offset(skip).limit(limit).all()

def create_task(db: Session, task: schemas.TaskCreate):
    try:
        db_task = models.Task(
            project_id=task.project_id,
            assigned_to_id=task.assigned_to_id,
            title=task.title,
            description=task.description,
            status=task.status,
            due_date=task.due_date
        )
        db.add(db_task)
        db.commit()
        db.refresh(db_task)
        
        # Notify employee
        create_notification(
            db, 
            user_id=task.assigned_to_id,
            title="New Task Assigned",
            message=f"You have been assigned task '{task.title}' for project ID {task.project_id}."
        )
        
        return db_task
    except Exception:
        db.rollback()
        raise

def update_task(db: Session, task_id: int, task_update: schemas.TaskUpdate):
    try:
        db_task = get_task(db, task_id)
        if not db_task:
            return None
            
        update_data = task_update.model_dump(exclude_unset=True)
        old_status = db_task.status
        
        for key, value in update_data.items():
            setattr(db_task, key, value)
            
        db.commit()
        db.refresh(db_task)
        
        # Notify if status changed to Done or updated by Employee
        if "status" in update_data and update_data["status"] != old_status:
            # We can notify managers/project stakeholders if required
            pass
            
        return db_task
    except Exception:
        db.rollback()
        raise

def delete_task(db: Session, task_id: int):
    try:
        db_task = get_task(db, task_id)
        if not db_task:
            return False
        db.delete(db_task)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise

# ----------------- Expense CRUD -----------------
def get_expense(db: Session, expense_id: int):
    return db.query(models.Expense).filter(models.Expense.id == expense_id).first()

def get_expenses(db: Session, employee_id: int = None, project_id: int = None, status: str = None, skip: int = 0, limit: int = 100):
    query = db.query(models.Expense)
    if employee_id:
        query = query.filter(models.Expense.employee_id == employee_id)
    if project_id:
        query = query.filter(models.Expense.project_id == project_id)
    if status:
        query = query.filter(models.Expense.status == status)
    return query.order_by(models.Expense.date_created.desc()).offset(skip).limit(limit).all()

def create_expense(db: Session, expense: schemas.ExpenseCreate, employee_id: int, receipt_path: str = None):
    try:
        db_expense = models.Expense(
            project_id=expense.project_id,
            employee_id=employee_id,
            amount=expense.amount,
            category=expense.category,
            description=expense.description,
            receipt_path=receipt_path,
            status="Pending",
            date_created=datetime.datetime.utcnow()
        )
        db.add(db_expense)
        db.commit()
        db.refresh(db_expense)
        
        # Notify Managers/Admins about pending approval
        managers = db.query(models.User).filter(models.User.role.in_(["Manager", "Admin"])).all()
        employee = db.query(models.User).filter(models.User.id == employee_id).first()
        emp_name = employee.full_name if employee else "An employee"
        for mgr in managers:
            create_notification(
                db,
                user_id=mgr.id,
                title="New Expense Submitted",
                message=f"{emp_name} submitted an expense of ${expense.amount:.2f} for project ID {expense.project_id}."
            )
            
        return db_expense
    except Exception:
        db.rollback()
        raise

def update_expense_status(db: Session, expense_id: int, status_update: schemas.ExpenseStatusUpdate, manager_id: int):
    try:
        db_expense = get_expense(db, expense_id)
        if not db_expense:
            return None
            
        db_expense.status = status_update.status
        db_expense.comment = status_update.comment
        db_expense.resolved_by_id = manager_id
        
        db.commit()
        db.refresh(db_expense)
        
        # Notify Employee of decision
        create_notification(
            db,
            user_id=db_expense.employee_id,
            title=f"Expense Claim {status_update.status}",
            message=f"Your expense claim of ${db_expense.amount:.2f} has been {status_update.status.lower()}. Manager comment: {status_update.comment or 'None'}"
        )
        
        return db_expense
    except Exception:
        db.rollback()
        raise

# ----------------- Notifications CRUD -----------------
def get_notifications(db: Session, user_id: int, unread_only: bool = False, limit: int = 50):
    query = db.query(models.Notification).filter(models.Notification.user_id == user_id)
    if unread_only:
        query = query.filter(models.Notification.is_read == False)
    return query.order_by(models.Notification.date_created.desc()).limit(limit).all()

def mark_notification_as_read(db: Session, notification_id: int, user_id: int):
    try:
        db_notif = db.query(models.Notification).filter(
            models.Notification.id == notification_id,
            models.Notification.user_id == user_id
        ).first()
        if not db_notif:
            return False
        db_notif.is_read = True
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise

def mark_all_notifications_as_read(db: Session, user_id: int):
    try:
        db.query(models.Notification).filter(
            models.Notification.user_id == user_id,
            models.Notification.is_read == False
        ).update({models.Notification.is_read: True}, synchronize_session=False)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
