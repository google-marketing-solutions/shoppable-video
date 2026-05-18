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

/** Represents the result of a video analysis process. */
export interface VideoAnalysis {
  video: Video;
  identifiedProducts: IdentifiedProduct[];
}

/** Represents video metadata and location. */
export interface Video {
  uuid: string;
  source: string;
  videoId: string | null;
  gcsUri: string | null;
  md5Hash: string | null;
  metadata?: VideoMetadata | null;
}

/** Represents metadata for a video. */
export interface VideoMetadata {
  title?: string | null;
  description?: string | null;
}

/** Represents a summary of a video analysis. */
export interface VideoAnalysisSummary {
  video: Video;
  identifiedProductsCount: number;
  matchedProductsCount: number;
  approvedProductsCount: number;
  status: string;
}

/** A paginated response for video analysis summaries. */
export interface PaginatedVideoAnalysisSummary {
  items: VideoAnalysisSummary[];
  totalCount: number;
  limit: number;
  offset: number;
}

/** Represents a product identified within a video. */
export interface IdentifiedProduct {
  productUuid: string;
  title: string;
  description: string;
  relevanceReasoning: string;
  videoTimestamp: number;
  matchedProducts: MatchedProduct[];
}

/** Represents a variant of a matched product. */
export interface Variant {
  variantOfferId: string;
  variantTitle: string;
  variantBrand: string;
}

/** Represents a candidate product matched against an identified product. */
export interface MatchedProduct {
  matchedProductOfferId: string;
  matchedProductTitle: string;
  matchedProductBrand: string;
  matchedProductLink?: string;
  matchedProductImageLink?: string;
  matchedProductAvailability?: string;
  timestamp: string;
  distance: number;
  status: string;
  variants?: Variant[];
}

/** A view model for displaying product information in the UI. */
export interface VideoProductViewModel {
  identifiedProductTitle: string;
  offerId: string;
  distance: number;
}

/** Represents a selected destination for approval. */
export interface Destination {
  adGroupId: number;
  campaignId: number;
  customerId: number;
  adGroupName?: string;
}

/** Represents additional metadata for submission status. */
export interface SubmissionMetadata {
  videoUuid?: string;
  offerIds?: string;
  destinations?: Destination[];
  submittingUser?: string;
  cpc?: number;
  strategy?: 'PRESERVE' | 'PURGE';
}

/** Enum for the status of a product match or analysis step. */
export enum Status {
  APPROVED = 'APPROVED',
  DISAPPROVED = 'DISAPPROVED',
  UNREVIEWED = 'UNREVIEWED',
}

/** Represents the status of a specific candidate product. */
export interface CandidateStatus {
  status: Status;
  user?: string | null;
  isAddedByUser?: boolean | null;
  modifiedTimestamp?: string | null;
  submissionMetadata?: SubmissionMetadata | null;
}

/** Represents a candidate product to be added/updated. */
export interface Candidate {
  videoAnalysisUuid: string;
  identifiedProductUuid: string;
  candidateOfferId: string;
  candidateStatus: CandidateStatus;
}

/** Represents the status of a product insertion. */
export interface ProductInsertionStatus {
  offerId: string;
  status: string;
  errorMessage?: string;
}

/** Represents the status of an Ads entity insertion. */
export interface AdsEntityStatus {
  customerId: number;
  customerName?: string;
  campaignId: number;
  campaignName?: string;
  adGroupId: number;
  adGroupName?: string;
  products: ProductInsertionStatus[];
  errorMessage?: string;
}

/** Enum for Ad Group insertion status types. */
export enum AdGroupInsertionStatusType {
  SUCCESS = 'success',
  FAILED = 'failed',
  PARTIAL_SUCCESS = 'partial_success',
  ALREADY_PRESENT = 'already_present',
}

/** Represents the status of an Ad Group insertion request. */
export interface AdGroupInsertionStatus {
  requestUuid: string;
  videoAnalysisUuid: string;
  video?: Video;
  submittingUser?: string;
  strategy?: string;
  status: string;
  errorMessage?: string;
  adsEntities: AdsEntityStatus[];
  timestamp: string;
}

/** Represents a Google Ads customer account. */
export interface Customer {
  customer_id: number;
  descriptive_name: string;
  is_manager: boolean;
  is_platform_customer_id: boolean;
}

/** Represents a Google Ads Campaign. */
export interface Campaign {
  id: number;
  name: string;
  status: string;
}

/** Represents a Google Ads Ad Group. */
export interface AdGroup {
  id: number;
  name: string;
  status: string;
  campaign_id: number;
  customer_id: number;
}

/** A paginated response for Ad Group insertion statuses. */
export interface PaginatedAdGroupInsertionStatus {
  items: AdGroupInsertionStatus[];
  totalCount: number;
  limit: number;
  offset: number;
}

/** Represents a destination (Customer, Campaign, AdGroup) where a video is already linked. */
export interface LinkedVideoDestination {
  customer_id: number;
  customer_name: string;
  campaign_id: number;
  campaign_name: string;
  ad_group_id: number;
  ad_group_name: string;
  video_id: string;
}
