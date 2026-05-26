# Shoppable Video - Data Pipeline

This directory contains the core analytical data pipeline for the Shoppable
Video Accelerator. The pipeline is responsible for ingestion, AI-powered video
analysis, product embedding generation, and vector search matching.

## Architecture Overview

The pipeline is divided into three core workflows as illustrated in the design
diagram:

1.  **Product Embeddings**: Automatically syncs product catalogs, generates
    vector embeddings using Gemini, and stores them for similarity matching.
2.  **Video Analysis**: Ingests video content from Google Ads or Cloud Storage,
    analyzes the creative with Gemini to identify featured products, and
    generates visual embeddings.
3.  **Matched Products**: Compares video and catalog embeddings via BigQuery,
    stores the closest matches, and synchronizes the final dataset to Firestore
    for web app consumption.

<img src="../../assets/pipeline_architecture.png" width="75%" alt="The architecture of the data pipeline">

## General Data Flow (Step-by-Step)

The end-to-end process of matching retail inventory to video ads follows these
sequential steps:

1.  **Catalog Sync**: The Google Merchant Center product catalog is
    automatically imported daily (via BQ Data Transfer Service) into the
    `Products_{MERCHANT_ID}` partitioned table in BigQuery.

2.  **Latest Products Materialization (Daily, Event-Triggered)**:

    *   A BigQuery scheduled query (`latest_products_scheduled`) executes to
        extract the most recent partition from the raw catalog table.
    *   It materializes this data into a static
        **`Products_{MERCHANT_ID}_Latest`** table. This ensures all downstream
        matching and sync queries run against a stable, high-performance
        snapshot of active inventory.
    *   Upon completion, the scheduled query fires a Pub/Sub notification on the
        **`latest-products-completed`** topic.

3.  **Catalog Embedding Generation (Event-Driven)**:

    *   The Pub/Sub notification automatically triggers the **Queue Products**
        Cloud Run Job.
    *   This job queries the latest products and identifies SKUs that do not yet
        have corresponding embeddings in the `product_embeddings` table.
    *   It dispatches these new products as tasks to a Cloud Tasks queue.
    *   Cloud Tasks invokes the **Generate Embedding** Cloud Function in a
        rate-controlled manner.
    *   The function calls the Vertex AI Multimodal Embeddings API (embedding
        product titles, descriptions, and up to 3 images) and appends the
        3072-dimension vectors to the **`product_embeddings`** table.

4.  **Video Ingestion (Every 6 Hours)**:

    *   The **Queue Videos** Cloud Run Job executes on a 6-hour schedule.
    *   It retrieves unprocessed video ads from configured active Google Ads
        Demand Gen campaigns (via the Ads API) or from manual entries in a
        Google Sheet.
    *   It pushes each unprocessed video metadata as a task to Cloud Tasks.

5.  **Video Analysis & Embedding (Event-Driven)**:

    *   Cloud Tasks triggers the **Analyze Video** Cloud Function.
    *   The function retrieves the video, calls Gemini
        (`gemini-3-flash-preview`) to perform multimodal analysis (detecting
        featured items, analyzing visual styling, reasoning relevance),
        generates a visual embedding for each identified item, and saves the
        detailed telemetry to the **`video_analysis`** table.

6.  **Vector Matching (Every 6 Hours)**:

    *   A BigQuery scheduled query (`matched_products_scheduled`) executes.
    *   It runs a `VECTOR_SEARCH` comparing the embeddings of products detected
        in the videos against the complete catalog embeddings
        (`product_embeddings`).
    *   It joins the matching vector IDs with product metadata from the
        **`Products_{MERCHANT_ID}_Latest`** table to populate the
        **`matched_products`** table with the top closest actual SKUs for every
        identified item.
    *   Upon completion, it fires a Pub/Sub notification on the
        **`matched-products-completed`** topic.

7.  **Data Sync to Webapp (Event-Driven)**:

    *   The Pub/Sub notification triggers the **Data Sync** Cloud Run Job.
    *   This job copies the latest video analyses, matched products, and active
        product metadata from BigQuery into **Firestore**, making the data
        immediately accessible to the Angular web application for auditing and
        approval.

--------------------------------------------------------------------------------

## Detailed Component Flows

### 1. Product Embeddings Pipeline

1.  **Data Ingestion**: The Google Merchant Center product catalog is
    automatically imported into BigQuery daily via the **BigQuery Data Transfer
    Service**.
2.  **Queue Products (`product_embeddings/queue_products/`)**: A Cloud Run Job
    triggered automatically upon BQ transfer completion. It queries BigQuery for
    product SKUs lacking embeddings and dispatches them as tasks to Cloud Tasks.
3.  **Generate Embedding (`product_embeddings/generate_embedding/`)**: A Cloud
    Function triggered by Cloud Tasks. It extracts product metadata (title,
    description, attributes) and images, calls the Vertex AI
    `multimodalembedding` model, and writes the generated 3072-dimension vector
    to the BigQuery `product_embeddings` table.

### 2. Video Analysis Pipeline

1.  **Queue Videos (`video_inventory_analysis/queue_videos/`)**: A scheduled
    Cloud Run Job (default: every 6 hours) that identifies unprocessed videos
    from configured sources (Google Ads or Google Sheets). It dispatches tasks
    to Cloud Tasks.
2.  **Analyze Video (`video_inventory_analysis/analyze_video/`)**: A Cloud
    Function triggered by Cloud Tasks. It calls Gemini (`gemini-3-flash-preview`
    or similar) to analyze the video creative, identify featured products with
    visual details, generate embeddings for those identified items, and write
    results to the BigQuery `video_analysis` table.

### 3. Matched Products Pipeline

*   A BigQuery scheduled query (`matched_products_scheduled`, default: every 6
    hours) executes a `VECTOR_SEARCH` to compare the visual embeddings of
    products identified in videos against your generated Merchant Center catalog
    embeddings.
*   It retrieves the top $N$ (default: 10) closest matching product SKUs and
    stores them in the `matched_products` table.

--------------------------------------------------------------------------------

## Video Sourcing Options

The **Queue Videos** job (`src/pipeline/video_inventory_analysis/queue_videos`)
supports two primary ingestion sources. You configure these using environment
variables during deployment.

### Option 1: Google Ads (Recommended)

Automatically synchronizes public YouTube video creatives active in your Demand
Gen campaigns.

*   **Configuration**: Set `ADS_CUSTOMER_ID` (and ensure
    `GOOGLE_ADS_DEVELOPER_TOKEN` is configured).
*   **Permissions**: The pipeline service account (e.g.,
    `shoppable-video-sa@<project-id>.iam.gserviceaccount.com`) must be granted
    **Standard** access to your Google Ads account (preferably at the MCC level)
    in the Google Ads UI (**Admin > Access and security**).

### Option 2: Manual Entry via Google Sheets

For ad-hoc matching or testing, you can specify videos manually in a Google
Sheet.

*   **Configuration**: Set `SPREADSHEET_ID`.
*   **Permissions**: Share the Google Sheet with the pipeline service account
    (`shoppable-video-sa@...`) with at least Read permissions.
*   **Required Format**: The spreadsheet must contain two specific tabs:
    *   **`VideoIDs`**: YouTube Video IDs in Column A, starting from Row 2 (Row
        1 must be `video_id` header).
    *   **`GCS`**: Google Cloud Storage video URIs (e.g.,
        `gs://my-bucket/video.mp4`) in Column A, starting from Row 2 (Row 1 must
        be `GCS URI` header).

--------------------------------------------------------------------------------

## Pipeline Configuration (Environment Variables)

For local execution or container overrides, the components utilize the following
variables:

<!-- mdformat off -->
| Component | Variable | Description | Required | Default |
| :--- | :--- | :--- | :--- | :--- |
| **Both** | `PROJECT_ID` | Google Cloud Project ID. | **Yes** | |
| | `DATASET_ID` | BigQuery Dataset name. | No | `shoppable_video` |
| | `LOCATION` | GCP region (e.g., `us-central1`). | No | `us-central1` |
| | `QUEUE_ID` | Target Cloud Tasks Queue ID. | **Yes** | |
| | `CLOUD_FUNCTION_URL` | URL of the downstream processing Cloud Function. | **Yes** | |
| **Queue Products** | `MERCHANT_ID` | Google Merchant Center ID. | **Yes** | |
| | `PRODUCT_LIMIT` | Maximum products to queue per batch. | No | `1000` |
| **Queue Videos** | `VIDEO_LIMIT` | Maximum videos to queue per batch. | No | `10` |
| | `ADS_CUSTOMER_ID` | Google Ads Customer ID. | No | `null` |
| | `SPREADSHEET_ID` | Google Sheet ID for manual sourcing. | No | `null` |
<!-- mdformat on -->

--------------------------------------------------------------------------------

## Local Debugging (Dry Run)

You can run the "Queue" jobs locally to test BQ queries, Google Ads connection,
or Google Sheets access without executing the downstream Cloud Functions.

1.  Navigate to the target component (e.g., `queue_videos`):

    ```bash
    cd src/pipeline/video_inventory_analysis/queue_videos
    ```

2.  Set up environment variables in your shell (see table above).

3.  Ensure you are authenticated:

    ```bash
    gcloud auth application-default login
    ```

4.  Run the job:

    ```bash
    uv run main.py
    ```

    *Note: Running this locally will attempt to push tasks to the actual GCP
    Cloud Tasks queue. If `CLOUD_FUNCTION_URL` is set to a local endpoint or a
    dummy value, the queue will attempt to trigger it and fail. To test the
    logic safely, verify code behavior up to task execution.*
