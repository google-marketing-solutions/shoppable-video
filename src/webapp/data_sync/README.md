# Shoppable Video - Data Sync Job

This utility synchronizes the output of the AI data pipeline (stored in
BigQuery) into Firestore, making it immediately available to the Web Application
API.

It is designed to run as a Cloud Run Job, triggered automatically via Pub/Sub
when new matched products are generated in BigQuery.

## How It Works

The sync job performs the following tasks: 1. **Syncs Videos**: Copies new and
updated video metadata from the BigQuery `video_analysis` table to Firestore. 2.
**Syncs Matched Products**: Copies product matching results from the BigQuery
`matched_products` table to Firestore. 3. **Syncs Inventory**: Mirrors relevant
product details from the Google Merchant Center dataset (imported into BigQuery)
to Firestore, ensuring the webapp has up-to-date product titles, images, and
prices.

--------------------------------------------------------------------------------

## Environment Variables

When running, the utility expects the following environment variables:

<!-- mdformat off -->
| Variable | Description | Required | Default |
| :--- | :--- | :--- | :--- |
| `PROJECT_ID` | The Google Cloud Project ID. | **Yes** | |
| `MERCHANT_ID` | Google Merchant Center Account ID. | **Yes** | |
| `DATASET_ID` | BigQuery dataset name containing the pipeline tables. | No | `shoppable_video` |
| `FIRESTORE_DATABASE` | Target Firestore Database Identifier. | No | `(default)` |
<!-- mdformat on -->

--------------------------------------------------------------------------------

## Local Execution (Dry Run / Testing)

To run the sync utility locally for debugging:

1.  Navigate to this directory: `bash cd src/webapp/data_sync`

2.  Set up environment variables in your shell or a local `.env` file:

    ```bash
    export PROJECT_ID="your-gcp-project-id"
    export MERCHANT_ID="your-merchant-id"
    export FIRESTORE_DATABASE="(default)"

    # Optional: export DATASET_ID="shoppable_video"
    ```

3.  Ensure you are authenticated with GCP: `bash gcloud auth application-default
    login`

4.  Run the script: `bash uv run main.py` *Note: This will actually write data
    to your Firestore database. Ensure you are targeting a development
    environment.*
