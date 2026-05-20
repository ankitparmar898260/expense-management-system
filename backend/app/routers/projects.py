from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from decimal import Decimal
from ..database import get_db
from .. import crud, schemas, auth, models

router = APIRouter(prefix="/api/projects", tags=["Projects"])

def get_project_actual_spent(db: Session, project_id: int) -> Decimal:
    spent = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.project_id == project_id,
        models.Expense.status == "Approved"
    ).scalar()
    return Decimal(spent) if spent is not None else Decimal("0.00")

@router.get("", response_model=List[schemas.ProjectOut])
def read_projects(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    projects = crud.get_projects(db, skip=skip, limit=limit)
    out_projects = []
    for proj in projects:
        spent = get_project_actual_spent(db, proj.id)
        proj_out = schemas.ProjectOut.model_validate(proj)
        proj_out.actual_spent = spent
        out_projects.append(proj_out)
    return out_projects

@router.post("", response_model=schemas.ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    project: schemas.ProjectCreate, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_admin) # Admin only
):
    db_proj = crud.get_project_by_name(db, name=project.name)
    if db_proj:
        raise HTTPException(status_code=400, detail="Project with this name already exists")
    new_proj = crud.create_project(db=db, project=project)
    
    # Return formatted schema
    proj_out = schemas.ProjectOut.model_validate(new_proj)
    proj_out.actual_spent = Decimal("0.00")
    return proj_out

@router.get("/{project_id}", response_model=schemas.ProjectOut)
def read_project(
    project_id: int, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_any_role)
):
    proj = crud.get_project(db, project_id=project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")
    spent = get_project_actual_spent(db, proj.id)
    proj_out = schemas.ProjectOut.model_validate(proj)
    proj_out.actual_spent = spent
    return proj_out

@router.put("/{project_id}", response_model=schemas.ProjectOut)
def update_project(
    project_id: int, 
    project_update: schemas.ProjectUpdate, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_admin) # Admin only
):
    db_proj = crud.update_project(db, project_id=project_id, project_update=project_update)
    if db_proj is None:
        raise HTTPException(status_code=404, detail="Project not found")
    spent = get_project_actual_spent(db, db_proj.id)
    proj_out = schemas.ProjectOut.model_validate(db_proj)
    proj_out.actual_spent = spent
    return proj_out

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int, 
    db: Session = Depends(get_db), 
    current_user=Depends(auth.require_admin) # Admin only
):
    success = crud.delete_project(db, project_id=project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None
