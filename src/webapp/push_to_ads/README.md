# Shoppable Video - Ads Insertion Job

This utility processes approved product matches from Firestore and pushes them
directly into Google Ads campaigns and ad groups.

It is designed to run as a scheduled Cloud Run Job, picking up pending push
requests and executing the necessary mutations using the native Google Ads API.

## Mutation Strategy (Listing Groups)

To protect existing campaign structures, the insertion job performs strictly
additive, safe updates to Ad Group listing group trees:

*   **Strategy: PRESERVE (Default)**
    *   **Clean Tree (All Products)**: If the ad group targets all products (no
        subdivision), it converts the structure to subdivide by specific Product
        Item IDs.
    *   **Partitioned Tree (Item ID)**: If the ad group is already subdivided by
        Item ID, it appends the new approved products to the existing list.
    *   **Dirty Tree (Subdivided by Brand/Category)**: If there is a preexisting
        complex hierarchy (not using Item ID), the job **aborts** and logs an
        error to prevent destroying the user's custom structure.
*   **Strategy: PURGE (Forced Rebuild)**
    *   Destroys the existing listing group tree and rebuilds it from scratch,
        targeting only the approved products and a negative catch-all.

--------------------------------------------------------------------------------

## Environment Variables

The utility requires the following environment variables for execution:

<!-- mdformat off -->
| Variable | Description | Required | Default |
| :--- | :--- | :--- | :--- |
| `PROJECT_ID` | The Google Cloud Project ID. | **Yes** | |
| `GOOGLE_ADS_DEVELOPER_TOKEN` | Your Google Ads API Developer Token. | **Yes** | |
| `GOOGLE_ADS_CUSTOMER_ID` | Google Ads Customer ID (MCC or Client CID). | **Yes** | |
| `FIRESTORE_DATABASE` | Target Firestore Database Identifier. | No | `(default)` |
<!-- mdformat on -->

--------------------------------------------------------------------------------

## Authentication

The utility uses Google's standard `google-auth` library to authenticate API
calls: * **In Production (Cloud Run)**: It automatically uses the Cloud Run
Service Account's identity. This service account must be granted appropriate
access in the Google Ads UI (Standard access). * **Locally**: It uses
Application Default Credentials (ADC).

--------------------------------------------------------------------------------

## Local Execution (Dry Run / Testing)

To run the insertion utility locally for debugging or testing:

1.  Navigate to this directory: `bash cd src/webapp/push_to_ads`

2.  Set up environment variables. You can create a local `.env` file in this
    directory: `env PROJECT_ID=your-gcp-project-id
    GOOGLE_ADS_DEVELOPER_TOKEN=your-developer-token
    GOOGLE_ADS_CUSTOMER_ID=1234567890 FIRESTORE_DATABASE=(default)`

3.  Ensure your local Application Default Credentials have the required Ads
    scope: `bash gcloud auth application-default login
    --scopes="https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/adwords"`
    *Note the addition of the `adwords` scope, which is required for Google Ads
    API access.*

4.  Run the utility: `bash uv run main.py` *Warning: This will process pending
    requests in your Firestore and attempt to modify the targeted Google Ads
    account.*
