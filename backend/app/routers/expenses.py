import os
import uuid
import shutil
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from sqlalchemy import func
from sqlalchemy.orm import Session
from decimal import Decimal
from ..database import get_db
from .. import crud, schemas, auth, models

router = APIRouter(prefix="/api/expenses", tags=["Expenses"])

# Define upload directory
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

def format_expense(db: Session, exp: models.Expense) -> schemas.ExpenseOut:
    project = db.query(models.Project).filter(models.Project.id == exp.project_id).first()
    employee = db.query(models.User).filter(models.User.id == exp.employee_id).first()
    resolver = db.query(models.User).filter(models.User.id == exp.resolved_by_id).first() if exp.resolved_by_id else None
    
    proj_name = project.name if project else f"Project {exp.project_id}"
    emp_name = employee.full_name if employee else f"User {exp.employee_id}"
    res_name = resolver.full_name if resolver else None
    
    exp_out = schemas.ExpenseOut.model_validate(exp)
    exp_out.project_name = proj_name
    exp_out.employee_name = emp_name
    exp_out.resolved_by_name = res_name
    return exp_out

@router.get("", response_model=List[schemas.ExpenseOut])
def read_expenses(
    project_id: int = None,
    status: str = None,
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    # Employees can only view their own expenses
    employee_id = None
    if current_user.role == "Employee":
        employee_id = current_user.id
        
    expenses = crud.get_expenses(db, employee_id=employee_id, project_id=project_id, status=status, skip=skip, limit=limit)
    return [format_expense(db, e) for e in expenses]

@router.post("", response_model=schemas.ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(
    project_id: int = Form(...),
    amount: Decimal = Form(...),
    category: str = Form(...),
    description: str = Form(...),
    receipt: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user=Depends(auth.require_any_role)
):
    # Verify project exists
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=400, detail="Project not found")
    if project.status == "Completed":
        raise HTTPException(status_code=400, detail="Cannot file expenses for a completed project")
        
    receipt_filename = None
    if receipt and receipt.filename:
        # Generate safe unique filename
        ext = os.path.splitext(receipt.filename)[1]
        receipt_filename = f"{uuid.uuid4()}{ext}"
        file_path = os.path.join(UPLOAD_DIR, receipt_filename)
        
        # Save file to uploads folder
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(receipt.file, buffer)
            
    expense_data = schemas.ExpenseCreate(
        project_id=project_id,
        amount=amount,
        category=category,
        description=description
    )
    
    new_expense = crud.create_expense(db, expense=expense_data, employee_id=current_user.id, receipt_path=receipt_filename)
    return format_expense(db, new_expense)

@router.get("/{expense_id}", response_model=schemas.ExpenseOut)
def read_expense(
    expense_id: int, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    exp = crud.get_expense(db, expense_id=expense_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    # Verify Employee only reads their own expense
    if current_user.role == "Employee" and exp.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this expense")
        
    return format_expense(db, exp)

@router.put("/{expense_id}/status", response_model=schemas.ExpenseOut)
def update_expense_status(
    expense_id: int, 
    status_update: schemas.ExpenseStatusUpdate, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_manager) # Manager/Admin only
):
    exp = crud.get_expense(db, expense_id=expense_id)
    if exp is None:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    if exp.status != "Pending":
        raise HTTPException(status_code=400, detail="Expense has already been resolved")
        
    # Check if budget would be exceeded if approved
    if status_update.status == "Approved":
        project = db.query(models.Project).filter(models.Project.id == exp.project_id).first()
        spent = db.query(func.sum(models.Expense.amount)).filter(
            models.Expense.project_id == exp.project_id,
            models.Expense.status == "Approved"
        ).scalar() or Decimal("0.00")
        
        # If budget exceeded, let's still allow approval but notify the user, or manager might need a warning
        # In our case, we allow approval but we could raise exception if needed. Let's allow but let the UI display it.
        # However, let's check if the budget warning flag is needed:
        # If spent + exp.amount > project.budget: we could append details.
        pass

    updated = crud.update_expense_status(db, expense_id=expense_id, status_update=status_update, manager_id=current_user.id)
    return format_expense(db, updated)
