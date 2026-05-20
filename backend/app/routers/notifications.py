from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from .. import crud, schemas, auth

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])

@router.get("", response_model=List[schemas.NotificationOut])
def read_notifications(
    unread_only: bool = False,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user=Depends(auth.get_current_user)
):
    return crud.get_notifications(db, user_id=current_user.id, unread_only=unread_only, limit=limit)

@router.put("/{notification_id}/read", response_model=bool)
def mark_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(auth.get_current_user)
):
    success = crud.mark_notification_as_read(db, notification_id=notification_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return True

@router.put("/read-all", response_model=bool)
def mark_all_read(
    db: Session = Depends(get_db),
    current_user=Depends(auth.get_current_user)
):
    return crud.mark_all_notifications_as_read(db, user_id=current_user.id)
