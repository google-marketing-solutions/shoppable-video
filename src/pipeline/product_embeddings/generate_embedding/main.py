# Copyright 2025 Google LLC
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


"""HTTP Cloud Function for generating product embeddings.

This Cloud Function is triggered by an HTTP POST request containing product
data. It generates an embedding for the product and stores the result in
BigQuery.
"""

import datetime
import logging
import time

import functions_framework
import generate_embedding_lib

try:
  from shared import common  # pylint: disable=g-import-not-at-top
  from shared import embeddings  # pylint: disable=g-import-not-at-top
  from shared import logging_config  # pylint: disable=g-import-not-at-top
except ImportError:
  # This handles cases when code is not deployed using Terraform
  from ...shared import common  # pylint: disable=g-import-not-at-top, relative-beyond-top-level
  from ...shared import embeddings  # pylint: disable=g-import-not-at-top, relative-beyond-top-level
  from ...shared import logging_config  # pylint: disable=g-import-not-at-top, relative-beyond-top-level

logging_config.configure_logging()
logger = logging.getLogger(__name__)

# Environment Global Variables
PROJECT_ID = common.get_env_var('PROJECT_ID')
GOOGLE_API_KEY = common.get_env_var('GOOGLE_API_KEY')

# BigQuery Variables
DATASET_ID = common.get_env_var('DATASET_ID')
TABLE_NAME = common.get_env_var('TABLE_NAME')
TABLE_ID = f'{PROJECT_ID}.{DATASET_ID}.{TABLE_NAME}'

# Embedding Variables
EMBEDDING_MODEL_NAME = common.get_env_var('EMBEDDING_MODEL_NAME')
EMBEDDING_DIMENSIONALITY = int(common.get_env_var('EMBEDDING_DIMENSIONALITY'))

EMBED_IMAGES = bool(common.get_env_var('EMBED_IMAGES'))
NUM_IMAGES_TO_EMBED = int(common.get_env_var('NUM_IMAGES_TO_EMBED'))

multimodal_embedding_generator = embeddings.MultimodalEmbeddingGenerator(
    embedding_model_name=EMBEDDING_MODEL_NAME,
    embedding_dimensionality=EMBEDDING_DIMENSIONALITY,
)
bigquery_connector = generate_embedding_lib.BigQueryConnector(
    embedding_table_name=TABLE_ID
)


def _generate_embedding(product: common.Product, retry_count: int = 0) -> None:
  """Generates embeddings for a product and stores them.

  Args:
    product: The product to process.
    retry_count: The number of times this task has been retried.

  Raises:
    Exception: For any errors during execution.
  """
  if retry_count > 0:
    logger.info(
        'Retry detected (count: %d). Checking BQ for product: %s',
        retry_count,
        product.offer_id,
    )
    if bigquery_connector.is_product_already_processed(product.offer_id):
      logger.info(
          'Product %s already processed successfully in a previous attempt.'
          ' Skipping.',
          product.offer_id,
      )
      return

  start_dt = datetime.datetime.now(datetime.timezone.utc)
  start_time = time.perf_counter()
  durations = {}
  file_references = None

  try:
    text_for_embedding = product.get_text_for_embedding()
    if EMBED_IMAGES:
      image_links = product.get_image_links()
      t0 = time.perf_counter()
      file_references = [
          multimodal_embedding_generator.upload_image_from_url(url=image_link)
          for image_link in image_links[:NUM_IMAGES_TO_EMBED]
      ]
      durations['image_upload_s'] = round(time.perf_counter() - t0, 2)
    else:
      file_references = None

    t0 = time.perf_counter()
    embedding = multimodal_embedding_generator.generate_embedding(
        text=text_for_embedding,
        resource_id=product.offer_id,
        files=file_references,
    )
    durations['embedding_generation_s'] = round(time.perf_counter() - t0, 2)

    t0 = time.perf_counter()
    bigquery_connector.insert_embedding_for_product(
        product=product,
        embedding=embedding,
        embedding_model_id=EMBEDDING_MODEL_NAME,
    )
    durations['bigquery_insert_s'] = round(time.perf_counter() - t0, 2)

    end_dt = datetime.datetime.now(datetime.timezone.utc)
    total_duration = round(time.perf_counter() - start_time, 2)

    logger.info(
        'Product embedding completed. Offer ID: %s, Total Duration: %.2fs. '
        'Started: %s, Finished: %s',
        product.offer_id,
        total_duration,
        start_dt.isoformat(),
        end_dt.isoformat(),
        extra={
            'json_fields': {
                'status': 'COMPLETED',
                'timing': {
                    'start_time': start_dt.isoformat(),
                    'end_time': end_dt.isoformat(),
                    'total_duration_s': total_duration,
                    'steps': durations,
                },
            }
        },
    )
  finally:
    for file_reference in file_references or []:
      try:
        if file_reference.name:
          multimodal_embedding_generator.genai_client.files.delete(
              name=file_reference.name
          )
      except Exception:  # pylint: disable=broad-exception-caught
        logger.info(
            'Unable to delete file reference for embeddings: %s',
            str(file_reference),
        )


@functions_framework.http
def run(request):
  """HTTP Cloud Function.

  Args:
      request (flask.Request): The request object.
        <https://flask.palletsprojects.com/en/1.1.x/api/#incoming-request-data>

  Returns:
      The response text, or any set of values that can be turned into a
      Response object using `make_response`
      <https://flask.palletsprojects.com/en/1.1.x/api/#flask.make_response>.
  Note:
      For more information on how Flask integrates with Cloud
      Functions, see the `Writing HTTP functions` page.
      <https://cloud.google.com/functions/docs/writing/http#http_frameworks>
  """

  if request.method != 'POST':
    return 'Method Not Allowed', 405
  if request.content_type != 'application/json':
    return 'Unsupported Media Type', 415

  try:
    request_json = request.get_json(silent=True)
    if not request_json:
      return 'Bad Request: No JSON data provided', 400
    if 'product' not in request_json:
      return 'Bad Request: No product provided', 400
    product = common.Product(**request_json.get('product'))

  except (TypeError, ValueError) as e:
    return f'Bad Request: Invalid JSON format: {e}', 400

  try:
    retry_count = int(request.headers.get('X-CloudTasks-TaskRetryCount', 0))
    _generate_embedding(product, retry_count)
  except Exception:  # pylint: disable=broad-exception-caught
    logger.exception('An unexpected error occurred during embedding generation')
    return 'Internal Server Error', 500

  return 'OK', 200
