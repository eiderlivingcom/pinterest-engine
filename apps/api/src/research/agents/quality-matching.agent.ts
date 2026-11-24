import { Injectable, Logger } from '@nestjs/common';
import { ResearchAgent, AgentInput, AgentOutput, DiscoveredKeyword } from './agent.interface';

@Injectable()
export class QualityMatchingAgent implements ResearchAgent {
  readonly agentType = 'quality_matching';
  private readonly logger = new Logger(QualityMatchingAgent.name);

  async execute(input: AgentInput): Promise<AgentOutput> {
    this.logger.log(`Quality-scoring keywords for campaign ${input.campaignId}`);

    const scored = this.scoreAndDeduplicate(input);

    return {
      keywords: scored,
      metadata: {
        inputCount: input.existingKeywords?.length ?? 0,
        qualifiedCount: scored.filter((k) => k.rawData?.isQualified).length,
        deduplicated: (input.existingKeywords?.length ?? 0) - scored.length,
      },
    };
  }

  private scoreAndDeduplicate(input: AgentInput): DiscoveredKeyword[] {
    const existing = input.existingKeywords || [];
    const seen = new Map<string, DiscoveredKeyword>();

    for (const kw of existing) {
      const normalized = this.normalize(kw);
      if (seen.has(normalized)) continue;

      const relevance = this.computeRelevance(kw, input.primaryKeyword);
      const opportunity = this.computeOpportunity(kw);
      const isQualified = relevance >= 0.4 && opportunity >= 0.3;

      seen.set(normalized, {
        keyword: kw,
        source: 'quality_matching',
        intent: this.classifyIntent(kw),
        rawData: {
          relevanceScore: Math.round(relevance * 100) / 100,
          opportunityScore: Math.round(opportunity * 100) / 100,
          isQualified,
          normalized,
        },
      });
    }

    return Array.from(seen.values()).sort(
      (a, b) =>
        ((b.rawData?.relevanceScore ?? 0) + (b.rawData?.opportunityScore ?? 0)) -
        ((a.rawData?.relevanceScore ?? 0) + (a.rawData?.opportunityScore ?? 0)),
    );
  }

  private normalize(keyword: string): string {
    return keyword
      .toLowerCase()
      .trim()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ');
  }

  private computeRelevance(keyword: string, primary: string): number {
    const kwWords = new Set(this.normalize(keyword).split(' '));
    const primaryWords = new Set(this.normalize(primary).split(' '));

    let overlap = 0;
    for (const w of primaryWords) {
      if (kwWords.has(w)) overlap++;
    }

    const jaccardBase = overlap / (kwWords.size + primaryWords.size - overlap);
    const lengthBonus = keyword.split(' ').length >= 3 ? 0.1 : 0;
    const containsBonus = keyword.toLowerCase().includes(primary.toLowerCase()) ? 0.2 : 0;

    return Math.min(1, jaccardBase + lengthBonus + containsBonus);
  }

  private computeOpportunity(keyword: string): number {
    const wordCount = keyword.split(/\s+/).length;

    let score = 0.5;
    if (wordCount >= 3) score += 0.15;
    if (wordCount >= 4) score += 0.1;
    if (/ideas|inspiration|aesthetic|diy|tutorial/.test(keyword.toLowerCase())) score += 0.1;
    if (/buy|shop|price/.test(keyword.toLowerCase())) score += 0.05;
    if (wordCount === 1) score -= 0.2;

    return Math.max(0, Math.min(1, score));
  }

  private classifyIntent(keyword: string): string {
    const kw = keyword.toLowerCase();
    if (/buy|shop|price|cheap|affordable|deal|discount/.test(kw)) return 'product';
    if (/best|top|review|compare|vs|worth/.test(kw)) return 'commercial';
    if (/how|tutorial|diy|guide|tips|step|learn/.test(kw)) return 'informational';
    if (/aesthetic|inspiration|ideas|mood|vibe|dream/.test(kw)) return 'inspirational';
    if (/spring|summer|fall|winter|christmas|holiday|valentine|easter/.test(kw)) return 'seasonal';
    if (/who|what|audience|demographic|persona/.test(kw)) return 'audience';
    if (/problem|solve|fix|help|struggle/.test(kw)) return 'problem';
    return 'informational';
  }
}
