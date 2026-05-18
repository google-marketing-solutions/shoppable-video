// Copyright 2025 Google LLC
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {
  AdsEntityStatus,
  AdGroupInsertionStatus,
  Candidate,
  CandidateStatus,
  Destination,
  IdentifiedProduct,
  MatchedProduct,
  ProductInsertionStatus,
  SubmissionMetadata,
  Video,
  VideoAnalysis,
  VideoAnalysisSummary,
  LinkedVideoDestination,
} from '../models';

/**
 * Represents a variant object from the backend.
 */
export interface BackendVariant {
  variant_offer_id: string;
  variant_title: string;
  variant_brand: string;
}

/**
 * Maps a backend Variant (snake_case) to the frontend model (camelCase).
 * @param data The backend variant data.
 * @return The frontend variant object.
 */
export function mapVariant(data: BackendVariant) {
  return {
    variantOfferId: data.variant_offer_id,
    variantTitle: data.variant_title,
    variantBrand: data.variant_brand,
  };
}

/**
 * Represents a matched product object from the backend, typically with snake_case keys.
 */
export interface BackendMatchedProduct {
  matched_product_offer_id: string;
  matched_product_title: string;
  matched_product_brand: string;
  matched_product_link?: string;
  matched_product_image_link?: string;
  matched_product_availability?: string;
  matched_timestamp: string;
  distance: number;
  candidate_status: BackendCandidateStatus;
  variants?: BackendVariant[];
}

/**
 * Maps a backend MatchedProduct (snake_case) to the frontend model (camelCase).
 * @param data The backend matched product data.
 * @return The frontend matched product object.
 */
export function mapMatchedProduct(data: BackendMatchedProduct): MatchedProduct {
  return {
    matchedProductOfferId: data.matched_product_offer_id,
    matchedProductTitle: data.matched_product_title,
    matchedProductBrand: data.matched_product_brand,
    matchedProductLink: data.matched_product_link,
    matchedProductImageLink: data.matched_product_image_link,
    matchedProductAvailability: data.matched_product_availability,
    timestamp: data.matched_timestamp,
    distance: data.distance,
    status: data.candidate_status?.status || 'UNREVIEWED',
    variants: data.variants ? data.variants.map(mapVariant) : undefined,
  };
}

/**
 * Represents a product identified from the backend, typically with snake_case keys.
 */
export interface BackendIdentifiedProduct {
  uuid: string;
  title: string;
  description: string;
  relevance_reasoning: string;
  video_timestamp: number;
  matched_products: BackendMatchedProduct[];
}

/**
 * Maps a backend IdentifiedProduct (snake_case) to the frontend model (camelCase).
 * @param data The backend identified product data.
 * @return The frontend identified product object.
 */
export function mapIdentifiedProduct(
  data: BackendIdentifiedProduct
): IdentifiedProduct {
  return {
    productUuid: data.uuid,
    title: data.title,
    description: data.description,
    relevanceReasoning: data.relevance_reasoning,
    videoTimestamp: data.video_timestamp,
    matchedProducts: (data.matched_products || []).map(mapMatchedProduct),
  };
}

/**
 * Represents metadata for a video from the backend.
 */
export interface BackendVideoMetadata {
  title?: string | null;
  description?: string | null;
}

/**
 * Represents a video object from the backend, typically with snake_case keys.
 */
export interface BackendVideo {
  uuid: string;
  source: string;
  video_id: string | null;
  gcs_uri: string | null;
  md5_hash: string | null;
  metadata?: BackendVideoMetadata | null;
}

/**
 * Maps a backend Video (snake_case) to the frontend model (camelCase).
 * @param data The backend video data.
 * @return The frontend video object.
 */
export function mapVideo(data: BackendVideo): Video {
  return {
    uuid: data.uuid,
    source: data.source,
    videoId: data.video_id,
    gcsUri: data.gcs_uri,
    md5Hash: data.md5_hash,
    metadata: data.metadata,
  };
}

/**
 * Represents a video analysis summary object from the backend.
 */
export interface BackendVideoAnalysisSummary {
  video: BackendVideo;
  identified_products_count: number;
  matched_products_count: number;
  approved_products_count: number;
  status: string;
}

/**
 * Represents a paginated video analysis summary response from the backend.
 */
export interface BackendPaginatedVideoAnalysisSummary {
  items: BackendVideoAnalysisSummary[];
  total_count: number;
  limit: number;
  offset: number;
}

/**
 * Maps a backend VideoAnalysisSummary (snake_case) to the frontend model (camelCase).
 * @param data The backend video analysis summary data.
 * @return The frontend video analysis summary object.
 */
export function mapVideoAnalysisSummary(
  data: BackendVideoAnalysisSummary
): VideoAnalysisSummary {
  return {
    video: mapVideo(data.video),
    identifiedProductsCount: data.identified_products_count,
    matchedProductsCount: data.matched_products_count,
    approvedProductsCount: data.approved_products_count,
    status: data.status,
  };
}

/**
 * Represents a video analysis object from the backend, typically with snake_case keys.
 */
export interface BackendVideoAnalysis {
  video: BackendVideo;
  identified_products: BackendIdentifiedProduct[];
}

/**
 * Maps a backend VideoAnalysis (snake_case) to the frontend model (camelCase).
 * @param data The backend video analysis data.
 * @return The frontend video analysis object.
 */
export function mapVideoAnalysis(data: BackendVideoAnalysis): VideoAnalysis {
  return {
    video: mapVideo(data.video),
    identifiedProducts: (data.identified_products || []).map(
      mapIdentifiedProduct
    ),
  };
}

/**
 * Represents a Destination object from the backend, used within submission metadata.
 * These typically contain identifiers for ad campaigns.
 */
export interface BackendDestination {
  ad_group_id: number;
  campaign_id: number;
  customer_id: number;
  ad_group_name?: string;
}

/**
 * Represents the submission metadata for a candidate status from the backend,
 * typically with snake_case keys. This provides details about why a specific
 * candidate was approved or disapproved.
 */
export interface BackendSubmissionMetadata {
  video_uuid?: string;
  offer_ids?: string;
  destinations?: BackendDestination[];
  submitting_user?: string;
  cpc?: number;
  strategy?: 'PRESERVE' | 'PURGE';
}

/**
 * Represents a candidate status object from the backend.
 */
export interface BackendCandidateStatus {
  status: string;
  user?: string | null;
  is_added_by_user?: boolean | null;
  modified_timestamp?: string | null;
  submission_metadata?: BackendSubmissionMetadata;
}

/**
 * Represents a candidate object from the backend.
 */
export interface BackendCandidate {
  video_analysis_uuid: string;
  identified_product_uuid: string;
  candidate_offer_id: string;
  candidate_status: BackendCandidateStatus;
}

/**
 * Maps a frontend Destination (camelCase) to the backend model (snake_case).
 * @param data The frontend destination data.
 * @return The backend destination object.
 */
export function mapToBackendDestination(data: Destination): BackendDestination {
  return {
    ad_group_id: data.adGroupId,
    campaign_id: data.campaignId,
    customer_id: data.customerId,
    ad_group_name: data.adGroupName,
  };
}

/**
 * Maps a frontend CandidateStatus (camelCase) to the backend model (snake_case).
 * @param data The frontend candidate status data.
 * @return The backend candidate status object.
 */
export function mapToBackendCandidateStatus(
  data: CandidateStatus
): BackendCandidateStatus {
  return {
    status: data.status,
    user: data.user,
    is_added_by_user: data.isAddedByUser,
    modified_timestamp: data.modifiedTimestamp,
    submission_metadata: data.submissionMetadata
      ? {
          video_uuid: data.submissionMetadata.videoUuid,
          offer_ids: data.submissionMetadata.offerIds,
          destinations: data.submissionMetadata.destinations?.map(
            mapToBackendDestination
          ),
          submitting_user: data.submissionMetadata.submittingUser,
          cpc: data.submissionMetadata.cpc,
          strategy: data.submissionMetadata.strategy,
        }
      : undefined,
  };
}

/**
 * Maps a frontend Candidate (camelCase) to the backend model (snake_case).
 * @param data The frontend candidate data.
 * @return The backend candidate object.
 */
export function mapToBackendCandidate(data: Candidate): BackendCandidate {
  return {
    video_analysis_uuid: data.videoAnalysisUuid,
    identified_product_uuid: data.identifiedProductUuid,
    candidate_offer_id: data.candidateOfferId,
    candidate_status: mapToBackendCandidateStatus(data.candidateStatus),
  };
}

/**
 * Maps a frontend SubmissionMetadata (camelCase) to the backend model (snake_case).
 * @param data The frontend submission metadata.
 * @return The backend submission metadata object.
 */
export function mapToBackendSubmissionMetadata(
  data: SubmissionMetadata
): BackendSubmissionMetadata {
  return {
    video_uuid: data.videoUuid,
    offer_ids: data.offerIds,
    destinations: data.destinations?.map(mapToBackendDestination),
    submitting_user: data.submittingUser,
    cpc: data.cpc,
    strategy: data.strategy,
  };
}

/**
 * Represents the status of a product insertion from the backend.
 */
export interface BackendProductInsertionStatus {
  offer_id: string;
  status: string;
  error_message?: string;
}

/**
 * Represents the status of an Ads entity insertion from the backend.
 */
export interface BackendAdsEntityStatus {
  customer_id: number;
  customer_name?: string;
  campaign_id: number;
  campaign_name?: string;
  ad_group_id: number;
  ad_group_name?: string;
  products: BackendProductInsertionStatus[];
  error_message?: string;
}

/**
 * Represents the status of an Ad Group insertion request from the backend.
 */
export interface BackendAdGroupInsertionStatus {
  requestUuid?: string; // Legacy support if needed, but likely snake_case
  request_uuid: string;
  video_analysis_uuid: string;
  video?: BackendVideo;
  submitting_user?: string;
  strategy?: string;
  status: string;
  error_message?: string;
  ads_entities: BackendAdsEntityStatus[];
  timestamp: string;
}

/**
 * Represents a paginated response for Ad Group insertion statuses from the backend.
 */
export interface BackendPaginatedAdGroupInsertionStatus {
  items: BackendAdGroupInsertionStatus[];
  total_count: number;
  limit: number;
  offset: number;
}

/**
 * Maps a backend ProductInsertionStatus (snake_case) to the frontend model (camelCase).
 * @param data The backend product insertion status data.
 * @return The frontend product insertion status object.
 */
export function mapProductInsertionStatus(
  data: BackendProductInsertionStatus
): ProductInsertionStatus {
  return {
    offerId: data.offer_id,
    status: data.status,
    errorMessage: data.error_message,
  };
}

/**
 * Maps a backend AdsEntityStatus (snake_case) to the frontend model (camelCase).
 * @param data The backend ads entity status data.
 * @return The frontend ads entity status object.
 */
export function mapAdsEntityStatus(
  data: BackendAdsEntityStatus
): AdsEntityStatus {
  return {
    customerId: data.customer_id,
    customerName: data.customer_name,
    campaignId: data.campaign_id,
    campaignName: data.campaign_name,
    adGroupId: data.ad_group_id,
    adGroupName: data.ad_group_name,
    products: (data.products || []).map(mapProductInsertionStatus),
    errorMessage: data.error_message,
  };
}

/**
 * Maps a backend model (snake_case) to the frontend model (camelCase).
 * @param data The backend ad group insertion status data.
 * @return The frontend ad group insertion status object.
 */
export function mapAdGroupInsertionStatus(
  data: BackendAdGroupInsertionStatus
): AdGroupInsertionStatus {
  return {
    requestUuid: data.request_uuid,
    videoAnalysisUuid: data.video_analysis_uuid,
    video: data.video ? mapVideo(data.video) : undefined,
    submittingUser: data.submitting_user,
    strategy: data.strategy,
    status: data.status,
    errorMessage: data.error_message,
    adsEntities: (data.ads_entities || []).map(mapAdsEntityStatus),
    timestamp: data.timestamp,
  };
}

/**
 * Represents a linked video destination from the backend.
 */
export interface BackendLinkedVideoDestination {
  customer_id: number;
  customer_name: string;
  campaign_id: number;
  campaign_name: string;
  ad_group_id: number;
  ad_group_name: string;
  video_id: string;
}

/**
 * Maps a backend LinkedVideoDestination (snake_case) to the frontend model (camelCase).
 * @param data The backend linked video destination data.
 * @return The frontend linked video destination object.
 */
export function mapLinkedVideoDestination(
  data: BackendLinkedVideoDestination
): LinkedVideoDestination {
  return {
    customer_id: data.customer_id,
    customer_name: data.customer_name,
    campaign_id: data.campaign_id,
    campaign_name: data.campaign_name,
    ad_group_id: data.ad_group_id,
    ad_group_name: data.ad_group_name,
    video_id: data.video_id,
  };
}
