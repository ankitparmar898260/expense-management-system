# Vortex ERP - Expense Management System

Vortex ERP is a professional, high-performance, web-based Expense Management System designed to showcase core software engineering principles (**ACID, SOLID, DRY, KISS, YAGNI**) built using a clean **MVC architecture**.

## 🛠️ Technology Stack
*   **Frontend**: React (TypeScript), Vite, Vanilla CSS, Lucide icons, Recharts (analytics)
*   **Backend**: FastAPI (Python), SQLAlchemy ORM, Uvicorn
*   **Database**: Microsoft SQL Server (MS SQL)
*   **Authentication**: JWT Token based secure session management (HS256)

---

## 🚀 How to Run the Project

The project is structured with separate `frontend` and `backend` folders, along with convenience PowerShell startup scripts in the root folder.

### 📋 Prerequisites
Make sure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (version 18+ recommended)
*   [Python 3.10+](https://www.python.org/)
*   [Microsoft SQL Server](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) (Express or standard developer version)
*   Microsoft ODBC Driver 17 for SQL Server

---

### 1. Database Setup
1.  Open **SQL Server Management Studio (SSMS)** or your preferred SQL Server explorer and connect to your local server instance.
2.  Create a blank database named `ExpenseManagementDB`:
    ```sql
    CREATE DATABASE ExpenseManagementDB;
    ```
3.  The backend will automatically generate the schema tables when it connects for the first time.

---

### 2. Backend Installation & Setup
1.  Open your terminal and navigate to the `backend` folder:
    ```bash
    cd backend
    ```
2.  Create a Python virtual environment:
    ```bash
    python -m venv venv
    ```
3.  Activate the virtual environment:
    *   **PowerShell (Windows)**:
        ```powershell
        .\venv\Scripts\Activate.ps1
        ```
    *   **CMD / Command Prompt**:
        ```cmd
        .\venv\Scripts\activate.bat
        ```
    *   **Bash / macOS / Linux**:
        ```bash
        source venv/bin/activate
        ```
4.  Install the required dependencies:
    ```bash
    pip install -r requirements.txt
    ```
5.  **Configure Database Connection**:
    Open `backend/app/database.py` and modify the connection string if your SQL Server uses a named instance (e.g. `localhost\SQLEXPRESS`) or if you use standard SQL Server login authentication instead of Windows Authentication.
6.  **Seed Default Data** (Run this to populate initial Admin, Manager, and Employee users, along with a test project and task):
    ```bash
    python seed_db.py
    ```

---

### 3. Frontend Installation
1.  Open a new terminal window and navigate to the `frontend` folder:
    ```bash
    cd frontend
    ```
2.  Install the required npm packages:
    ```bash
    npm install
    ```

---

### 4. Running the Applications
To run both servers easily, you can use the startup helper scripts in the root directory:

*   **To run the Backend server**:
    Open PowerShell in the root folder and run:
    ```powershell
    .\start-backend.ps1
    ```
    *Runs on [http://localhost:8000](http://localhost:8000)*
    
*   **To run the Frontend server**:
    Open another PowerShell window in the root folder and run:
    ```powershell
    .\start-frontend.ps1
    ```
    *Runs on [http://localhost:5173](http://localhost:5173)*

---

## 🔑 Default Login Credentials (Seeded Account Details)

| Role | Username | Password | Actions Allowed |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Full user directory, user creation, toggle statuses, view projects |
| **Manager** | `manager` | `manager123` | Create tasks, review/approve/reject expenses, post comments |
| **Employee** | `employee` | `employee123` | File expenses, upload receipts, update task status |
