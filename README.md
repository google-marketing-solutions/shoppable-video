# Shoppable Video Accelerator

## Overview

### Turn your video ads into virtual storefronts.

![A YouTube video showing product listings](assets/ad_example.png)

Enriching
[Demand Gen campaigns with relevant products](https://support.google.com/google-ads/answer/13721750?hl=en)
drives more conversions. However, when you are managing a large product catalog,
the process of manually tagging videos with relevant products is time-consuming
and difficult to scale.

Designed for Performance Marketing teams, Ad Agencies, and Data Engineers
managing extensive retail catalogs on Google Ads, this solution automates the
tedious process of matching video creatives to relevant product SKUs. By
presenting shoppers with similar merchandise to what is featured in your videos,
you can drive higher engagement and maximize campaign conversion performance.

Using the multimodal capabilites of Gemini, Shoppable Video Acclerator
accomplishes this is through three core steps:

1.  **Identifying** products advertised in each video.
2.  **Finding** products in your catalog that are similar to those identified in
    the video.
3.  **Adding** approved product matches to their respective campaigns and ad
    groups in Google Ads.

--------------------------------------------------------------------------------

## Table of Contents

*   [Overview](#overview)
*   [Features](#features)
*   [How It Works](#how-it-works)
*   [Deployment Modes](#deployment-modes)
*   [Installation](#installation)
    *   [Requirements](#requirements)
    *   [Required GCP Services and APIs](#required-gcp-services-and-apis)
    *   [GCP Quotas & Limits](#gcp-quotas--limits)
    *   [Video Sourcing Options](#video-sourcing-options)
    *   [Installation Steps](#installation-steps)
*   [Web Application User Management (IAP)](#web-application-user-management-iap)
*   [Destroy Deployed Resources](#destroy-deployed-resources)
*   [Solution Design](#solution-design)
*   [Cloud Costs](#cloud-costs)
*   [Local Development & Troubleshooting](#local-development--troubleshooting)
*   [Contributing](#contributing)
*   [License](#license)
*   [Disclaimer](#disclaimer)

--------------------------------------------------------------------------------

## Features

*   **Automated Video Ingestion:** Pulls YouTube videos directly from your
    existing Google Ads Demand Gen campaigns.
*   **AI-powered Product Identification:** Gemini analyzes your video ads and
    identifies the products being advertised.
*   **Google Merchant Center Integration:** Retrieves your product inventory
    directly from Google Merchant Center.
*   **Vector Search Matching:** Uses multimodal embeddings and BigQuery's Vector
    Search to match products identified in each video to the specific SKUs in
    your inventory.
*   **Google Ads API Integration:** Streamlines the insertion of approved
    product matches into campaigns and ad groups using the native Google Ads
    API.
*   **Web Application:** An easy to use web application for reviewing matches
    and pushing products to campaigns and ad groups.

--------------------------------------------------------------------------------

## How It Works

For a deeper technical dive into the cloud architecture, please see the
[Solution Design](#solution-design) section.

### 1. Identifying Advertised Products in Videos

The solution automatically pulls active public YouTube videos from your existing
Google Ads Demand Gen campaigns (or from Google Sheets/Cloud Storage). Using
Gemini's advanced multimodal capabilities, it analyzes the video creative to
identify featured products and their visual attributes, storing the analysis in
BigQuery.

<!-- mdformat off -->
> [!NOTE]
> Gemini can only access YouTube videos set to **Public**. Private or
> Unlisted videos are automatically skipped. For non-public videos, upload the
> video files to Google Cloud Storage and use the GCS sourcing option.
<!-- mdformat on -->

### 2. Finding Similar Products in Inventory

To discover the most relevant products, the solution leverages **multimodal
embeddings and vector search**.

*   **Multimodal Embeddings:** Generates a robust "digital fingerprint" for each
    product in your inventory using metadata (titles, descriptions, attributes)
    and product images.
*   **Vector Search:** Efficiently indexes and compares the embeddings of
    products detected in videos against your entire Merchant Center catalog,
    identifying the closest matching SKUs based on semantic and visual
    proximity.

### 3. Pushing Matches to Google Ads

The solution outputs a list of the most similar products to the ones in the
video. Using the (optional) web application, marketing teams can easily review
candidate products and push them directly to Google Ads Demand Gen campaigns.

--------------------------------------------------------------------------------

## Deployment Modes

Shoppable Video Accelerator offers two deployment modes:

1.  **Pipeline Only:** Deploys the core analytical data pipeline. This mode is
    ideal for data teams who wish to process video matches and consume
    structured results directly within BigQuery.
2.  **Pipeline + Webapp:** Deploys the core data pipeline alongside a secure web
    application for streamlined auditing and approval workflows.

--------------------------------------------------------------------------------

## Installation

### Requirements

*   A [Google Cloud project](https://console.cloud.google.com) with billing
    enabled.
*   [Terraform](https://developer.hashicorp.com/terraform/tutorials/gcp-get-started/install-cli)
    (v1.11+ recommended).
*   [Google Cloud CLI (gcloud)](https://cloud.google.com/sdk/docs/install),
    configured and authenticated.
*   Access to a
    [Google Merchant Center](https://business.google.com/us/merchant-center/)
    account for BigQuery Data Transfer setup.
*   *(Optional)* Access to a Google Ads account for pulling videos automatically
    from Google Ads and pushing products to Demand Gen campaigns.
*   *(Optional)* Node.js and npm (if deploying and modifying the web application
    locally).

### Required GCP Services and APIs

<!-- mdformat off -->
> [!IMPORTANT]
> Terraform automatically enables most required APIs. However, the
> **Cloud Resource Manager** (`cloudresourcemanager.googleapis.com`) and
> **Service Usage** (`serviceusage.googleapis.com`) APIs **must be enabled
> manually** before running Terraform.
<!-- mdformat on -->

Key APIs utilized by the solution include:

* **Core Services:**
  * [IAM (Identity and Access Management)](https://cloud.google.com/iam/docs/overview) (iam.googleapis.com)
  * [API Keys](https://cloud.google.com/docs/authentication/api-keys) (apikeys.googleapis.com)
  * [Service Usage API](https://cloud.google.com/service-usage/docs/overview) (serviceusage.googleapis.com)
  * [Cloud Resource Manager API](https://cloud.google.com/resource-manager/docs/overview) (cloudresourcemanager.googleapis.com)
* **Development and Deployment:**
  * [Cloud Build API](https://cloud.google.com/cloud-build/docs/overview) (cloudbuild.googleapis.com)
  * [Artifact Registry API](https://cloud.google.com/artifact-registry/docs/overview) (artifactregistry.googleapis.com)
* **Serverless Compute and Orchestration:**
  * [Cloud Functions API](https://cloud.google.com/functions/docs/overview) (cloudfunctions.googleapis.com)
  * [Cloud Run API](https://cloud.google.com/run/docs/overview) (run.googleapis.com)
  * [Cloud Scheduler API](https://cloud.google.com/scheduler/docs) (cloudscheduler.googleapis.com)
  * [Cloud Tasks API](https://cloud.google.com/tasks/docs) (cloudtasks.googleapis.com)
  * [Pub/Sub API](https://cloud.google.com/pubsub/docs) (pubsub.googleapis.com)
* **Data and Storage:**
  * [BigQuery API](https://cloud.google.com/bigquery/docs) (bigquery.googleapis.com)
  * [BigQuery Data Transfer Service API](https://cloud.google.com/bigquery/docs/merchant-center-transfer) (bigquerydatatransfer.googleapis.com)
  * [Firestore API](https://cloud.google.com/firestore/docs) (firestore.googleapis.com)
  * [Firebase Rules API](https://firebase.google.com/docs/rules) (firebaserules.googleapis.com)
  * [Google Sheets API](https://developers.google.com/sheets/api/overview) (sheets.googleapis.com)
  * [Cloud Storage API](https://cloud.google.com/storage) (storage.googleapis.com)
  * [YouTube Data API](https://developers.google.com/youtube/v3) (youtube.googleapis.com)
* **Artificial Intelligence and Machine Learning:**
  * [Generative Language API](https://ai.google.dev/gemini-api/docs) (generativelanguage.googleapis.com)
  * [Vertex AI API](https://cloud.google.com/vertex-ai/docs/start/overview-key-concepts) (aiplatform.googleapis.com)
* **Security:**
  * [Secret Manager API](https://cloud.google.com/security/products/secret-manager) (secretmanager.googleapis.com)
  * [Certificate Manager API](https://cloud.google.com/certificate-manager/docs/overview) (certificatemanager.googleapis.com)
  * [Identity-Aware Proxy API](https://cloud.google.com/iap/docs/overview) (iap.googleapis.com)
* **Networking:**
  * [Compute Engine API](https://cloud.google.com/compute/docs) (compute.googleapis.com)
  * [Cloud DNS API](https://cloud.google.com/dns/docs/overview) (dns.googleapis.com)
  * [Cloud VPC Access API](https://cloud.google.com/vpc/docs/configure-serverless-vpc-access) (vpcaccess.googleapis.com)


> Terraform will automatically enable most of these APIs during installation.
However, the **Cloud Resource Manager** and **Service Usage** APIs must be
enabled manually before running Terraform (see step 2 below).


#### **Service Account**

The solution will create a service account with the following permissions:

* [roles/bigquery.dataOwner](https://cloud.google.com/bigquery/docs/access-control#bigquery.dataOwner)
* [roles/bigquery.jobUser](https://cloud.google.com/bigquery/docs/access-control#bigquery.jobUser)
* [roles/cloudtasks.enqueuer](https://docs.cloud.google.com/tasks/docs/access-control#cloudtasks.enqueuer)
* [roles/cloudtasks.viewer](https://cloud.google.com/tasks/docs/access-control#cloudtasks.viewer)
* [roles/iam.serviceAccountOpenIdTokenCreator](https://docs.cloud.google.com/iam/docs/roles-permissions/iam#iam.serviceAccountOpenIdTokenCreator)
* [roles/iam.serviceAccountUser](https://docs.cloud.google.com/iam/docs/roles-permissions/iam#iam.serviceAccountUser)
* [roles/logging.logWriter](https://cloud.google.com/logging/docs/access-control#logging.logWriter)
* [roles/run.invoker](https://docs.cloud.google.com/run/docs/reference/iam/roles#run.invoker)
* [roles/secretmanager.viewer](https://cloud.google.com/secret-manager/docs/access-control#secretmanager.viewer)
* [roles/storage.objectViewer](https://cloud.google.com/storage/docs/access-control/iam-roles#storage.objectViewer)
* [roles/aiplatform.user](https://cloud.google.com/vertex-ai/docs/general/access-control#aiplatform.user)
* [roles/datastore.user](https://cloud.google.com/datastore/docs/access-control#roles)

### GCP Quotas & Limits

<!-- mdformat off -->
> [!WARNING]
> Multimodal video analysis (`gemini-3.5-flash`) and batch
> embedding generation (`gemini-embedding-2`) can consume significant
> Generative Language API / Vertex AI quotas. Before processing large backlogs
> of videos or massive Merchant Center catalogs, verify your project-level
> **Requests Per Minute (RPM)** and **Tokens Per Minute (TPM)** quotas in the
> Google Cloud Console to prevent rate-limiting failures.
<!-- mdformat on -->

--------------------------------------------------------------------------------

### Video Sourcing Options

The solution can automatically ingest videos from **Google Ads** (recommended) or manually via **Google Sheets** (allowing YouTube Video IDs or Google Cloud Storage URIs).

For detailed configuration requirements, required formats, and IAM permission setup for both options, please see the [**Data Pipeline Ingestion Guide**](src/pipeline/README.md#video-sourcing-options).


--------------------------------------------------------------------------------

### Installation Steps

#### 1. Clone the Repository

```bash
git clone https://github.com/google-marketing-solutions/shoppable-video.git
cd shoppable-video
```

#### 2. Enable Prerequisite APIs

Ensure the base management APIs are active in your GCP project:

```bash
gcloud services enable cloudresourcemanager.googleapis.com serviceusage.googleapis.com
```

*Note: If running Terraform as a human user, ensure you have
`roles/bigquery.dataOwner` or `roles/bigquery.dataEditor` permissions.*

#### 3. Configure Terraform Variables

Create a `variables.tfvars` file inside the `terraform/` directory. **Only
specify optional variables if overriding defaults.**

<!-- mdformat off -->
| Group | Variable | Description | Required | Default |
| :--- | :--- | :--- | :--- | :--- |
| **Core** | `project_id` | Google Cloud Project ID. | **Yes** | |
| | `location` | GCP region for resource deployment. | No | `us-central1` |
| | `service_account` | Service account name for pipeline execution. | No | `shoppable-video-sa` |
| | `deploy_webapp` | Whether to deploy the secure web application. | No | `false` |
| **Data Sources** | `merchant_id` | Google Merchant Center Account ID. | **Yes** | |
| | `google_ads_customer_id` | Google Ads Customer ID (MCC) for video sync & pushes. | No | `null` |
| | `spreadsheet_id` | Google Sheets ID for manual video/GCS sourcing. | No | `null` |
| **AI Models** | `generative_model_name` | Gemini model for multimodal video analysis. | No | `gemini-3.5-flash` |
| | `embedding_model_name` | Gemini model for product & video embeddings. | No | `gemini-embedding-2` |
| | `vector_search_embedding_dimensions` | Dimensionality of embedding vectors (768, 1536, 3072). | No | `3072` |
| | `embed_images` | Whether to generate embeddings from product images. | No | `true` |
| | `num_images_to_embed` | Number of images to embed per product SKU. | No | `3` |
| **Pipeline Tuning** | `product_limit` | Max products to embed per batch execution. | No | `1000` |
| | `video_limit` | Max videos to analyze per batch execution. | No | `10` |
| | `number_of_matched_products` | Top matching products retrieved per identified item. | No | `10` |
| **Infrastructure** | `bigquery_dataset_id` | BigQuery dataset name. | No | `shoppable_video` |
| | `repository_id` | Artifact Registry repository ID for containers. | No | `shoppable-video` |
| **Webapp Config** | `firestore_database_id` | Firestore database ID (use `(default)` for default). | No | `(default)` |
| | `iap_config` | IAP configuration object. **⚠️ External users must override `access_members` with their own domain/emails to avoid being locked out.** | No | `{enable_iap=true, access_members=["domain:google.com"]}` |
| | `dns_config` | Configures automated Cloud DNS record creation (`create_record`, `managed_zone_name`, `record_name`, etc.). | No | `{create_record=false, create_zone=false, ...}` |
| | `lb_config` | Configures Load Balancer, CDN, and SSL settings (`domain_name`, `enable_cdn`, `use_managed_certs`, etc.). | No | `{enable_cdn=true, use_managed_certs=true, ...}` |
| | `backend_config` | Configures Backend Cloud Run service (scaling, resources, ingress). | No | `{scaling={max_instance_count=5, min_instance_count=0}, ...}` |
| **Automation** | `enable_scheduling` | If false, scheduled queries/jobs deploy paused for testing. | No | `false` |
<!-- mdformat on -->

**Example `terraform/variables.tfvars`:**

```hcl
# Core Settings
project_id      = "your-gcp-project-id"
location        = "us-central1"
service_account = "shoppable-video-sa"
deploy_webapp   = true

# Data Sources
merchant_id            = "123456789"
google_ads_customer_id = "1234567890"
spreadsheet_id         = "your-spreadsheet-id"

# AI Models & Tuning
generative_model_name = "gemini-3.5-flash"
product_limit         = 1000
video_limit           = 10

# Webapp & Automation
firestore_database_id = "(default)"
enable_scheduling     = true

# Advanced Webapp DNS (Optional)
lb_config = {
  enable_cdn        = true
  domain_name       = "app.example.com"
  use_managed_certs = true
}
```

#### DNS and Domain Logic

The web application infrastructure employs a **3-Tier DNS Logic** to accommodate
environments ranging from local development to production:

<!-- mdformat off -->
| Scenario | Config Setting | Outcome |
| :--- | :--- | :--- |
| **Development / Nip.io** | `lb_config.domain_name = null` | A `https://<LB_IP>.nip.io` domain is generated. SSL is provisioned automatically. |
| **Production / Cloud DNS** | `dns_config = { create_record = true ... }` | A Cloud DNS Managed Zone and A-Record are created automatically. |
| **Custom Domain** | `lb_config.domain_name = "app.example.com"` | The provided custom domain is utilized (DNS must be managed manually). |
<!-- mdformat on -->

#### 4. Configure Application Secrets & Credentials

The accelerator utilizes Google Secret Manager to securely store API keys,
developer tokens, and OAuth credentials. During deployment, the `project_setup`
Terraform module automatically manages these secret versions by reading local
credential files from **`terraform/modules/project_setup/config/secrets/`**.

<!-- mdformat off -->
> [!TIP]
> **Autogenerated Gemini API Key** You do **not** need to manually create
> or provide a Gemini API key! During deployment, Terraform automatically
> provisions a secure Google Cloud API Key restricted specifically to the
> Generative Language API, stores it in Secret Manager
> (`shoppable_video_api_key`), and seamlessly binds it to the serverless
> pipeline execution environment.
<!-- mdformat on -->

Before executing `terraform apply`, you **must populate the remaining required
secret files** with your legitimate credentials. If a file is missing, Terraform
will generate it from a template (`*.template.txt`). However, if any file
contains default placeholder values (e.g., `INSERT_...`), Terraform will abort
deployment with an explicit error to prevent misconfiguration.

Depending on your deployment mode, ensure the following credential files in
**`terraform/modules/project_setup/config/secrets/`** are updated:

*   **Google Ads Integration (if `google_ads_customer_id` is provided):**

    *   `developer_token.txt`: Your Google Ads Developer Token required for API
        authentication. Note that a **Basic Access** or **Standard Access** tier
        is required for production execution. You can get this from your
        [Google Ads API Center](https://developers.google.com/google-ads/api/docs/get-started/developer-token).
    *   `Service Account Access`: Grant the Terraform-generated service account
        (e.g., `shoppable-video-sa@<project-id>.iam.gserviceaccount.com`)
        **Standard** access to your Google Ads account (preferably at the MCC
        level).
    *   In the Google Ads UI, navigate to **Admin > Access and security**, click
        the **+** button, enter the service account email, select the
        appropriate access level, and send the invitation
        ([learn more](https://developers.google.com/google-ads/api/docs/oauth/service-accounts)).

*   **Web Application Deployment (if `deploy_webapp` is `true`):**

    *   `OAuth 2.0 Credentials`: You must configure the **OAuth Consent Screen**
        in the Google Cloud Console and add your Cloud Run Load Balancer URL
        (e.g., `https://<your-domain>/api/auth/callback`) to the authorized
        redirect URIs
        ([learn more](https://developers.google.com/identity/protocols/oauth2)).
    *   `google_client_id.txt`: Your OAuth 2.0 Client ID for secure webapp
        login.
    *   `google_client_secret.txt`: Your OAuth 2.0 Client Secret corresponding
        to the Client ID.
    *   `session_keys.txt`: A secure, random secret string used for signing
        session cookies. You can generate a secure key using Python:

    ```bash
    python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
    ```

#### 5. Deploy Infrastructure

Navigate to the `terraform/` directory and initialize Terraform:

```bash
cd terraform
terraform init
```

Apply the configuration:

```bash
terraform apply -var-file=variables.tfvars
```

<!-- mdformat off -->
> [!IMPORTANT]
> Terraform configures the Merchant Center BigQuery Data Transfer
> using the newly created service account. For the transfer to succeed, you must
> either:
>
> *   [Grant the service account](https://support.google.com/merchants/answer/12160472)
>     "Performance and insights" access in Merchant Center.
> *   Update the transfer credentials in BigQuery with a human user account
>     possessing Merchant Center access (BigQuery > Data Transfers >
>     `merchant_center_transfer` > Configuration > Update Credentials).
>
> *Note: Initial BQ Data Transfer table creation can take up to 24 hours. If
> `terraform apply` initially fails due to missing tables, re-run the apply
> command once the transfer completes.*
<!-- mdformat on -->

#### 6. Enabling Automation & Manual Execution

The terraform variable, `enable_scheduling`, is set to `false` by default to
facilitate manual QA testing. You can enable Cloud Scheduler jobs and BigQuery
scheduled queries via the Terraform variable or by using the gcloud CLI commands
below.

To enable or manually trigger jobs via the gcloud CLI:

```bash
# Enable Scheduler Jobs
gcloud scheduler jobs enable scheduled-queue-videos --project=<project_id>
gcloud scheduler jobs enable shoppable-video-ads-insertion-schedule --project=<project_id>

# Force Manual Execution
gcloud scheduler jobs run scheduled-queue-videos --project=<project_id>
gcloud scheduler jobs run shoppable-video-ads-insertion-schedule --project=<project_id>
```

--------------------------------------------------------------------------------

## Web Application User Management (IAP)

If you deployed the secure web application (`deploy_webapp = true`), access is
protected by Google Cloud Identity-Aware Proxy (IAP). By default, Terraform
grants initial access to the entities defined in the `iap_config.access_members`
variable (e.g., your organization's Google Workspace domain or specific user
emails).

To onboard new marketing users, external agencies, or team members
post-deployment without re-running Terraform, you must grant them the
**IAP-secured Web App User** (`roles/iap.httpsResourceAccessor`) IAM role.

### Option 1: Via Google Cloud Console (Recommended)

1.  Navigate to **Security > Identity-Aware Proxy** in the Google Cloud Console.
2.  Under the **HTTPS Resources** tab, locate your backend web application
    resource (named `<repository_id>-backend`).
3.  Select the resource and click **Add Principal** in the right-hand info
    panel.
4.  Enter the new user's email address or Google Group email.
5.  Select the role: **Cloud IAP > IAP-secured Web App User**.
6.  Click **Save**. The user can now immediately log into the web application.

### Option 2: Via gcloud CLI

You can also grant access programmatically using the gcloud CLI by targeting the
underlying IAP Web backend service IAM policy:

```bash
gcloud iap web services add-iam-policy-binding <BACKEND_SERVICE_NAME> \
    --resource-type=backend-services \
    --member='user:new-user@example.com' \
    --role='roles/iap.httpsResourceAccessor' \
    --project=<project_id>
```

*(Note: You can find your exact `<BACKEND_SERVICE_NAME>` in the GCP Console
under Compute Engine > Backend Services or by running `gcloud compute
backend-services list`).*

--------------------------------------------------------------------------------

## Destroy Deployed Resources

To decommission and remove all Shoppable Video Accelerator resources from your
GCP project, run:

```bash
cd terraform
terraform destroy -var-file=variables.tfvars
```

--------------------------------------------------------------------------------

## Solution Design

For a detailed breakdown of individual component architectures, directories, and schemas:
*   Refer to the [**Data Pipeline Architecture**](src/pipeline/README.md) for the background ingestion, embedding, and matching jobs.
*   Refer to the [**Web Application Architecture**](src/webapp/README.md) for the API backend, Angular frontend, data sync, and ad mutation services.

### 1. Product Embeddings Pipeline

1.  The **Queue Products** Cloud Run job (`queue-products-tf`) is triggered
    automatically via Pub/Sub (`latest-products-completed`) whenever the
    Merchant Center BigQuery transfer finishes.
2.  It identifies new product SKUs lacking embeddings and pushes tasks to the
    `generate-embedding-queue-tf` Cloud Task queue.
3.  Cloud Tasks invokes the **Generate Embedding** Cloud Function
    (`generate-embedding-tf`), which calls the Gemini `embedContent` endpoint
    and stores vector embeddings in the BigQuery `product_embeddings` table.

### 2. Video Inventory Analysis Pipeline

1.  The **Queue Videos** Cloud Run job (`queue-videos-tf`) executes every 6
    hours to pull unprocessed videos from Google Ads or Google Sheets.
2.  Unprocessed videos are dispatched to the `video-inventory-analysis-queue-tf`
    Cloud Task queue.
3.  The **Analyze Video** Cloud Function (`analyze-video-tf`) processes each
    video via Gemini (`gemini-3.5-flash`), identifies featured products,
    generates identified product embeddings, and logs records to the BigQuery
    `video_analysis` table.

### 3. Product Matching & Data Synchronization

1.  A BigQuery scheduled query (`matched_products_scheduled`) executes every 6
    hours on newly identified products and finds the top matching products in
    your catalog using BigQuery `VECTOR_SEARCH`.
2.  The top matching products are appended to the `matched_products` BigQuery
    table.
3.  **Event-Driven Sync (if `deploy_webapp` is `true`):** Upon completion, the
    scheduled query fires a Pub/Sub notification (`matched-products-completed`),
    instantly triggering the **Data Sync** Cloud Run job (`data-sync`).
4.  `data-sync` mirrors the latest videos, matched products, and inventory
    metadata from BigQuery into **Firestore**, making the data immediately
    available to the Angular web application.

### 4. Ads Insertion Service

1.  Marketing users interact with the Angular frontend to filter, audit, and
    approve matched products for specific ad groups.
2.  Approved push requests are submitted to Firestore for processing by a batch
    job.
3.  The **Ads Insertion** Cloud Run job (`ads-insertion`), running on a
    15-minute schedule, picks up pending push requests from Firestore. It
    connects to the native Google Ads API via GAQL, executes the ad group
    insertion mutations, and updates Firestore with enriched success metrics or
    detailed error logs (`GoogleAdsException`).
    *   **Additive Synchronization:** To protect existing campaign structures,
        the insertion job performs strictly additive updates:
        *   If an ad group targets all products, it converts the structure to
            target by specific Item IDs.
        *   If the ad group is already subdivided by Item ID, it appends the new
            products to the existing hierarchy.
        *   If there is a preexisting complex or "dirty" tree (e.g., subdivided
            by Brand or Category), the job makes no changes.

--------------------------------------------------------------------------------

## Cloud Costs

The primary cost drivers for the Shoppable Video Accelerator depend on your
deployment mode:

### Pipeline Only

*   **Vertex AI / Gemini API:** Multimodal video analysis
    (`gemini-3.5-flash`) billed by input/output tokens, and vector
    embedding generation (`gemini-embedding-2`).
*   **BigQuery:** Storage of product/video tables, BigQuery Data Transfer
    service costs, and `VECTOR_SEARCH` query processing.
*   **Serverless Compute:** Execution time and resource allocation (CPU/Memory)
    for Cloud Functions, Cloud Run jobs, and Cloud Tasks orchestration.

### Webapp (Additional Costs)

*   **Firestore:** Document reads, writes, and storage supporting web
    application operations and status tracking.
*   **Serverless Compute:** Execution time and resource allocation (CPU/Memory)
    for Cloud Run services and jobs (`data-sync`, `ads-insertion`). *Note: The backend service default minimum scale is set to 0 to minimize costs when idle. This may cause a slight "cold start" delay on the first request after being idle.*
*   **Networking & Security:** External Global IP, HTTPS Load Balancer, and
    Identity-Aware Proxy (IAP) usage.

*We recommend initiating deployment with a limited subset of videos and products
to establish cost baselines for your specific operating scale.*

--------------------------------------------------------------------------------

## Local Development & Troubleshooting

Detailed guides for local development, component configuration, and system troubleshooting have been moved to their respective directories:

*   **Web Application Development**: For instructions on running the FastAPI backend and Angular frontend locally, configuring `.env` secrets, and troubleshooting webapp/DNS/Load Balancer issues, see the [**Web Application Development Guide**](src/webapp/README.md).
*   **Data Pipeline Debugging**: For details on running the ingestion/queuing jobs locally and troubleshooting pipeline execution or task queues, see the [**Data Pipeline Guide**](src/pipeline/README.md#local-debugging-dry-run).

--------------------------------------------------------------------------------

## Contributing

Please review the [Contributing Guidelines](contributing.md) for detailed
information on how to contribute to the project development.

## License

This project is licensed under the [Apache 2.0 License](LICENSE).

## Disclaimer

This is not an officially supported Google product. This project is not eligible
for the
[Google Open Source Software Vulnerability Rewards Program](https://bughunters.google.com/open-source-security).
