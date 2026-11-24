import { Injectable, Logger } from '@nestjs/common';
import { ResearchAgent, AgentInput, AgentOutput, DiscoveredKeyword } from './agent.interface';

@Injectable()
export class PlannerAgent implements ResearchAgent {
  readonly agentType = 'planner';
  private readonly logger = new Logger(PlannerAgent.name);

  async execute(input: AgentInput): Promise<AgentOutput> {
    this.logger.log(`Planning research for: "${input.primaryKeyword}"`);

    const variations = this.generateQueryVariations(input.primaryKeyword);
    const keywords: DiscoveredKeyword[] = variations.map((kw) => ({
      keyword: kw,
      source: 'planner',
      intent: this.classifyIntent(kw),
    }));

    return {
      keywords,
      metadata: {
        queriesPlanned: variations.length,
        primaryKeyword: input.primaryKeyword,
      },
    };
  }

  private generateQueryVariations(keyword: string): string[] {
    const words = keyword.toLowerCase().trim().split(/\s+/);
    const variations = new Set<string>();

    variations.add(keyword.toLowerCase());

    const prefixes = ['best', 'top', 'diy', 'easy', 'simple', 'modern', 'cheap', 'luxury'];
    const suffixes = ['ideas', 'inspiration', 'aesthetic', 'tips', 'tutorial', 'for beginners', '2025'];

    for (const prefix of prefixes.slice(0, 3)) {
      variations.add(`${prefix} ${keyword.toLowerCase()}`);
    }
    for (const suffix of suffixes.slice(0, 4)) {
      variations.add(`${keyword.toLowerCase()} ${suffix}`);
    }

    if (words.length >= 2) {
      variations.add(words.slice(0, 2).join(' '));
      variations.add(words.join(' ') + ' style');
    }

    return Array.from(variations);
  }

  private classifyIntent(keyword: string): string {
    const kw = keyword.toLowerCase();
    if (/buy|shop|price|cheap|affordable|deal/.test(kw)) return 'product';
    if (/best|top|review|compare|vs/.test(kw)) return 'commercial';
    if (/how|tutorial|diy|guide|tips|step/.test(kw)) return 'informational';
    if (/aesthetic|inspiration|ideas|mood|vibe/.test(kw)) return 'inspirational';
    if (/spring|summer|fall|winter|christmas|holiday|2025/.test(kw)) return 'seasonal';
    return 'informational';
  }
}
