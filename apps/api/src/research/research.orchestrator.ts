import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiProviderService } from '../ai-provider/ai-provider.service';
import {
  PlannerAgent,
  AutocompleteAgent,
  PinResearchAgent,
  BoardDiscoveryAgent,
  AiExpansionAgent,
  QualityMatchingAgent,
} from './agents';
import type { AgentInput, AgentOutput, DiscoveredKeyword, DiscoveredBoard } from './agents';

@Injectable()
export class ResearchOrchestrator {
  private readonly logger = new Logger(ResearchOrchestrator.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiProviderService: AiProviderService,
    private readonly planner: PlannerAgent,
    private readonly autocomplete: AutocompleteAgent,
    private readonly pinResearch: PinResearchAgent,
    private readonly boardDiscovery: BoardDiscoveryAgent,
    private readonly aiExpansion: AiExpansionAgent,
    private readonly qualityMatching: QualityMatchingAgent,
  ) {
    const aiAdapter = this.aiProviderService.getAdapter();
    if (aiAdapter) {
      this.aiExpansion.setAiProvider({
        modelName: aiAdapter.modelName,
        generateText: (prompt: string) =>
          aiAdapter.generateText({ prompt }).then((r) => r.text),
      });
    }
  }

  async executeRun(campaignId: number, runType: string = 'full'): Promise<number> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: BigInt(campaignId) },
    });
    if (!campaign) throw new Error(`Campaign ${campaignId} not found`);

    const run = await this.prisma.researchRun.create({
      data: {
        campaignId: BigInt(campaignId),
        runType,
        status: 'running',
        startedAt: new Date(),
      },
    });
    const runId = Number(run.id);

    this.logger.log(`Research run ${runId} started for campaign ${campaignId}`);

    try {
      const existingKws = await this.prisma.campaignKeyword.findMany({
        where: { campaignId: BigInt(campaignId) },
        select: { keyword: true },
      });
      const existingKeywords = existingKws.map((k) => k.keyword);

      const input: AgentInput = {
        campaignId,
        primaryKeyword: campaign.primaryKeyword,
        runId,
        existingKeywords,
      };

      const allKeywords: DiscoveredKeyword[] = [];
      const allBoards: DiscoveredBoard[] = [];

      const agents = [
        { agent: this.planner, type: 'planner' },
        { agent: this.autocomplete, type: 'autocomplete' },
        { agent: this.pinResearch, type: 'pin_research' },
        { agent: this.boardDiscovery, type: 'board_discovery' },
      ];

      for (const { agent, type } of agents) {
        const result = await this.executeAgent(agent, input, runId, type);
        if (result) {
          allKeywords.push(...result.keywords);
          if (result.boards) allBoards.push(...result.boards);
        }
      }

      const aiInput: AgentInput = {
        ...input,
        existingKeywords: [...existingKeywords, ...allKeywords.map((k) => k.keyword)],
      };
      const aiResult = await this.executeAgent(this.aiExpansion, aiInput, runId, 'ai_expansion');
      if (aiResult) allKeywords.push(...aiResult.keywords);

      const qualityInput: AgentInput = {
        ...input,
        existingKeywords: allKeywords.map((k) => k.keyword),
      };
      const qualityResult = await this.executeAgent(
        this.qualityMatching,
        qualityInput,
        runId,
        'quality_matching',
      );

      const qualifiedKeywords = qualityResult?.keywords.filter(
        (k) => k.rawData?.isQualified,
      ) || [];

      const savedCount = await this.saveKeywords(campaignId, runId, qualifiedKeywords);
      await this.saveBoards(runId, allBoards);

      await this.prisma.researchRun.update({
        where: { id: BigInt(runId) },
        data: {
          status: 'completed',
          completedAt: new Date(),
          keywordsFound: allKeywords.length,
          keywordsQualified: savedCount,
        },
      });

      this.logger.log(
        `Research run ${runId} completed: ${allKeywords.length} found, ${savedCount} qualified`,
      );

      return runId;
    } catch (err) {
      this.logger.error(`Research run ${runId} failed: ${err}`);
      await this.prisma.researchRun.update({
        where: { id: BigInt(runId) },
        data: {
          status: 'failed',
          completedAt: new Date(),
          errorMessage: String(err),
        },
      });
      throw err;
    }
  }

  private async executeAgent(
    agent: { agentType: string; execute(input: AgentInput): Promise<AgentOutput> },
    input: AgentInput,
    runId: number,
    agentType: string,
  ): Promise<AgentOutput | null> {
    const task = await this.prisma.researchTask.create({
      data: {
        runId: BigInt(runId),
        agentType,
        status: 'running',
        inputData: { primaryKeyword: input.primaryKeyword },
        startedAt: new Date(),
      },
    });

    try {
      const result = await agent.execute(input);

      await this.prisma.researchTask.update({
        where: { id: task.id },
        data: {
          status: 'completed',
          outputData: {
            keywordsFound: result.keywords.length,
            boardsFound: result.boards?.length ?? 0,
            metadata: result.metadata,
          },
          completedAt: new Date(),
        },
      });

      return result;
    } catch (err) {
      this.logger.error(`Agent ${agentType} failed: ${err}`);
      await this.prisma.researchTask.update({
        where: { id: task.id },
        data: {
          status: 'failed',
          errorMessage: String(err),
          completedAt: new Date(),
        },
      });
      return null;
    }
  }

  private async saveKeywords(
    campaignId: number,
    runId: number,
    keywords: DiscoveredKeyword[],
  ): Promise<number> {
    let saved = 0;
    for (const kw of keywords) {
      const normalized = kw.keyword.toLowerCase().trim().replace(/\s+/g, ' ');

      try {
        await this.prisma.campaignKeyword.upsert({
          where: {
            campaignId_normalized: {
              campaignId: BigInt(campaignId),
              normalized,
            },
          },
          create: {
            campaignId: BigInt(campaignId),
            keyword: kw.keyword,
            normalized,
            source: kw.source,
            intent: kw.intent || null,
            relevanceScore: kw.rawData?.relevanceScore ?? null,
            opportunityScore: kw.rawData?.opportunityScore ?? null,
            isQualified: kw.rawData?.isQualified ?? true,
            firstSeenAt: new Date(),
            lastSeenAt: new Date(),
          },
          update: {
            lastSeenAt: new Date(),
            relevanceScore: kw.rawData?.relevanceScore ?? undefined,
            opportunityScore: kw.rawData?.opportunityScore ?? undefined,
          },
        });

        await this.prisma.keywordObservation.create({
          data: {
            keywordId: (
              await this.prisma.campaignKeyword.findUnique({
                where: {
                  campaignId_normalized: {
                    campaignId: BigInt(campaignId),
                    normalized,
                  },
                },
                select: { id: true },
              })
            )!.id,
            runId: BigInt(runId),
            observationType: kw.source,
            rawData: kw.rawData || {},
          },
        });

        saved++;
      } catch (err) {
        this.logger.warn(`Failed to save keyword "${kw.keyword}": ${err}`);
      }
    }
    return saved;
  }

  private async saveBoards(runId: number, boards: DiscoveredBoard[]): Promise<void> {
    if (boards.length === 0) return;

    const run = await this.prisma.researchRun.findUnique({ where: { id: BigInt(runId) } });
    if (!run) return;

    const existingTasks = await this.prisma.researchTask.findMany({
      where: { runId: BigInt(runId), agentType: 'board_discovery' },
    });

    if (existingTasks.length > 0) {
      await this.prisma.researchTask.update({
        where: { id: existingTasks[0].id },
        data: {
          outputData: {
            keywordsFound: (existingTasks[0].outputData as any)?.keywordsFound ?? 0,
            boardsFound: boards.length,
            boards: boards.map((b) => ({
              name: b.name,
              url: b.url,
              discoveryMethod: b.discoveryMethod,
              relevanceScore: b.relevanceScore,
            })),
          },
        },
      });
    }
  }
}
