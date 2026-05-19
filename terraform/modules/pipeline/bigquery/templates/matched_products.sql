-- Copyright 2025 Google LLC

-- Licensed under the Apache License, Version 2.0 (the "License");
-- you may not use this file except in compliance with the License.
-- You may obtain a copy of the License at

--     https://www.apache.org/licenses/LICENSE-2.0

-- Unless required by applicable law or agreed to in writing, software
-- distributed under the License is distributed on an "AS IS" BASIS,
-- WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
-- See the License for the specific language governing permissions and
-- limitations under the License.

WITH
  IdentifiedProducts AS (
    SELECT
      IP.uuid,
      IP.title,
      IP.description,
      IP.embedding
    FROM
      `${PROJECT_ID}.${DATASET_ID}.${VIDEO_ANALYSIS_TABLE_NAME}`,
      UNNEST(identified_products) AS IP
    WHERE
      `status` = 'SUCCESS'
      -- Exclude identified products that have already found a successful match
      AND IP.uuid NOT IN (
        SELECT DISTINCT
          uuid
        FROM
          `${PROJECT_ID}.${DATASET_ID}.${MATCHED_PRODUCTS_TABLE_NAME}`
      )
  )
SELECT
  CURRENT_TIMESTAMP() AS `timestamp`,
  query.uuid,
  query.title AS identified_product_title,
  query.description AS identified_product_description,
  base.id AS matched_product_offer_id,
  P.title AS matched_product_title,
  P.brand AS matched_product_brand,
  distance
FROM
  VECTOR_SEARCH(
    TABLE `${PROJECT_ID}.${DATASET_ID}.${PRODUCT_EMBEDDINGS_TABLE_NAME}`,
    'embedding',
    (SELECT uuid, title, embedding, `description` FROM IdentifiedProducts),
    'embedding',
    top_k => ${NUM_OF_MATCHED_PRODUCTS}) AS VS
INNER JOIN
  (
    SELECT
      offer_id,
      title,
      brand,
    FROM
      `${PROJECT_ID}.${DATASET_ID}.Products_${MERCHANT_ID}_Latest`
    QUALIFY
      ROW_NUMBER() OVER (
        PARTITION BY offer_id
        ORDER BY
          IF(channel = 'online', 1, 0) DESC,
          IF(content_language = 'en', 1, 0) DESC
      ) = 1
  ) AS P
  ON VS.base.id = P.offer_id
WHERE
  NOT EXISTS (
    SELECT 1
    FROM
      `${PROJECT_ID}.${DATASET_ID}.${MATCHED_PRODUCTS_TABLE_NAME}` AS existing
    WHERE
      existing.uuid = VS.query.uuid
      AND existing.matched_product_offer_id = VS.base.id
  );
