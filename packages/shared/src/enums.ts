export const WorkspaceRole = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
  VIEWER: 'viewer',
} as const;
export type WorkspaceRole = (typeof WorkspaceRole)[keyof typeof WorkspaceRole];

export const CampaignStatus = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
} as const;
export type CampaignStatus = (typeof CampaignStatus)[keyof typeof CampaignStatus];

export const KeywordSource = {
  AUTOCOMPLETE: 'autocomplete',
  PIN_CONTENT: 'pin_content',
  BOARD: 'board',
  AI_GENERATED: 'ai_generated',
  MANUAL: 'manual',
  EXTENSION: 'extension',
} as const;
export type KeywordSource = (typeof KeywordSource)[keyof typeof KeywordSource];

export const KeywordIntent = {
  PRODUCT: 'product',
  COMMERCIAL: 'commercial',
  INFORMATIONAL: 'informational',
  INSPIRATIONAL: 'inspirational',
  SEASONAL: 'seasonal',
  AUDIENCE: 'audience',
  PROBLEM: 'problem',
  COMPARISON: 'comparison',
} as const;
export type KeywordIntent = (typeof KeywordIntent)[keyof typeof KeywordIntent];

export const AiProvider = {
  GEMINI: 'gemini',
  OPENAI: 'openai',
} as const;
export type AiProvider = (typeof AiProvider)[keyof typeof AiProvider];

export const ApprovalStatus = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const PublishStatus = {
  QUEUED: 'queued',
  SCHEDULED: 'scheduled',
  SUBMITTED: 'submitted',
  PUBLISHED: 'published',
  FAILED: 'failed',
  AWAITING_HUMAN: 'awaiting_human',
  VERIFICATION_PENDING: 'verification_pending',
} as const;
export type PublishStatus = (typeof PublishStatus)[keyof typeof PublishStatus];

export const PublishMethod = {
  API: 'api',
  CHROME_ASSISTED: 'chrome_assisted',
} as const;
export type PublishMethod = (typeof PublishMethod)[keyof typeof PublishMethod];

export const BoardType = {
  OWNED: 'owned',
  EXTERNAL: 'external',
  AI_SUGGESTED: 'ai_suggested',
} as const;
export type BoardType = (typeof BoardType)[keyof typeof BoardType];
