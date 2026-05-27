FROM python:3.10-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY . .

# Expose FastAPI server port
EXPOSE 8000

# Set default persistent database path env var
ENV DATABASE_PATH=/app/data/database.json

# Ensure data directory is created and start Uvicorn
CMD ["sh", "-c", "mkdir -p /app/data && uvicorn server:app --host 0.0.0.0 --port 8000"]
