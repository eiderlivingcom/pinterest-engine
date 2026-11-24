import { Injectable, Logger } from '@nestjs/common';
import { ResearchAgent, AgentInput, AgentOutput, DiscoveredKeyword } from './agent.interface';

@Injectable()
export class AutocompleteAgent implements ResearchAgent {
  readonly agentType = 'autocomplete';
  private readonly logger = new Logger(AutocompleteAgent.name);

  async execute(input: AgentInput): Promise<AgentOutput> {
    this.logger.log(`Running autocomplete for: "${input.primaryKeyword}"`);

    const suggestions = await this.fetchSuggestions(input.primaryKeyword);

    const keywords: DiscoveredKeyword[] = suggestions.map((s) => ({
      keyword: s,
      source: 'autocomplete',
      intent: undefined,
      rawData: { query: input.primaryKeyword },
    }));

    return {
      keywords,
      metadata: { suggestionsFound: suggestions.length },
    };
  }

  private async fetchSuggestions(query: string): Promise<string[]> {
    try {
      const url = `https://api.pinterest.com/v3/search/suggestions/?query=${encodeURIComponent(query)}&count=20`;
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data?.suggestions)) {
          return data.suggestions.map((s: any) => s.query || s.label || s).filter(Boolean);
        }
      }
    } catch {
      this.logger.debug('Pinterest autocomplete API unavailable, using fallback');
    }

    return this.generateFallbackSuggestions(query);
  }

  private generateFallbackSuggestions(query: string): string[] {
    const modifiers = [
      'for home', 'aesthetic', 'minimalist', 'boho', 'rustic',
      'modern', 'vintage', 'scandinavian', 'farmhouse', 'coastal',
      'on a budget', 'luxury', 'small space', 'apartment',
      'bedroom', 'living room', 'kitchen', 'bathroom', 'outdoor',
    ];

    return modifiers.slice(0, 12).map((m) => `${query} ${m}`);
  }
}
