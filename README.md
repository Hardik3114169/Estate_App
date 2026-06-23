# Apex Real Estate Platform

Apex Real Estate Platform is a complete property management system built with FastAPI and React. It allows users to manage property listings, property images, customer inquiries, site visits, home loan applications, installment plans, agency management, agent tracking, attendance, tasks, targets, and analytics dashboards.

---

## Tech Stack

### Backend

* FastAPI
* SQLAlchemy
* PostgreSQL
* Uvicorn
* JWT Authentication (python-jose)
* Passlib (bcrypt)

### Frontend

* React (Vite)
* Axios
* Lucide React Icons
* Tailwind CSS

---

# Setup Guide

## 1. Clone the Repository

First, clone the repository from GitHub:

```bash
git clone https://github.com/Hardik3114169/Estate_App.git
cd Estate_App
```

---

## 2. Docker Setup (Easiest)

You can run the entire platform (PostgreSQL database, FastAPI backend, and React frontend) using Docker and Docker Compose. The pre-built image is hosted publicly on Docker Hub at [hardik3114/estate-app](https://hub.docker.com/r/hardik3114/estate-app).

### Prerequisites
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Steps

1. **Build and start the containers** in detached mode:
   ```bash
   docker compose up --build -d
   ```

2. **Seed the database** with demo data (required to create the demo accounts and properties):
   ```bash
   docker exec estate_app python seed_demo_data.py
   ```

3. **Access the application**:
   * Open your browser and go to: `http://localhost:8000`
   * This single port serves both the React frontend and the FastAPI backend APIs.

4. **Stop the application**:
   ```bash
   docker compose down
   ```

---

## 3. Local Manual Setup (Alternative)

If you prefer to run the backend and frontend services separately on your local machine:

### Prerequisites

Make sure the following are installed:

* Python 3.10 or higher
* Node.js v18 or higher
* PostgreSQL

Create a PostgreSQL database named:

```sql
real_state
```

---

### Backend Setup

Go to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment:

#### Windows (PowerShell)

```bash
& .venv\Scripts\Activate.ps1
```

#### Windows (CMD)

```bash
cmd.exe /c ".venv\Scripts\activate.bat"
```

#### macOS / Linux

```bash
source .venv/bin/activate
```

Install required packages:

```bash
pip install fastapi uvicorn sqlalchemy psycopg2-binary passlib bcrypt==4.0.1 python-jose python-multipart email-validator httpx
```

Open:

```python
backend/app/database.py
```

Update your database connection:

```python
DATABASE_URL = "postgresql://<username>:<password>@localhost:5432/real_state"
```

Replace `<username>` and `<password>` with your PostgreSQL credentials.

---

### Add Demo Data

To populate the database with sample data:

```bash
python backend/seed_demo_data.py
```

---

### Frontend Setup

Move to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```


---

# Run the Application

## Run Backend and Frontend Together

From the project root:

```bash
npm run dev
```

---

## Run Separately

### Start Backend

```bash
cd backend
.venv\Scripts\uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Swagger API Docs:

```text
http://127.0.0.1:8000/docs
```

---

### Start Frontend

```bash
cd frontend
npm run dev
```

Open:

```text
http://localhost:5173/
```

---

# Demo Login Credentials

Use these accounts to test different roles in the system.

| Role         | Email                                     | Password    |
| ------------ | ----------------------------------------- | ----------- |
| Admin        | [admin@test.com](mailto:admin@test.com)   | password123 |
| Agency Owner | [agency@test.com](mailto:agency@test.com) | password123 |
| Agent        | [agent@test.com](mailto:agent@test.com)   | password123 |
| Seller       | [seller@test.com](mailto:seller@test.com) | password123 |
| Buyer        | [buyer@test.com](mailto:buyer@test.com)   | password123 |

---

## Role Features

### Admin

* Approve or reject property listings
* View platform statistics
* Access sales records
* View audit logs

### Agency Owner

* Manage agents
* Assign properties
* Track deals
* Create tasks and targets

### Agent

* Mark attendance
* Track targets
* Complete assigned tasks
* Manage leads and deals

### Seller

* Add new properties
* Upload property images
* Manage inquiries
* Update inquiry status

### Buyer

* Browse and search properties
* Schedule property visits
* Send inquiries
* Apply for home loans
* View installment schedules

---

# Test the Backend

To verify that all APIs and routers are working properly:

```bash
cd backend
..\.venv\Scripts\python.exe test_features.py
```
