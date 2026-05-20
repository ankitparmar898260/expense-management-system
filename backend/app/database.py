import urllib
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Setup MS SQL Server Connection String with Windows Authentication (Trusted Connection)
# C:\Users\26050008\desktop\internship\expense-management-system\backend\app\database.py

params = urllib.parse.quote_plus(
    "Driver={ODBC Driver 17 for SQL Server};"
    "Server=LAPTOP-429;" # Modify if your server uses a named instance, e.g., localhost\SQLEXPRESS
    "Database=ExpenseManagementDB;"
    "Trusted_Connection=yes;" # Uses your Windows credentials to connect automatically
)
DATABASE_URL = f"mssql+pyodbc:///?odbc_connect={params}"

# Create Engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=1800,
)

# Session Maker
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative Base
Base = declarative_base()

# Dependency to get db session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
