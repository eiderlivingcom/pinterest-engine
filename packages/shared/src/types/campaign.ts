import type { CampaignStatus } from '../enums.js';

export interface CreateCampaignRequest {
  name: string;
  primaryKeyword: string;
  destinationUrl: string;
  description?: string;
  pinCountRequested: number;
  pinterestAccountId?: number;
  autopilotEnabled?: boolean;
}

export interface CampaignResponse {
  id: number;
  name: string;
  primaryKeyword: string;
  destinationUrl: string;
  description: string | null;
  pinCountRequested: number;
  status: CampaignStatus;
  autopilotEnabled: boolean;
  pinterestAccountId: number | null;
  driveFolderId: string | null;
  createdAt: string;
  updatedAt: string;
}
