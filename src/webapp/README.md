# Shoppable Video Web Application

This directory contains the web application components of the Shoppable Video
Accelerator. The web application provides a user-friendly interface for
marketing teams to review AI-generated product matches, curate video feeds, and
push approved matches to Google Ads.

## Architecture Overview

The web application consists of several microservices and components:

1.  **Frontend (`frontend/`)**: An Angular Single Page Application (SPA) that
    provides the user interface.
2.  **Backend API (`backend/`)**: A FastAPI REST service that handles
    authentication (via Google OAuth), interacts with Firestore, and provides
    endpoints for the frontend.
3.  **Data Sync Job (`data_sync/`)**: A utility that runs periodically (or
    event-driven) to synchronize data from BigQuery (pipeline results) into
    Firestore for the webapp.
4.  **Ads Insertion Job (`push_to_ads/`)**: A scheduled job that processes
    approved matches from Firestore and uses the Google Ads API to insert them
    into campaigns/ad groups.

## Local Development Setup

To run the web application locally for development or testing, you need to run
both the backend API and the frontend development server.

### Prerequisites

*   Node.js and npm (v20+ recommended).
*   Python (v3.11+) and `uv` installed.
*   Google Cloud SDK (`gcloud`) authenticated with access to your GCP project.
*   A Firestore database set up in your GCP project (matching
    `FIRESTORE_DATABASE` in config).

### 1. Backend Setup (FastAPI)

1.  Navigate to the backend directory: `bash cd src/webapp/backend`

2.  **Configure Environment Variables**: Create a `.env` file in
    `src/webapp/backend/`. You can use the following template (ensure you
    replace placeholders with actual values):

    ```env
    PROJECT_ID=your-gcp-project-id
    ENVIRONMENT=local
    LB_DOMAIN=localhost:8000
    FRONTEND_URL=http://localhost:4200
    FIRESTORE_DATABASE=(default)
    GOOGLE_CLIENT_ID=your-oauth-client-id
    GOOGLE_CLIENT_SECRET=your-oauth-client-secret
    GOOGLE_ADS_DEVELOPER_TOKEN=your-developer-token
    GOOGLE_ADS_CUSTOMER_ID=1234567890
    SESSION_SECRET_KEYS=your-fernet-key-here
    ```

    *Note: To generate a secure `SESSION_SECRET_KEYS` (Fernet key), you can
    run:* `bash python3 -c "from cryptography.fernet import Fernet;
    print(Fernet.generate_key().decode())"`

3.  **Authenticate with GCP**: Ensure your local environment has Application
    Default Credentials (ADC): `bash gcloud auth application-default login`

4.  **Start the Backend Server**: Use `uv` to run the FastAPI server with
    auto-reload on port 8000: `bash uv run uvicorn app.main:app --reload --port
    8000` The API documentation will be available at
    `http://localhost:8000/docs`.

### 2. Frontend Setup (Angular)

1.  Navigate to the frontend directory: `bash cd src/webapp/frontend`

2.  **Install Dependencies**: `bash npm install`

3.  **Verify Configuration**: Ensure
    `src/webapp/frontend/src/environments/environment.ts` points to your local
    backend: `typescript export const environment = { production: false, apiUrl:
    'http://localhost:8000/api', };`

4.  **Start the Development Server**: `bash npm start` or `bash ng serve`

5.  **Access the App**: Open [http://localhost:4200](http://localhost:4200) in
    your browser.

--------------------------------------------------------------------------------

## Sub-Component Details

For detailed information about each component, refer to their respective
READMEs:

*   [**Backend API**](backend/README.md) - API endpoints, testing with cURL.
*   [**Frontend**](frontend/README.md) - UI architecture, building for
    production.
*   [**Data Sync**](data_sync/README.md) - Detailed sync logic.
*   [**Ads Insertion**](push_to_ads/README.md) - Google Ads integration and
    mutation logic.
