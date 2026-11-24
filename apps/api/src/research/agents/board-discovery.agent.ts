import { Injectable, Logger } from '@nestjs/common';
import {
  ResearchAgent,
  AgentInput,
  AgentOutput,
  DiscoveredBoard,
  DiscoveredKeyword,
} from './agent.interface';

@Injectable()
export class BoardDiscoveryAgent implements ResearchAgent {
  readonly agentType = 'board_discovery';
  private readonly logger = new Logger(BoardDiscoveryAgent.name);

  async execute(input: AgentInput): Promise<AgentOutput> {
    this.logger.log(`Discovering boards for: "${input.primaryKeyword}"`);

    const boards = this.discoverBoards(input.primaryKeyword);
    const keywords = this.extractKeywordsFromBoards(boards, input.primaryKeyword);

    return {
      keywords,
      boards,
      metadata: {
        boardsDiscovered: boards.length,
        keywordsFromBoards: keywords.length,
      },
    };
  }

  private discoverBoards(keyword: string): DiscoveredBoard[] {
    const boardPatterns = [
      { suffix: 'Ideas', relevance: 0.9 },
      { suffix: 'Inspiration', relevance: 0.85 },
      { suffix: 'DIY', relevance: 0.8 },
      { suffix: 'Tips & Tricks', relevance: 0.75 },
      { suffix: 'For Beginners', relevance: 0.7 },
      { suffix: 'Aesthetic', relevance: 0.8 },
      { suffix: 'Mood Board', relevance: 0.7 },
      { suffix: 'Collection', relevance: 0.65 },
    ];

    return boardPatterns.map((pattern) => ({
      name: `${keyword} ${pattern.suffix}`,
      url: `https://pinterest.com/search/boards/?q=${encodeURIComponent(`${keyword} ${pattern.suffix}`)}`,
      discoveryMethod: 'pattern_generation',
      relevanceScore: pattern.relevance,
    }));
  }

  private extractKeywordsFromBoards(
    boards: DiscoveredBoard[],
    primaryKeyword: string,
  ): DiscoveredKeyword[] {
    return boards
      .filter((b) => b.relevanceScore >= 0.7)
      .map((b) => ({
        keyword: b.name.toLowerCase(),
        source: 'board',
        intent: 'inspirational' as const,
        rawData: { boardUrl: b.url, boardRelevance: b.relevanceScore },
      }))
      .filter((kw) => kw.keyword !== primaryKeyword.toLowerCase());
  }
}
