from collections import defaultdict
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from decimal import Decimal
from ..database import get_db
from .. import crud, schemas, auth, models
from .expenses import format_expense

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.get("/dashboard", response_model=schemas.DashboardStatsOut)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user=Depends(auth.require_any_role)
):
    # Total counts
    # If the user is an employee, filter statistics by their context
    is_employee = current_user.role == "Employee"
    
    # 1. Total Projects
    if is_employee:
        # Projects employee is assigned to via tasks or has filed expenses on
        proj_ids_tasks = db.query(models.Task.project_id).filter(models.Task.assigned_to_id == current_user.id).distinct()
        proj_ids_expenses = db.query(models.Expense.project_id).filter(models.Expense.employee_id == current_user.id).distinct()
        proj_ids = proj_ids_tasks.union(proj_ids_expenses).all()
        proj_id_list = [p[0] for p in proj_ids]
        total_projects = db.query(models.Project).filter(models.Project.id.in_(proj_id_list)).count() if proj_id_list else 0
    else:
        total_projects = db.query(models.Project).count()

    # 2. Budgets & Spendings
    if is_employee:
        # Total budget of employee's projects
        total_budget = db.query(func.sum(models.Project.budget)).filter(models.Project.id.in_(proj_id_list)).scalar() if proj_id_list else Decimal("0.00")
        total_spent = db.query(func.sum(models.Expense.amount)).filter(
            models.Expense.employee_id == current_user.id,
            models.Expense.status == "Approved"
        ).scalar()
    else:
        total_budget = db.query(func.sum(models.Project.budget)).scalar()
        total_spent = db.query(func.sum(models.Expense.amount)).filter(models.Expense.status == "Approved").scalar()

    total_budget = Decimal(total_budget) if total_budget is not None else Decimal("0.00")
    total_spent = Decimal(total_spent) if total_spent is not None else Decimal("0.00")

    # 3. Tasks Progress
    task_query = db.query(models.Task)
    if is_employee:
        task_query = task_query.filter(models.Task.assigned_to_id == current_user.id)
    total_tasks = task_query.count()
    completed_tasks = task_query.filter(models.Task.status == "Done").count()

    # 4. Pending Expenses Count
    exp_query = db.query(models.Expense)
    if is_employee:
        exp_query = exp_query.filter(models.Expense.employee_id == current_user.id)
    pending_expenses_count = exp_query.filter(models.Expense.status == "Pending").count()

    # 5. Recent Expenses
    recent_exp_models = exp_query.order_by(models.Expense.date_created.desc()).limit(5).all()
    recent_expenses = [format_expense(db, e) for e in recent_exp_models]

    # 6. Category spending & monthly spending (computed in Python to avoid raw SQL syntax mismatches across databases)
    # Fetch approved expenses to aggregate
    approved_exp_query = db.query(models.Expense).filter(models.Expense.status == "Approved")
    if is_employee:
        approved_exp_query = approved_exp_query.filter(models.Expense.employee_id == current_user.id)
    
    approved_expenses = approved_exp_query.all()

    # Group by category
    cat_map = defaultdict(Decimal)
    for e in approved_expenses:
        cat_map[e.category] += e.amount
    
    category_spending = [
        schemas.CategorySpending(category=cat, amount=amt)
        for cat, amt in cat_map.items()
    ]

    # Group by month
    month_map = defaultdict(Decimal)
    for e in approved_expenses:
        # e.date_created is datetime
        month_str = e.date_created.strftime("%Y-%m")
        month_map[month_str] += e.amount
    
    # Sort monthly spending chronologically
    sorted_months = sorted(month_map.keys())
    monthly_spending = [
        schemas.MonthlySpending(month=m, amount=month_map[m])
        for m in sorted_months
    ]

    return schemas.DashboardStatsOut(
        total_projects=total_projects,
        total_budget=total_budget,
        total_spent=total_spent,
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        pending_expenses_count=pending_expenses_count,
        recent_expenses=recent_expenses,
        category_spending=category_spending,
        monthly_spending=monthly_spending
    )
