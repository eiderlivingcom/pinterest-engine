'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Search,
  Play,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Target,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';

interface Campaign { id: number; name: string; }
interface ResearchRun { id: number; runType: string; status: string; startedAt: string | null; completedAt: string | null; keywordsFound: number; keywordsQualified: number; boardsFound: number; }
interface Keyword { id: number; keyword: string; intent: string | null; relevanceScore: number | null; opportunityScore: number | null; isPrimary: boolean; isQualified: boolean; source: string; }
interface ResearchStats { totalKeywords: number; qualifiedKeywords: number; primaryKeywords: number; totalBoards: number; researchRuns: number; }

export default function KeywordResearchPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [runs, setRuns] = useState<ResearchRun[]>([]);
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [stats, setStats] = useState<ResearchStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Campaign[]>('/campaigns').then((d) => {
      setCampaigns(d);
      if (d.length > 0) setSelectedId(d[0].id);
      setLoading(false);
    }).catch((e: any) => { setError(e.message); setLoading(false); });
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedId) return;
    try {
      const [r, k, s] = await Promise.all([
        api.get<ResearchRun[]>(`/campaigns/${selectedId}/research/runs`),
        api.get<Keyword[]>(`/campaigns/${selectedId}/research/keywords`),
        api.get<ResearchStats>(`/campaigns/${selectedId}/research/stats`),
      ]);
      setRuns(r); setKeywords(k); setStats(s);
    } catch (e: any) { setError(e.message); }
  }, [selectedId]);

  useEffect(() => { loadData(); }, [loadData]);

  const startResearch = async () => {
    if (!selectedId) return;
    setStarting(true); setError('');
    try {
      await api.post(`/campaigns/${selectedId}/research`, {});
      await loadData();
    } catch (e: any) { setError(e.message); }
    finally { setStarting(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Keyword Research</h1>
          <p className="mt-1 text-sm text-muted-foreground">Autonomous keyword discovery and analysis</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedId || ''} onChange={(e) => setSelectedId(e.target.value ? parseInt(e.target.value, 10) : null)} className="rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="">Select campaign</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={startResearch} disabled={!selectedId || starting} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Start Research
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
          <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !selectedId ? (
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border">
          <div className="text-center">
            <Search className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">Select a campaign to view research</p>
          </div>
        </div>
      ) : (
        <>
          {stats && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { l: 'Keywords', v: stats.totalKeywords, i: Search },
                { l: 'Qualified', v: stats.qualifiedKeywords, i: CheckCircle2 },
                { l: 'Primary', v: stats.primaryKeywords, i: Target },
                { l: 'Boards', v: stats.totalBoards, i: TrendingUp },
                { l: 'Runs', v: stats.researchRuns, i: RefreshCw },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-border p-3">
                  <div className="flex items-center gap-2"><s.i className="h-4 w-4 text-muted-foreground" /><p className="text-xs text-muted-foreground">{s.l}</p></div>
                  <p className="mt-1 text-2xl font-semibold">{s.v}</p>
                </div>
              ))}
            </div>
          )}

          {runs.length > 0 && (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Research Runs</h3>
              <div className="space-y-2">
                {runs.map((run) => (
                  <div key={run.id} className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-sm">
                    <div className="flex items-center gap-3">
                      <span className={`h-2 w-2 rounded-full ${run.status === 'completed' ? 'bg-green-500' : run.status === 'running' ? 'bg-blue-500 animate-pulse' : run.status === 'failed' ? 'bg-red-500' : 'bg-gray-400'}`} />
                      <span className="font-medium capitalize">{run.runType}</span>
                      <span className="text-muted-foreground">{run.status}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{run.keywordsFound} found</span>
                      <span>{run.keywordsQualified} qualified</span>
                      {run.startedAt && <span>{new Date(run.startedAt).toLocaleString()}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {keywords.length > 0 ? (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Keywords ({keywords.length})</h3>
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 pr-3">Keyword</th>
                      <th className="pb-2 pr-3">Source</th>
                      <th className="pb-2 pr-3">Intent</th>
                      <th className="pb-2 pr-3 text-right">Relevance</th>
                      <th className="pb-2 pr-3 text-right">Opportunity</th>
                      <th className="pb-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {keywords.map((k) => (
                      <tr key={k.id} className="border-b border-border/50">
                        <td className="max-w-[250px] truncate py-2 pr-3 font-medium">{k.keyword}</td>
                        <td className="py-2 pr-3 capitalize">{k.source}</td>
                        <td className="py-2 pr-3 capitalize">{k.intent || '-'}</td>
                        <td className="py-2 pr-3 text-right">{k.relevanceScore?.toFixed(1) ?? '-'}</td>
                        <td className="py-2 pr-3 text-right">{k.opportunityScore?.toFixed(1) ?? '-'}</td>
                        <td className="py-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {k.isPrimary && <span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-700 dark:bg-blue-900 dark:text-blue-300">P</span>}
                            {k.isQualified && <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-700 dark:bg-green-900 dark:text-green-300">Q</span>}
                            {!k.isPrimary && !k.isQualified && <span className="text-muted-foreground">-</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border">
              <p className="text-sm text-muted-foreground">No keywords yet. Start a research run to discover keywords.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
