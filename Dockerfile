# Stage 1: Build the React Frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Build the Python Backend and serve the complete app
FROM python:3.10-slim

WORKDIR /app

# Install backend dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source files
COPY backend/ .

# Copy the built frontend static assets from Stage 1 into the backend's static directory
COPY --from=frontend-builder /frontend/dist ./static

# Ensure the uploads directory exists
RUN mkdir -p uploads

# Expose the unified port (serving both API and Website)
EXPOSE 8000

# Start Uvicorn to run the FastAPI app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
