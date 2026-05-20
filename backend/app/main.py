import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from .database import engine, Base
from .routers import auth, users, projects, tasks, expenses, notifications, reports

# Automatically create SQL Server tables on app startup (ACID / MVC Model initialization)
try:
    Base.metadata.create_all(bind=engine)
    print("MS SQL Server tables created successfully.")
except Exception as e:
    print(f"Error initializing MS SQL Server tables: {e}")

app = FastAPI(
    title="Expense Management System API",
    description="Professional enterprise expense management API supporting projects, tasks, and notifications.",
    version="1.0.0"
)

# Enable CORS for React Frontend (usually running on port 5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads folder if not exists
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Mount static uploads directory to serve bills/receipts
app.mount("/api/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Mount Routers (Controllers)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(expenses.router)
app.include_router(notifications.router)
app.include_router(reports.router)

# Custom exception handler for database integrity / validation errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"Unhandled Exception: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"detail": f"An unexpected system error occurred: {str(exc)}"}
    )

@app.get("/")
def read_root():
    return {"message": "Expense Management System API is running successfully!"}
