from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict

# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None
    user_id: Optional[int] = None

# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    role: str  # Admin, Manager, Employee

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None

class UserOut(UserBase):
    id: int
    is_active: bool

    model_config = ConfigDict(from_attributes=True)

# Project schemas
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    budget: Decimal = Field(..., gt=0)
    start_date: date
    end_date: date
    status: str = "Active"  # Active, On_Hold, Completed

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    budget: Optional[Decimal] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None

class ProjectOut(ProjectBase):
    id: int
    actual_spent: Decimal = Decimal("0.00")

    model_config = ConfigDict(from_attributes=True)

# Task schemas
class TaskBase(BaseModel):
    project_id: int
    assigned_to_id: int
    title: str
    description: Optional[str] = None
    status: str = "Todo"  # Todo, In_Progress, Done
    due_date: date

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    assigned_to_id: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[date] = None

class TaskOut(TaskBase):
    id: int
    project_name: str
    assigned_to_name: str

    model_config = ConfigDict(from_attributes=True)

# Expense schemas
class ExpenseBase(BaseModel):
    project_id: int
    amount: Decimal = Field(..., gt=0)
    category: str
    description: str

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseStatusUpdate(BaseModel):
    status: str  # Approved, Rejected
    comment: Optional[str] = None

class ExpenseOut(BaseModel):
    id: int
    project_id: int
    project_name: str
    employee_id: int
    employee_name: str
    amount: Decimal
    category: str
    description: str
    receipt_path: Optional[str] = None
    status: str
    comment: Optional[str] = None
    date_created: datetime
    resolved_by_id: Optional[int] = None
    resolved_by_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

# Notification schemas
class NotificationBase(BaseModel):
    title: str
    message: str

class NotificationOut(NotificationBase):
    id: int
    user_id: int
    is_read: bool
    date_created: datetime

    model_config = ConfigDict(from_attributes=True)

# Dashboard Stats schemas
class CategorySpending(BaseModel):
    category: str
    amount: Decimal

class MonthlySpending(BaseModel):
    month: str
    amount: Decimal

class DashboardStatsOut(BaseModel):
    total_projects: int
    total_budget: Decimal
    total_spent: Decimal
    total_tasks: int
    completed_tasks: int
    pending_expenses_count: int
    recent_expenses: List[ExpenseOut]
    category_spending: List[CategorySpending]
    monthly_spending: List[MonthlySpending]
