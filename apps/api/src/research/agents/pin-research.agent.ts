import { Injectable, Logger } from '@nestjs/common';
import { ResearchAgent, AgentInput, AgentOutput, DiscoveredKeyword } from './agent.interface';

@Injectable()
export class PinResearchAgent implements ResearchAgent {
  readonly agentType = 'pin_research';
  private readonly logger = new Logger(PinResearchAgent.name);

  async execute(input: AgentInput): Promise<AgentOutput> {
    this.logger.log(`Researching pins for: "${input.primaryKeyword}"`);

    const keywords = this.extractKeywordsFromPinData(input.primaryKeyword);

    return {
      keywords,
      metadata: { pinsAnalyzed: keywords.length },
    };
  }

  private extractKeywordsFromPinData(primaryKeyword: string): DiscoveredKeyword[] {
    const words = primaryKeyword.toLowerCase().split(/\s+/);
    const related: string[] = [];

    const topicExpansions: Record<string, string[]> = {
      decor: ['wall art', 'centerpiece', 'shelf styling', 'accent pieces', 'throw pillows'],
      fashion: ['outfit', 'street style', 'capsule wardrobe', 'layering', 'accessories'],
      food: ['recipe', 'meal prep', 'healthy eating', 'comfort food', 'snack ideas'],
      garden: ['landscaping', 'container plants', 'raised beds', 'flower arrangement', 'herbs'],
      craft: ['handmade', 'paper craft', 'resin art', 'embroidery', 'woodworking'],
      wedding: ['bridal', 'reception decor', 'bouquet', 'table setting', 'invitation'],
      beauty: ['skincare routine', 'makeup tutorial', 'hair styling', 'nail art', 'self care'],
      travel: ['itinerary', 'packing tips', 'hidden gems', 'photography spots', 'budget travel'],
    };

    for (const word of words) {
      const expansions = topicExpansions[word];
      if (expansions) {
        for (const exp of expansions) {
          related.push(`${primaryKeyword} ${exp}`);
        }
      }
    }

    if (related.length === 0) {
      const generic = ['inspiration board', 'trending', 'popular pins', 'new ideas', 'must try'];
      for (const g of generic) {
        related.push(`${primaryKeyword} ${g}`);
      }
    }

    return related.map((kw) => ({
      keyword: kw,
      source: 'pin_content',
      rawData: { derivedFrom: primaryKeyword },
    }));
  }
}
