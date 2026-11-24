import { Injectable, Logger } from '@nestjs/common';
import { ResearchAgent, AgentInput, AgentOutput, DiscoveredKeyword } from './agent.interface';

@Injectable()
export class AiExpansionAgent implements ResearchAgent {
  readonly agentType = 'ai_expansion';
  private readonly logger = new Logger(AiExpansionAgent.name);
  private aiProvider: AiProviderInterface | null = null;

  setAiProvider(provider: AiProviderInterface) {
    this.aiProvider = provider;
  }

  async execute(input: AgentInput): Promise<AgentOutput> {
    this.logger.log(`AI-expanding keywords for: "${input.primaryKeyword}"`);

    let keywords: DiscoveredKeyword[];

    if (this.aiProvider) {
      keywords = await this.expandWithAi(input);
    } else {
      this.logger.warn('No AI provider configured, using rule-based expansion');
      keywords = this.expandWithRules(input.primaryKeyword, input.existingKeywords || []);
    }

    return {
      keywords,
      metadata: {
        method: this.aiProvider ? 'ai' : 'rule_based',
        expanded: keywords.length,
      },
    };
  }

  private async expandWithAi(input: AgentInput): Promise<DiscoveredKeyword[]> {
    const existing = input.existingKeywords?.slice(0, 20).join(', ') || 'none yet';

    const prompt = `You are a Pinterest SEO keyword research expert. Given the primary keyword "${input.primaryKeyword}" and these existing keywords: [${existing}], generate 15-20 NEW unique Pinterest search keywords that:
1. Are actually searched on Pinterest (not generic web keywords)
2. Cover different user intents (inspirational, informational, product, seasonal)
3. Include long-tail variations (3-5 words)
4. Are NOT duplicates of the existing keywords

Return ONLY a JSON array of objects with "keyword" and "intent" fields.
Example: [{"keyword": "modern farmhouse living room ideas", "intent": "inspirational"}]`;

    try {
      const response = await this.aiProvider!.generateText(prompt);
      const parsed = JSON.parse(this.extractJson(response));

      if (!Array.isArray(parsed)) return this.expandWithRules(input.primaryKeyword, input.existingKeywords || []);

      return parsed
        .filter((item: any) => item.keyword && typeof item.keyword === 'string')
        .map((item: any) => ({
          keyword: item.keyword.toLowerCase().trim(),
          source: 'ai_generated',
          intent: item.intent || 'informational',
          rawData: { model: this.aiProvider!.modelName },
        }));
    } catch (err) {
      this.logger.error(`AI expansion failed: ${err}`);
      return this.expandWithRules(input.primaryKeyword, input.existingKeywords || []);
    }
  }

  private expandWithRules(primaryKeyword: string, existing: string[]): DiscoveredKeyword[] {
    const existingSet = new Set(existing.map((k) => k.toLowerCase()));
    const expanded: DiscoveredKeyword[] = [];

    const intentTemplates: Record<string, string[]> = {
      inspirational: [
        '{kw} aesthetic',
        '{kw} mood board',
        '{kw} color palette',
        '{kw} style guide',
        'dreamy {kw}',
      ],
      informational: [
        'how to {kw}',
        '{kw} step by step',
        '{kw} for beginners guide',
        '{kw} mistakes to avoid',
        '{kw} checklist',
      ],
      product: [
        'best {kw} products',
        '{kw} must haves',
        'affordable {kw}',
        '{kw} essentials list',
        'where to buy {kw}',
      ],
      seasonal: [
        'spring {kw}',
        'summer {kw} ideas',
        'fall {kw} inspiration',
        'winter {kw}',
        'holiday {kw}',
      ],
    };

    for (const [intent, templates] of Object.entries(intentTemplates)) {
      for (const template of templates) {
        const kw = template.replace('{kw}', primaryKeyword).toLowerCase();
        if (!existingSet.has(kw)) {
          expanded.push({ keyword: kw, source: 'ai_generated', intent });
        }
      }
    }

    return expanded;
  }

  private extractJson(text: string): string {
    const match = text.match(/\[[\s\S]*\]/);
    return match ? match[0] : '[]';
  }
}

export interface AiProviderInterface {
  modelName: string;
  generateText(prompt: string): Promise<string>;
}
