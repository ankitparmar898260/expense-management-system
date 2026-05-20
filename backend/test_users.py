import sys
import os

# Append current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app.models import User
from app.schemas import UserOut
from app import crud

def test_db_users():
    db = SessionLocal()
    try:
        print("Querying users directly using SQLAlchemy...")
        users = crud.get_users(db)
        print(f"Retrieved {len(users)} users.")
        
        for u in users:
            print(f"\nUser object: id={u.id}, username={u.username}, email={u.email}, full_name={u.full_name}, role={u.role}, is_active={u.is_active}")
            # Try parsing using Pydantic schema
            print("Attempting to validate with schemas.UserOut...")
            try:
                user_out = UserOut.model_validate(u)
                print(f"Validation successful: {user_out.model_dump()}")
            except Exception as schema_err:
                print(f"Pydantic Validation Error for user {u.username}: {schema_err}")
                
    except Exception as e:
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    test_db_users()
