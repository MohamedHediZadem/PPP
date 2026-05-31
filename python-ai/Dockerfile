FROM python:3.12-slim

WORKDIR /app

# Ensure standard requirements exist for FastAPI and Uvicorn
# We also install employability requirements if they exist
COPY employability/requirements.txt ./employability_req.txt
RUN pip install --no-cache-dir fastapi uvicorn pydantic openai
RUN pip install --no-cache-dir -r employability_req.txt

# Copy all application files
COPY . .

EXPOSE 8000

# Run the main FastAPI application which mounts all routers
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
