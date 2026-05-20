from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from .. import crud, schemas, auth, models

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

def format_task(db: Session, task: models.Task) -> schemas.TaskOut:
    project = db.query(models.Project).filter(models.Project.id == task.project_id).first()
    assigned_user = db.query(models.User).filter(models.User.id == task.assigned_to_id).first()
    
    proj_name = project.name if project else f"Project {task.project_id}"
    user_name = assigned_user.full_name if assigned_user else f"User {task.assigned_to_id}"
    
    task_out = schemas.TaskOut.model_validate(task)
    task_out.project_name = proj_name
    task_out.assigned_to_name = user_name
    return task_out

@router.get("", response_model=List[schemas.TaskOut])
def read_tasks(
    project_id: int = None,
    assigned_to_id: int = None,
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    # Employees can only view their own tasks, unless they are managers/admins
    if current_user.role == "Employee":
        assigned_to_id = current_user.id
        
    tasks = crud.get_tasks(db, project_id=project_id, assigned_to_id=assigned_to_id, skip=skip, limit=limit)
    return [format_task(db, t) for t in tasks]

@router.post("", response_model=schemas.TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    task: schemas.TaskCreate, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_manager) # Manager/Admin only can assign tasks
):
    # Verify project exists
    project = db.query(models.Project).filter(models.Project.id == task.project_id).first()
    if not project:
        raise HTTPException(status_code=400, detail="Project not found")
        
    # Verify employee exists and has Employee role
    employee = db.query(models.User).filter(models.User.id == task.assigned_to_id).first()
    if not employee:
        raise HTTPException(status_code=400, detail="Assigned employee not found")
        
    new_task = crud.create_task(db=db, task=task)
    return format_task(db, new_task)

@router.get("/{task_id}", response_model=schemas.TaskOut)
def read_task(
    task_id: int, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    task = crud.get_task(db, task_id=task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
        
    # Verify Employee only reads their own task
    if current_user.role == "Employee" and task.assigned_to_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this task")
        
    return format_task(db, task)

@router.put("/{task_id}", response_model=schemas.TaskOut)
def update_task(
    task_id: int, 
    task_update: schemas.TaskUpdate, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    db_task = crud.get_task(db, task_id)
    if db_task is None:
        raise HTTPException(status_code=404, detail="Task not found")
        
    # Security/Role boundary validation
    if current_user.role == "Employee":
        if db_task.assigned_to_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to update this task")
        # Employee can ONLY update the task status
        clean_update = schemas.TaskUpdate(status=task_update.status)
    else:
        clean_update = task_update

    updated_task = crud.update_task(db, task_id=task_id, task_update=clean_update)
    return format_task(db, updated_task)

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_manager) # Manager/Admin only
):
    success = crud.delete_task(db, task_id=task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None
