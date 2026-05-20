import sys
import os

# Append current directory to path so app can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, Base, engine
from app.models import User, Project, Task, Expense
from app.auth import get_password_hash
from decimal import Decimal
import datetime

def seed():
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if users already exist
        admin_user = db.query(User).filter(User.username == "admin").first()
        if admin_user:
            print("Database already seeded with default users.")
            return

        print("Seeding default users...")
        
        # 1. Create Admin
        admin = User(
            username="admin",
            email="admin@company.com",
            full_name="System Admin",
            role="Admin",
            hashed_password=get_password_hash("admin123"),
            is_active=True
        )
        db.add(admin)

        # 2. Create Manager
        manager = User(
            username="manager",
            email="manager@company.com",
            full_name="Sarah Manager",
            role="Manager",
            hashed_password=get_password_hash("manager123"),
            is_active=True
        )
        db.add(manager)

        # 3. Create Employee
        employee = User(
            username="employee",
            email="employee@company.com",
            full_name="Alex Employee",
            role="Employee",
            hashed_password=get_password_hash("employee123"),
            is_active=True
        )
        db.add(employee)
        
        db.commit()
        print("Users seeded successfully:")
        print("  Admin:    admin / admin123")
        print("  Manager:  manager / manager123")
        print("  Employee: employee / employee123")

        # Create a sample project to make it easy to start
        print("Seeding sample project...")
        project = Project(
            name="Apollo Space Program",
            description="Enterprise upgrade and testing for space logistics systems.",
            budget=Decimal("50000.00"),
            start_date=datetime.date.today(),
            end_date=datetime.date.today() + datetime.timedelta(days=180),
            status="Active"
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        print(f"Sample project '{project.name}' created with budget ${project.budget}.")

        # Assign a sample task
        print("Seeding sample task...")
        task = Task(
            project_id=project.id,
            assigned_to_id=employee.id,
            title="Design Frontend Components",
            description="Create reusable premium CSS and HTML UI components for the core module.",
            status="Todo",
            due_date=datetime.date.today() + datetime.timedelta(days=14)
        )
        db.add(task)
        db.commit()
        print(f"Sample task '{task.title}' assigned to Alex Employee.")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
