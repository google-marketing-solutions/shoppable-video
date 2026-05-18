# Copyright 2026 Google LLC
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     https://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

# terraform/modules/pipeline/bigquery/main.tf

resource "google_project_service_identity" "bq_data_transfer" {
  provider = google-beta
  project  = var.project_id
  service  = "bigquerydatatransfer.googleapis.com"
}

resource "google_project_iam_member" "bq_dt_sa" {
  for_each = toset([
    "roles/iam.serviceAccountTokenCreator",
    "roles/bigquerydatatransfer.serviceAgent"
  ])
  role    = each.key
  project = var.project_id
  member  = google_project_service_identity.bq_data_transfer.member
}


resource "google_bigquery_dataset" "dataset" {
  dataset_id  = var.bigquery_dataset_id
  description = "Shoppable Video Dataset"
  access {
    role          = "OWNER"
    user_by_email = var.service_account_email
  }
  access {
    role          = "WRITER"
    user_by_email = google_project_service_identity.bq_data_transfer.email
  }
  lifecycle {
    ignore_changes  = [access]
    prevent_destroy = true
  }
}

resource "google_bigquery_data_transfer_config" "merchant_center_config" {
  display_name   = "merchant_center_transfer"
  data_source_id = "merchant_center"
  schedule       = "every 24 hours"
  schedule_options {
    # Anchor start time to Midnight UTC.
    start_time = "2026-05-15T00:00:00Z"
  }
  destination_dataset_id = google_bigquery_dataset.dataset.dataset_id
  params = {
    "merchant_id"     = var.merchant_id
    "export_products" = "true"
  }
  service_account_name = var.service_account_email
  lifecycle {
    prevent_destroy = true
  }
}



# Create the BigQuery table with a defined schema
resource "google_bigquery_table" "product_embeddings" {
  project    = google_bigquery_dataset.dataset.project
  dataset_id = google_bigquery_dataset.dataset.dataset_id
  table_id   = "product_embeddings"
  schema = jsonencode([
    {
      "name" : "id",
      "type" : "STRING",
      "mode" : "NULLABLE",
      "description" : "The unique identifier for the offer"
    },
    {
      "name" : "insertion_timestamp",
      "type" : "TIMESTAMP",
      "mode" : "NULLABLE",
      "description" : "When the record was inserted"
    },
    {
      "name" : "embedding",
      "type" : "FLOAT64",
      "mode" : "REPEATED",
      "description" : "The embedding vector"
    },
    {
      "name" : "embedding_model_id",
      "type" : "STRING",
      "mode" : "NULLABLE",
      "description" : "ID of the embedding model used (e.g., 'gemini-embedding-2')"
    }
  ])

  lifecycle {
    prevent_destroy = true
  }
}

locals {
  vector_index_query = <<-EOT
      # Vector Dimensionality = ${var.vector_search_embedding_dimensions}
      CREATE OR REPLACE VECTOR INDEX product_embeddings_index
      ON `${google_bigquery_dataset.dataset.project}.${google_bigquery_dataset.dataset.dataset_id}.${google_bigquery_table.product_embeddings.table_id}`(embedding)
      STORING(id)
      OPTIONS(index_type = 'IVF');
  EOT
}

resource "google_bigquery_job" "create_vector_index" {
  job_id = "create_vector_index_job_${md5(local.vector_index_query)}"
  query {
    query              = local.vector_index_query
    create_disposition = ""
    write_disposition  = ""
  }
  depends_on = [google_bigquery_table.product_embeddings]
}



resource "google_bigquery_table" "video_analysis" {
  project    = google_bigquery_dataset.dataset.project
  dataset_id = google_bigquery_dataset.dataset.dataset_id
  table_id   = "video_analysis"
  schema = jsonencode([
    {
      "name" : "uuid",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "timestamp",
      "type" : "TIMESTAMP",
      "mode" : "NULLABLE",
      "defaultValueExpression" : "CURRENT_TIMESTAMP()"
    },
    {
      "name" : "source",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "video_id",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "metadata",
      "type" : "RECORD",
      "mode" : "NULLABLE",
      "fields" : [
        {
          "name" : "title",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "description",
          "type" : "STRING",
          "mode" : "NULLABLE"
        }
      ]
    },
    {
      "name" : "gcs_uri",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "md5_hash",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "status",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "error_message",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "embedding_model_id"
      "type" : "STRING",
      "mode" : "NULLABLE",
    },
    {
      "name" : "generative_model_id",
      "type" : "STRING",
      "mode" : "NULLABLE",
    },
    {
      "name" : "identified_products",
      "type" : "RECORD",
      "mode" : "REPEATED",
      "fields" : [
        {
          "name" : "title",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "description",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "color_pattern_style_usage",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "category",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "subcategory",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "video_timestamp",
          "type" : "INTEGER",
          "mode" : "NULLABLE"
        },
        {
          "name" : "relevance_reasoning",
          "type" : "STRING",
          "mode" : "NULLABLE"
        },
        {
          "name" : "embedding",
          "type" : "FLOAT64",
          "mode" : "REPEATED"
        },
        {
          "name" : "uuid"
          "type" : "STRING",
          "mode" : "NULLABLE"
        }
      ]
    }
  ])

  lifecycle {
    prevent_destroy = true
  }
}

# Create the BigQuery table with a defined schema
resource "google_bigquery_table" "matched_products" {
  project    = google_bigquery_dataset.dataset.project
  dataset_id = google_bigquery_dataset.dataset.dataset_id
  table_id   = "matched_products"
  schema = jsonencode([
    {
      "name" : "timestamp",
      "type" : "TIMESTAMP",
      "mode" : "NULLABLE"
    },
    {
      "name" : "uuid",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "identified_product_title",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "mode" : "NULLABLE"
      "name" : "identified_product_description"
      "type" : "STRING"
    },
    {
      "name" : "matched_product_offer_id",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "matched_product_title",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "matched_product_brand",
      "type" : "STRING",
      "mode" : "NULLABLE"
    },
    {
      "name" : "distance",
      "type" : "FLOAT",
      "mode" : "NULLABLE"
    }
  ])

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_pubsub_topic" "matched_products_done" {
  name    = "matched-products-completed"
  project = var.project_id
}

resource "google_bigquery_data_transfer_config" "matched_products_analysis" {
  display_name   = "matched_products_scheduled"
  data_source_id = "scheduled_query"
  schedule       = "every 6 hours"
  disabled       = !var.enable_scheduling
  schedule_options {
    # Anchor start time to 6 AM UTC to allow for video analysis to complete.
    start_time = "2026-05-15T06:00:00Z"
  }
  destination_dataset_id = google_bigquery_dataset.dataset.dataset_id
  params = {
    query = templatefile("${path.module}/templates/matched_products.sql",
      {
        PROJECT_ID                    = var.project_id
        DATASET_ID                    = google_bigquery_dataset.dataset.dataset_id
        VIDEO_ANALYSIS_TABLE_NAME     = google_bigquery_table.video_analysis.table_id
        PRODUCT_EMBEDDINGS_TABLE_NAME = google_bigquery_table.product_embeddings.table_id
        MATCHED_PRODUCTS_TABLE_NAME   = google_bigquery_table.matched_products.table_id
        NUM_OF_MATCHED_PRODUCTS       = var.number_of_matched_products
        MERCHANT_ID                   = var.merchant_id
      }
    )
    destination_table_name_template = "matched_products"
    write_disposition               = "WRITE_APPEND"
  }
  service_account_name      = var.service_account_email
  notification_pubsub_topic = google_pubsub_topic.matched_products_done.id
  lifecycle {
    prevent_destroy = true
  }
}

resource "google_pubsub_topic" "latest_products_done" {
  name    = "latest-products-completed"
  project = var.project_id
}

resource "google_bigquery_data_transfer_config" "latest_products" {
  display_name   = "latest_products_scheduled"
  data_source_id = "scheduled_query"
  schedule       = "every 24 hours"
  disabled       = !var.enable_scheduling
  schedule_options {
    # Anchor start time to 2 AM UTC to allow for earlier transfer to complete.
    start_time = "2026-05-15T02:00:00Z"
  }
  params = {
    query = templatefile("${path.module}/templates/latest_products.sql",
      {
        PROJECT_ID  = var.project_id
        DATASET_ID  = google_bigquery_dataset.dataset.dataset_id
        MERCHANT_ID = var.merchant_id
      }
    )
  }
  service_account_name      = var.service_account_email
  notification_pubsub_topic = google_pubsub_topic.latest_products_done.id
  lifecycle {
    prevent_destroy = true
  }
}
