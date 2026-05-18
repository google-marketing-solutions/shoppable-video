# Shoppable Video - Backend API

This is the FastAPI backend for the Shoppable Video Accelerator. It serves as
the API layer, handling authentication, serving data from Firestore, and
managing user interactions.

For full local development setup instructions for the entire web application
(frontend + backend), please refer to the
[**Web Application Parent README**](../README.md).

## Quick Start

### 1. Environment Configuration

Ensure you have a `.env` file in this directory. See
[Web Application Parent README](../README.md#1-backend-setup-fastapi) for the
required variables.

### 2. Run Development Server

We recommend using `uv` for package management and running the server:

```bash
# Install dependencies (if not already done via workspace)
uv sync

# Run the server on port 8000
uv run uvicorn app.main:app --reload --port 8000
```

Alternatively, using standard pip/virtualenv:

```bash
# Activate your virtual environment
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt # If requirements.txt exists, otherwise use uv

# Run uvicorn
uvicorn app.main:app --reload --port 8000
```

Once running, you can access the interactive API docs (Swagger) at:
[http://localhost:8000/docs](http://localhost:8000/docs)
