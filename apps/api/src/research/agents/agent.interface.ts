export interface AgentInput {
  campaignId: number;
  primaryKeyword: string;
  runId: number;
  existingKeywords?: string[];
  config?: Record<string, any>;
}

export interface DiscoveredKeyword {
  keyword: string;
  source: string;
  intent?: string;
  rawData?: Record<string, any>;
}

export interface DiscoveredBoard {
  name: string;
  url: string;
  pinCount?: number;
  followerCount?: number;
  discoveryMethod: string;
  relevanceScore: number;
}

export interface AgentOutput {
  keywords: DiscoveredKeyword[];
  boards?: DiscoveredBoard[];
  metadata?: Record<string, any>;
}

export interface ResearchAgent {
  readonly agentType: string;
  execute(input: AgentInput): Promise<AgentOutput>;
}
