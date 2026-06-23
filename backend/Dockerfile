FROM python:3.10-slim

WORKDIR /app

# Copy dependency list and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source files
COPY . .

# Expose backend API port
EXPOSE 8000

# Start the uvicorn API server
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
